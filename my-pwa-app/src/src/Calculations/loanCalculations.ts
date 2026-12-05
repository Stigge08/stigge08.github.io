import type {
  LoanData,
  LoanExtraPayment,
} from '../Components/Interfaces/interfaces';

export interface LoanScheduleRow {
  month: number;
  loanYear: number;
  loanMonth: number;
  calendarYear: number;
  calendarMonth: number;
  sondertilgungAvailable: boolean;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

export interface YearlyLoanScheduleRow {
  year: number;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

export interface LoanScheduleTotals {
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

export interface LoanSchedule {
  monthly: LoanScheduleRow[];
  yearly: YearlyLoanScheduleRow[];
  monthlyTotals: LoanScheduleTotals;
  yearlyTotals: LoanScheduleTotals;
}

export interface LoanPeriod {
  year: number;
  month: number;
  paymentNumber: number;
}

export const getCalendarPeriod = (startDate: string, paymentNumber: number) => {
  const [startYear, startMonth] = startDate.split('-').map(Number);
  const monthIndex = startYear * 12 + startMonth - 1 + paymentNumber - 1;

  return {
    year: Math.floor(monthIndex / 12),
    month: (monthIndex % 12) + 1,
  };
};

export const getCalendarYearForExtraPayment = (
  startDate: string,
  payment: LoanExtraPayment,
) => {
  const paymentNumber = (payment.year - 1) * 12 + payment.month;
  return getCalendarPeriod(startDate, paymentNumber).year;
};

export const getLoanPeriodForCalendarMonth = (
  startDate: string,
  value: string,
): LoanPeriod | null => {
  const [year, month] = value.split('-').map(Number);
  const [startYear, startMonth] = startDate.split('-').map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }

  const paymentNumber = (year - startYear) * 12 + month - startMonth + 1;
  if (paymentNumber < 1) return null;

  return {
    year: Math.ceil(paymentNumber / 12),
    month: ((paymentNumber - 1) % 12) + 1,
    paymentNumber,
  };
};

export const toMonthInputValue = (period: { year: number; month: number }) =>
  `${period.year}-${String(period.month).padStart(2, '0')}`;

export const getRemainingExtraPaymentAllowance = (
  loanAmount: number,
  extraPayments: LoanExtraPayment[],
  loanYear: number,
) => {
  const maxYearlyExtra = loanAmount * 0.05;
  const alreadyScheduled = extraPayments
    .filter((payment) => payment.year === loanYear)
    .reduce((sum, payment) => sum + payment.amount, 0);

  return Math.max(maxYearlyExtra - alreadyScheduled, 0);
};

export const calculateLoanSchedule = (loanData: LoanData): LoanSchedule => {
  const { amount, interestRate, monthlyPayment, termInYears, startDate, extraPayments } = loanData;
  const schedule: LoanScheduleRow[] = [];
  let balance = amount;
  const monthlyRate = interestRate / 100 / 12;
  const maxExtraPerYear = amount * 0.05;
  let extraPaidThisYear = 0;
  let currentYear = 1;

  for (let month = 1; month <= termInYears * 12; month++) {
    const interest = balance * monthlyRate;
    const principal = monthlyPayment - interest;
    const loanYear = Math.ceil(month / 12);
    const loanMonth = ((month - 1) % 12) + 1;
    const { year: calendarYear, month: calendarMonth } = getCalendarPeriod(startDate, month);

    if (currentYear !== loanYear) {
      extraPaidThisYear = 0;
      currentYear = loanYear;
    }

    const extrasThisMonth = extraPayments.filter(
      (payment) => payment.year === currentYear && payment.month === loanMonth,
    );

    let extraAmount = extrasThisMonth.reduce((sum, payment) => sum + payment.amount, 0);
    if (currentYear === 1) {
      extraAmount = 0;
    } else if (extraPaidThisYear + extraAmount > maxExtraPerYear) {
      const allowed = Math.max(maxExtraPerYear - extraPaidThisYear, 0);
      if (allowed < extraAmount) {
        console.warn(
          `Extra amortering för år ${currentYear} begränsad till ${allowed.toFixed(2)} € (max 5% av lånebeloppet).`,
        );
      }
      extraAmount = allowed;
    }
    extraPaidThisYear += extraAmount;

    balance = Math.max(balance - principal - extraAmount, 0);

    schedule.push({
      month,
      loanYear,
      loanMonth,
      calendarYear,
      calendarMonth,
      sondertilgungAvailable: loanYear > 1 && loanMonth === 1,
      payment: monthlyPayment,
      interest,
      principal,
      extra: extraAmount,
      balance,
    });
  }

  const monthsByCalendarYear = new Map<number, LoanScheduleRow[]>();
  for (const row of schedule) {
    const yearRows = monthsByCalendarYear.get(row.calendarYear) ?? [];
    yearRows.push(row);
    monthsByCalendarYear.set(row.calendarYear, yearRows);
  }

  const yearly: YearlyLoanScheduleRow[] = Array.from(
    monthsByCalendarYear,
    ([year, months]) => ({
      year,
      payment: months.reduce((sum, month) => sum + month.payment, 0),
      interest: months.reduce((sum, month) => sum + month.interest, 0),
      principal: months.reduce((sum, month) => sum + month.principal, 0),
      extra: months.reduce((sum, month) => sum + month.extra, 0),
      balance: months[months.length - 1].balance,
    }),
  );

  const calculateTotals = (rows: LoanScheduleTotals[]): LoanScheduleTotals =>
    rows.reduce(
      (total, row) => ({
        payment: total.payment + row.payment,
        interest: total.interest + row.interest,
        principal: total.principal + row.principal,
        extra: total.extra + row.extra,
        balance: row.balance,
      }),
      { payment: 0, interest: 0, principal: 0, extra: 0, balance: 0 },
    );

  return {
    monthly: schedule,
    yearly,
    monthlyTotals: calculateTotals(schedule),
    yearlyTotals: calculateTotals(yearly),
  };
};
