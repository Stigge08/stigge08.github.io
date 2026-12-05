import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import { FiCalendar, FiCreditCard, FiPercent, FiRepeat, FiTrash2 } from 'react-icons/fi';
import type {
  LoanCalculationProps,
  LoanExtraPayment,
} from './Interfaces/interfaces';

type ScheduleView = 'monthly' | 'yearly';

interface ScheduleRow {
  month: number;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

const currencyFormatter = new Intl.NumberFormat('sv-SE', {
  style: 'currency',
  currency: 'EUR',
});

const amountFormatter = new Intl.NumberFormat('sv-SE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function generateSchedule(
  initialLoan: number,
  interestRate: number,
  monthlyPayment: number,
  months: number,
  extraPayments: LoanExtraPayment[],
): ScheduleRow[] {
  const schedule: ScheduleRow[] = [];
  let balance = initialLoan;
  const monthlyRate = interestRate / 100 / 12;
  const maxExtraPerYear = initialLoan * 0.05;
  let extraPaidThisYear = 0;
  let currentYear = 1;

  for (let i = 1; i <= months; i++) {
    const interest = balance * monthlyRate;
    const principal = monthlyPayment - interest;
    const calcYear = Math.ceil(i / 12);
    const currentMonth = i % 12 === 0 ? 12 : i % 12;

    if (currentYear !== calcYear) {
      extraPaidThisYear = 0;
      currentYear = calcYear;
    }

    const extrasThisMonth = extraPayments.filter(
      (payment) => payment.year === currentYear && payment.month === currentMonth,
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
      month: i,
      payment: monthlyPayment,
      interest,
      principal,
      extra: extraAmount,
      balance,
    });
  }
  return schedule;
}

