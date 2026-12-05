import type {
  interFaceFundData,
  LoanData,
  LoadedPortfolioData,
  PortfolioData,
  PortfolioSettings,
  PortfolioTransaction,
} from '../Interfaces/interfaces';

export const LAST_EXPORTED_PORTFOLIO_DATA_KEY = 'portfolioDataLastExported';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isISODate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

function parseLoan(value: unknown, fallbackStartDate: string): LoanData {
  if (
    !isRecord(value) ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    !isNumber(value.amount) ||
    value.amount <= 0 ||
    !isNumber(value.interestRate) ||
    value.interestRate < 0 ||
    !Number.isInteger(value.termInYears) ||
    (value.termInYears as number) < 1 ||
    !isNumber(value.monthlyPayment) ||
    value.monthlyPayment <= 0
  ) {
    throw new Error(
      'loan must include a name, positive amount and monthlyPayment, interestRate, and termInYears',
    );
  }

  const startDate = value.startDate ?? fallbackStartDate;
  if (!isISODate(startDate)) {
    throw new Error('loan.startDate must be a valid date in YYYY-MM-DD format');
  }

  const termInYears = value.termInYears as number;
  const rawExtraPayments = value.extraPayments ?? [];
  if (
    !Array.isArray(rawExtraPayments) ||
    !rawExtraPayments.every(
      (payment) =>
        isRecord(payment) &&
        Number.isInteger(payment.year) &&
        (payment.year as number) >= 1 &&
        (payment.year as number) <= termInYears &&
        Number.isInteger(payment.month) &&
        (payment.month as number) >= 1 &&
        (payment.month as number) <= 12 &&
        isNumber(payment.amount) &&
        payment.amount >= 0,
    )
  ) {
    throw new Error('loan.extraPayments must contain a valid year, month, and non-negative amount');
  }

  return {
    name: value.name,
    startDate,
    amount: value.amount,
    interestRate: value.interestRate,
    termInYears,
    monthlyPayment: value.monthlyPayment,
    extraPayments: rawExtraPayments.map((payment) => ({
      year: payment.year as number,
      month: payment.month as number,
      amount: payment.amount as number,
    })),
  };
}

function parseTransaction(value: unknown, fundName?: string): interFaceFundData {
  if (!isRecord(value)) {
    throw new Error('Each transaction must be an object');
  }

  const transactionFundName = fundName ?? value.fundName;
  if (
    typeof value.date !== 'string' ||
    !['holding', 'buy', 'sell'].includes(String(value.type)) ||
    !isNumber(value.quantity) ||
    !isNumber(value.unitPrice) ||
    typeof transactionFundName !== 'string' ||
    !transactionFundName.trim() ||
    (value.amount !== undefined && !isNumber(value.amount)) ||
    (value.note !== undefined && typeof value.note !== 'string')
  ) {
    throw new Error('Transactions contain invalid fields or unknown funds');
  }

  return {
    date: value.date,
    type: value.type as interFaceFundData['type'],
    quantity: value.quantity,
    unitPrice: value.unitPrice,
    fundName: transactionFundName,
    ...(value.amount !== undefined ? { amount: value.amount } : {}),
    ...(value.note !== undefined ? { note: value.note } : {}),
  };
}

function parseNewPortfolioData(
  value: Record<string, unknown>,
  fallbackLoan: LoanData,
): Omit<LoadedPortfolioData, 'loan'> & { loan: LoanData } {
  const loan = parseLoan(value.loan, fallbackLoan.startDate);
  if (!Array.isArray(value.funds)) {
    throw new Error('funds must be an array');
  }

  const settings: PortfolioSettings = {
    defaultTaxRate: 0.3,
    funds: {},
  };
  const transactions: interFaceFundData[] = [];

  for (const fund of value.funds) {
    if (
      !isRecord(fund) ||
      typeof fund.name !== 'string' ||
      !fund.name.trim() ||
      !isNumber(fund.annualFundCostPercent) ||
      !isNumber(fund.taxRate) ||
      !Array.isArray(fund.transactions)
    ) {
      throw new Error('Each fund must include a name, costs, tax rate, and transactions array');
    }

    if (settings.funds[fund.name]) {
      throw new Error(`Duplicate fund name: ${fund.name}`);
    }

    settings.funds[fund.name] = {
      annualFundCostPercent: fund.annualFundCostPercent,
      taxRate: fund.taxRate,
    };
    transactions.push(...fund.transactions.map((transaction) => parseTransaction(transaction, fund.name as string)));
  }

  const firstFund = Object.values(settings.funds)[0];
  if (firstFund) {
    settings.defaultTaxRate = firstFund.taxRate;
  }

  return { loan, settings, transactions };
}

function parseLegacyPortfolioData(
  value: Record<string, unknown>,
  fallbackLoan: LoanData,
): LoadedPortfolioData {
  if (
    !isRecord(value.settings) ||
    !isNumber(value.settings.defaultTaxRate) ||
    !isRecord(value.settings.funds) ||
    !Array.isArray(value.transactions)
  ) {
    throw new Error('JSON must contain loan and funds, or settings and transactions');
  }

  const funds = value.settings.funds;
  const settings: PortfolioSettings = {
    defaultTaxRate: value.settings.defaultTaxRate,
    funds: {},
  };

  for (const [fundName, fund] of Object.entries(funds)) {
    if (
      !fundName.trim() ||
      !isRecord(fund) ||
      !isNumber(fund.annualFundCostPercent) ||
      !isNumber(fund.taxRate)
    ) {
      throw new Error('Each fund requires annualFundCostPercent and taxRate');
    }

    settings.funds[fundName] = {
      annualFundCostPercent: fund.annualFundCostPercent,
      taxRate: fund.taxRate,
    };
  }

  const validFundNames = new Set(Object.keys(settings.funds));
  const transactions = value.transactions.map((transaction) => {
    const parsed = parseTransaction(transaction);
    if (!validFundNames.has(parsed.fundName)) {
      throw new Error('Transactions contain invalid fields or unknown funds');
    }
    return parsed;
  });

  return { loan: fallbackLoan, settings, transactions };
}

export function parsePortfolioData(value: unknown, fallbackLoan: LoanData): LoadedPortfolioData {
  if (!isRecord(value)) {
    throw new Error('Portfolio data must be a JSON object');
  }

  if ('loan' in value || 'funds' in value) {
    if (!('loan' in value)) {
      throw new Error('New portfolio data must contain a loan object');
    }
    return parseNewPortfolioData(value, fallbackLoan);
  }

  return parseLegacyPortfolioData(value, fallbackLoan);
}

export function toPortfolioTransaction(transaction: interFaceFundData): PortfolioTransaction {
  const result: PortfolioTransaction = {
    date: transaction.date,
    type: transaction.type,
    quantity: transaction.quantity,
    unitPrice: transaction.unitPrice,
  };
  if (transaction.amount !== undefined) result.amount = transaction.amount;
  if (transaction.note !== undefined) result.note = transaction.note;
  return result;
}

export function serializePortfolioData(data: LoadedPortfolioData): PortfolioData {
  return {
    loan: data.loan,
    funds: Object.entries(data.settings.funds).map(([name, setting]) => ({
      name,
      annualFundCostPercent: setting.annualFundCostPercent,
      taxRate: setting.taxRate,
      transactions: data.transactions
        .filter((transaction) => transaction.fundName === name)
        .map(toPortfolioTransaction),
    })),
  };
}
