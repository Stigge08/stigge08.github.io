import { useEffect, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import {
  FiCalendar,
  FiCreditCard,
  FiPercent,
  FiRepeat,
  FiTrash2,
} from 'react-icons/fi';
import {
  calculateLoanSchedule,
  getCalendarPeriod,
  getCalendarYearForExtraPayment,
  getLoanPeriodForCalendarMonth,
  getRemainingExtraPaymentAllowance,
  toMonthInputValue,
} from '../Calculations/loanCalculations';
import type { LoanCalculationProps } from '../Components/Interfaces/interfaces';

type ScheduleView = 'monthly' | 'yearly';

const currencyFormatter = new Intl.NumberFormat('sv-SE', {
  style: 'currency',
  currency: 'EUR',
});

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat('sv-SE', {
  month: 'long',
  timeZone: 'UTC',
});

const amountFormatter = new Intl.NumberFormat('sv-SE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function LoanCalculation({ loanData, onExtraPaymentsChange }: LoanCalculationProps) {
  const [view, setView] = useState<ScheduleView>('monthly');
  const firstEligibleMonth = toMonthInputValue(getCalendarPeriod(loanData.startDate, 13));
  const lastScheduleMonth = toMonthInputValue(
    getCalendarPeriod(loanData.startDate, loanData.termInYears * 12),
  );
  const [sondertilgungMonth, setSondertilgungMonth] = useState(firstEligibleMonth);
  const [sondertilgungAmount, setSondertilgungAmount] = useState('');
  const { extraPayments } = loanData;

  useEffect(() => {
    setSondertilgungMonth(firstEligibleMonth);
  }, [firstEligibleMonth, lastScheduleMonth]);

  const {
    monthly: schedule,
    yearly: yearlySchedule,
    monthlyTotals: totalMonthly,
    yearlyTotals: totalYearly,
  } = calculateLoanSchedule(loanData);

  const totals = view === 'monthly' ? totalMonthly : totalYearly;
  const displayedRows = view === 'monthly' ? schedule : yearlySchedule;
  const formattedStartDate = dateFormatter.format(
    new Date(`${loanData.startDate}T00:00:00.000Z`),
  );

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
          <span className="loan-plan-badge-copy">
            <span>
              {loanData.name} · {loanData.termInYears}-årig prognos
            </span>
            <span className="loan-plan-start-date">Startdatum: {formattedStartDate}</span>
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
            <h2 id="loan-extra-title">Planera Sondertilgung</h2>
            <p>Lägg till en extra engångsbetalning i en vald månad.</p>
          </div>
          <span className="loan-limit-badge">Max 5% av lånebeloppet per år</span>
        </div>

        <div className="loan-extra-form">
          <div className="loan-field">
            <label htmlFor="extra-payment-month">Månad</label>
            <input
              id="extra-payment-month"
              className="form-control"
              type="month"
              min={firstEligibleMonth}
              max={lastScheduleMonth}
              value={sondertilgungMonth}
              onChange={(event) => setSondertilgungMonth(event.target.value)}
            />
          </div>
          <div className="loan-field">
            <label htmlFor="extra-payment-amount">Belopp (€)</label>
            <input
              id="extra-payment-amount"
              className="form-control"
              type="number"
              min="0"
              step="100"
              value={sondertilgungAmount}
              onChange={(event) => setSondertilgungAmount(event.target.value)}
            />
          </div>
          <div className="loan-extra-actions">
            <Button
              variant="primary"
              className="loan-add-button"
              disabled={loanData.termInYears < 2}
              onClick={() => {
                const loanPeriod = getLoanPeriodForCalendarMonth(
                  loanData.startDate,
                  sondertilgungMonth,
                );
                if (
                  !loanPeriod ||
                  loanPeriod.year < 2 ||
                  loanPeriod.year > loanData.termInYears
                ) {
                  alert('Välj en månad från det andra låneåret och framåt.');
                  return;
                }

                const amount = Number.parseFloat(sondertilgungAmount);
                if (!Number.isFinite(amount) || amount <= 0) {
                  alert('Ange ett belopp större än 0.');
                  return;
                }

                const remainingAllowance = getRemainingExtraPaymentAllowance(
                  loanData.amount,
                  extraPayments,
                  loanPeriod.year,
                );
                if (amount > remainingAllowance) {
                  alert(
                    `Kvarvarande utrymme för Sondertilgung under låneår ${loanPeriod.year} är ${remainingAllowance.toFixed(2)} €.`,
                  );
                  return;
                }

                onExtraPaymentsChange([
                  ...extraPayments,
                  {
                    year: loanPeriod.year,
                    month: loanPeriod.month,
                    amount,
                  },
                ]);
                setSondertilgungAmount('');
              }}
            >
              <FiRepeat aria-hidden="true" />
              Lägg till Sondertilgung
            </Button>
          </div>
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
                      <span className="loan-period-number">
                        {monthFormatter.format(
                          new Date(Date.UTC(row.calendarYear, row.calendarMonth - 1, 1)),
                        )}
                      </span>
                      <span className="loan-period-caption">{row.calendarYear}</span>
                      {row.sondertilgungAvailable && (
                        <span className="loan-eligibility-marker">Sondertilgung möjlig</span>
                      )}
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
                                  payment.year === row.loanYear && payment.month === row.loanMonth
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
                      <span className="loan-period-caption">Kalenderår</span>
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
                        aria-label={`Ta bort extra amortering för kalenderår ${row.year}`}
                        title="Ta bort extra amortering"
                        onClick={() => {
                          onExtraPaymentsChange(
                            extraPayments.filter(
                              (payment) =>
                                getCalendarYearForExtraPayment(loanData.startDate, payment) !==
                                row.year,
                            ),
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