function LoanCalculation({ loanData, onExtraPaymentsChange }: LoanCalculationProps) {
  const [view, setView] = useState<ScheduleView>('monthly');
  const [yearlyExtra, setYearlyExtra] = useState({
    year: Math.min(2, loanData.termInYears),
    amount: 0,
  });
  const [paymentsPerYear, setPaymentsPerYear] = useState(12);
  const { extraPayments } = loanData;

  const schedule = generateSchedule(
    loanData.amount,
    loanData.interestRate,
    loanData.monthlyPayment,
    loanData.termInYears * 12,
    extraPayments,
  );

  const yearlySchedule = [];
  for (let year = 1; year <= loanData.termInYears; year++) {
    const months = schedule.slice((year - 1) * 12, year * 12);
    const payment = months.reduce((sum, month) => sum + month.payment, 0);
    const interest = months.reduce((sum, month) => sum + month.interest, 0);
    const principal = months.reduce((sum, month) => sum + month.principal, 0);
    const extra = months.reduce((sum, month) => sum + month.extra, 0);
    const balance = months[months.length - 1].balance;

    yearlySchedule.push({ year, payment, interest, principal, extra, balance });
  }

  const totalMonthly = schedule.reduce(
    (total, row) => ({
      payment: total.payment + row.payment,
      interest: total.interest + row.interest,
      principal: total.principal + row.principal,
      extra: total.extra + row.extra,
      balance: row.balance,
    }),
    { payment: 0, interest: 0, principal: 0, extra: 0, balance: 0 },
  );

  const totalYearly = yearlySchedule.reduce(
    (total, row) => ({
      payment: total.payment + row.payment,
      interest: total.interest + row.interest,
      principal: total.principal + row.principal,
      extra: total.extra + row.extra,
      balance: row.balance,
    }),
    { payment: 0, interest: 0, principal: 0, extra: 0, balance: 0 },
  );

  const totals = view === 'monthly' ? totalMonthly : totalYearly;
  const displayedRows = view === 'monthly' ? schedule : yearlySchedule;

  return (
    <main className="loan-calculator">
      <header className="loan-page-heading">
        <div>
          <div className="loan-heading-kicker">
            <span className="loan-heading-kicker-dot" />
            PLANERINGSVERKTYG
          </div>
          <h1>Lånekalkylator</h1>
          <p>Följ betalningar, räntekostnader och återstående skuld över tid.</p>
        </div>
        <div className="loan-plan-badge">
          <FiCalendar aria-hidden="true" />
          <span>
            {loanData.name} · {loanData.termInYears}-årig prognos
          </span>
        </div>
      </header>

      <section className="loan-overview-grid" aria-label="Låneöversikt">
        <div className="loan-stat-card loan-stat-card--balance">
          <div className="loan-stat-label">
            <FiCreditCard aria-hidden="true" />
            Lånebelopp
          </div>
          <strong>{currencyFormatter.format(loanData.amount)}</strong>
          <span>Ursprungligt belopp</span>
        </div>
        <div className="loan-stat-card">
          <div className="loan-stat-label">
            <FiPercent aria-hidden="true" />
            Årsränta
          </div>
          <strong>{amountFormatter.format(loanData.interestRate)}%</strong>
          <span>Fast ränta i prognosen</span>
        </div>
        <div className="loan-stat-card">
          <div className="loan-stat-label">
            <FiRepeat aria-hidden="true" />
            Månadsbetalning
          </div>
          <strong>{currencyFormatter.format(loanData.monthlyPayment)}</strong>
          <span>Ordinarie betalning</span>
        </div>
        <div className="loan-stat-card">
          <div className="loan-stat-label">
            <FiCreditCard aria-hidden="true" />
            Restskuld efter {loanData.termInYears} år
          </div>
          <strong>{currencyFormatter.format(totalMonthly.balance)}</strong>
          <span>Med planerade extra amorteringar</span>
        </div>
      </section>

      <section className="loan-extra-panel" aria-labelledby="loan-extra-title">
        <div className="loan-section-heading">
          <div>
            <h2 id="loan-extra-title">Planera extra amortering</h2>
            <p>Fördela ett extra belopp jämnt över årets betalningstillfällen.</p>
          </div>
          <span className="loan-limit-badge">Max 5% av lånebeloppet per år</span>
        </div>

        <div className="loan-extra-form">
          <div className="loan-field">
            <label htmlFor="extra-payment-year">År</label>
            <input
              id="extra-payment-year"
              className="form-control"
              type="number"
              min="1"
              max={loanData.termInYears}
              value={yearlyExtra.year}
              onChange={(event) =>
                setYearlyExtra({ ...yearlyExtra, year: Number.parseInt(event.target.value, 10) })
              }
            />
          </div>
          <div className="loan-field">
            <label htmlFor="extra-payment-amount">Extra belopp (€)</label>
            <input
              id="extra-payment-amount"
              className="form-control"
              type="number"
              min="0"
              step="100"
              value={yearlyExtra.amount}
              onChange={(event) =>
                setYearlyExtra({ ...yearlyExtra, amount: Number.parseFloat(event.target.value) })
              }
            />
          </div>
          <div className="loan-field">
            <label htmlFor="payments-per-year">Tillfällen per år</label>
            <input
              id="payments-per-year"
              className="form-control"
              type="number"
              min="1"
              value={paymentsPerYear}
              onChange={(event) => setPaymentsPerYear(Number.parseInt(event.target.value, 10))}
            />
          </div>
          <Button
            variant="primary"
            className="loan-add-button"
            onClick={() => {
              if (yearlyExtra.year === 1) {
                alert('Extra amortering kan inte göras under det första året.');
                return;
              }
              if (yearlyExtra.year < 1 || yearlyExtra.year > loanData.termInYears) {
                alert(`Välj ett år mellan 1 och ${loanData.termInYears}.`);
                return;
              }
              const maxYearlyExtra = loanData.amount * 0.05;
              let yearlyAmount = yearlyExtra.amount;
              if (yearlyAmount > maxYearlyExtra) {
                alert(
                  `Extra amortering för år ${yearlyExtra.year} har justerats till ${maxYearlyExtra.toFixed(2)} € (max 5% av lånebeloppet).`,
                );
                yearlyAmount = maxYearlyExtra;
              }
              const monthlyExtra = yearlyAmount / paymentsPerYear;
              if (monthlyExtra <= 0) return alert('Beloppet måste vara större än 0');
              const filtered = extraPayments.filter((payment) => payment.year !== yearlyExtra.year);
              const interval = Math.floor(12 / paymentsPerYear);
              const newExtras = Array.from({ length: paymentsPerYear }, (_, index) => ({
                year: yearlyExtra.year,
                month: 1 + index * interval,
                amount: monthlyExtra,
              }));
              onExtraPaymentsChange([...filtered, ...newExtras]);
            }}
          >
            <FiRepeat aria-hidden="true" />
            Lägg till amortering
          </Button>
        </div>
      </section>

      <section className="loan-schedule-panel" aria-labelledby="loan-schedule-title">
        <div className="loan-section-heading loan-schedule-heading">
          <div>
            <h2 id="loan-schedule-title">Amorteringsplan</h2>
            <p>{view === 'monthly' ? 'Månad för månad' : 'Sammanställning per år'}</p>
          </div>
          <div className="loan-schedule-controls">
            <span className="loan-row-count">
              {displayedRows.length} {view === 'monthly' ? 'månader' : 'år'}
            </span>
            <div className="loan-view-switch" role="group" aria-label="Visa amorteringsplan">
              <button
                type="button"
                className={view === 'monthly' ? 'active' : ''}
                aria-pressed={view === 'monthly'}
                onClick={() => setView('monthly')}
              >
                Månadsvis
              </button>
              <button
                type="button"
                className={view === 'yearly' ? 'active' : ''}
                aria-pressed={view === 'yearly'}
                onClick={() => setView('yearly')}
              >
                Årsvis
              </button>
            </div>
          </div>
        </div>

        <Table responsive className="loan-schedule-table align-middle mb-0">
          <thead>
            <tr>
              <th>{view === 'monthly' ? 'Månad' : 'År'}</th>
              <th className="loan-numeric">
                {view === 'monthly' ? 'Betalning (€)' : 'Total betalning (€)'}
              </th>
              <th className="loan-numeric">Ränta (€)</th>
              <th className="loan-numeric">Amortering (€)</th>
              <th className="loan-numeric">Extra (€)</th>
              <th className="loan-numeric">Restskuld (€)</th>
              <th className="loan-action-column">
                <span className="visually-hidden">Åtgärd</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {view === 'monthly'
              ? schedule.map((row) => (
                  <tr key={row.month}>
                    <td>
                      <span className="loan-period-number">{row.month}</span>
                      <span className="loan-period-caption">År {Math.ceil(row.month / 12)}</span>
                    </td>
                    <td className="loan-numeric">{amountFormatter.format(row.payment)}</td>
                    <td className="loan-numeric loan-muted-value">
                      {amountFormatter.format(row.interest)}
                    </td>
                    <td className="loan-numeric">{amountFormatter.format(row.principal)}</td>
                    <td className="loan-numeric loan-extra-value">
                      {amountFormatter.format(row.extra)}
                    </td>
                    <td className="loan-numeric loan-balance-value">
                      {amountFormatter.format(row.balance)}
                    </td>
                    <td className="loan-action-column">
                      <Button
                        variant="light"
                        size="sm"
                        className="loan-delete-button"
                        aria-label={`Ta bort extra amortering för månad ${row.month}`}
                        title="Ta bort extra amortering"
                        onClick={() => {
                          onExtraPaymentsChange(
                            extraPayments.filter(
                              (payment) =>
                                !(
                                  payment.year === Math.ceil(row.month / 12) &&
                                  payment.month === (row.month % 12 === 0 ? 12 : row.month % 12)
                                ),
                            ),
                          );
                        }}
                      >
                        <FiTrash2 aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))
              : yearlySchedule.map((row) => (
                  <tr key={row.year}>
                    <td>
                      <span className="loan-period-number">{row.year}</span>
                      <span className="loan-period-caption">Årsöversikt</span>
                    </td>
                    <td className="loan-numeric">{amountFormatter.format(row.payment)}</td>
                    <td className="loan-numeric loan-muted-value">
                      {amountFormatter.format(row.interest)}
                    </td>
                    <td className="loan-numeric">{amountFormatter.format(row.principal)}</td>
                    <td className="loan-numeric loan-extra-value">
                      {amountFormatter.format(row.extra)}
                    </td>
                    <td className="loan-numeric loan-balance-value">
                      {amountFormatter.format(row.balance)}
                    </td>
                    <td className="loan-action-column">
                      <Button
                        variant="light"
                        size="sm"
                        className="loan-delete-button"
                        aria-label={`Ta bort extra amortering för år ${row.year}`}
                        title="Ta bort extra amortering"
                        onClick={() => {
                          onExtraPaymentsChange(
                            extraPayments.filter((payment) => payment.year !== row.year),
                          );
                        }}
                      >
                        <FiTrash2 aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
          </tbody>
        </Table>
      </section>

      <section className="loan-total-panel" aria-labelledby="loan-total-title" aria-live="polite">
        <div className="loan-total-heading">
          <div>
            <h2 id="loan-total-title">Summering</h2>
            <p>Totalt för den valda vyn</p>
          </div>
          <span className="loan-total-amount">{currencyFormatter.format(totals.payment)}</span>
        </div>
        <div className="loan-total-grid">
          <div>
            <span>Ränta</span>
            <strong>{currencyFormatter.format(totals.interest)}</strong>
          </div>
          <div>
            <span>Amortering</span>
            <strong>{currencyFormatter.format(totals.principal)}</strong>
          </div>
          <div>
            <span>Extra amortering</span>
            <strong>{currencyFormatter.format(totals.extra)}</strong>
          </div>
          <div>
            <span>Restskuld</span>
            <strong>{currencyFormatter.format(totals.balance)}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

export default LoanCalculation;
