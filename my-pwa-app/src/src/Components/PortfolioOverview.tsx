import React, { useState, useEffect } from 'react';
import { Table } from 'react-bootstrap';
import type { PortfolioOverviewProps } from './Interfaces/interfaces';
import { calculatePortfolioOverview } from '../Calculations/portfolioCalculations';
import { serializePortfolioData } from './Data/portfolioData';

export const PortfolioOverview: React.FC<PortfolioOverviewProps> = ({
  fundData,
  loanData,
  portfolioSettings,
  onSettingsChange,
}) => {
  const [taxRateInput, setTaxRateInput] = useState(portfolioSettings.defaultTaxRate);
  const [sourceCurrency, setSourceCurrency] = useState('SEK');
  const [targetCurrency, setTargetCurrency] = useState('SEK');
  const [exchangeRate, setExchangeRate] = useState(1);

  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        if (sourceCurrency === targetCurrency) {
          setExchangeRate(1);
          console.log(
            `[Currency] Source and target currency are the same (${sourceCurrency}). Exchange rate set to 1.`,
          );
          return;
        }
        const url = `https://api.frankfurter.app/latest?from=${sourceCurrency}&to=${targetCurrency}`;
        console.log(`[Currency] Fetching exchange rate from: ${url}`);
        const response = await fetch(url);
        const data = await response.json();
        console.log('[Currency] Fetched data:', data);

        if (data && data.rates && typeof data.rates[targetCurrency] === 'number') {
          setExchangeRate(data.rates[targetCurrency]);
          console.log(
            `[Currency] Exchange rate ${sourceCurrency} -> ${targetCurrency}:`,
            data.rates[targetCurrency],
          );
        } else {
          setExchangeRate(1);
          console.warn(
            `[Currency] Could not parse exchange rate for ${sourceCurrency} -> ${targetCurrency}. Fallback to 1.`,
          );
        }
      } catch (error) {
        setExchangeRate(1);
        console.error('[Currency] Failed to fetch exchange rate. Fallback to 1.', error);
      }
    };
    fetchExchangeRate();
  }, [sourceCurrency, targetCurrency]);

  const portfolio = calculatePortfolioOverview(fundData, {
    ...portfolioSettings,
    defaultTaxRate: taxRateInput,
  });
  const fundOverview = portfolio.fundOverview;

  const totalInvested = portfolio.totalInvested;
  const totalRealized = portfolio.totalRealized;
  const totalTaxes = portfolio.totalTaxes;
  const totalCurrentHoldingValue = portfolio.totalCurrentHoldingValue;
  const totalUnrealizedGain = portfolio.totalUnrealizedGain;
  const totalGain = portfolio.totalGain;
  const totalGainPercent = portfolio.totalGainPercent;
  const totalFundCosts = portfolio.totalFundCosts;
  const totalNetResult = portfolio.totalNetResult;

  const formatValue = (value: number) =>
    (value * exchangeRate).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  type SortDirection = 'asc' | 'desc';
  type SortKey =
    | 'fundName'
    | 'totalInvested'
    | 'currentHoldingValue'
    | 'realizedGain'
    | 'unrealizedGain'
    | 'totalGain'
    | 'totalGainPercent'
    | 'fundCostTotal'
    | 'netResult';

  const [sortConfig, setSortConfig] = useState<{
    key: SortKey;
    direction: SortDirection;
  }>({ key: 'totalGainPercent', direction: 'desc' });

  const handleSort = (key: SortKey) => {
    setSortConfig((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'fundName' ? 'asc' : 'desc' },
    );
  };

  const sortedFundOverview = React.useMemo(() => {
    const { key, direction } = sortConfig;
    return [...fundOverview].sort((a, b) => {
      const aValue = a[key];
      const bValue = b[key];

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return direction === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }

      const aNumber = Number(aValue);
      const bNumber = Number(bValue);
      if (aNumber < bNumber) return direction === 'asc' ? -1 : 1;
      if (aNumber > bNumber) return direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [fundOverview, sortConfig]);

  const updateDefaultTaxRate = (value: number) => {
    setTaxRateInput(value);
    const funds = Object.fromEntries(
      Object.entries(portfolioSettings.funds).map(([name, setting]) => [
        name,
        { ...setting, taxRate: value },
      ]),
    );
    onSettingsChange({
      ...portfolioSettings,
      defaultTaxRate: value,
      funds,
    });
  };

  const updateFundSetting = (
    fundName: string,
    field: 'annualFundCostPercent' | 'taxRate',
    value: number,
  ) => {
    onSettingsChange({
      ...portfolioSettings,
      funds: {
        ...portfolioSettings.funds,
        [fundName]: {
          ...portfolioSettings.funds[fundName],
          [field]: value,
        },
      },
    });
  };

  const formatSignedValue = (value: number) => {
    const formatted = formatValue(Math.abs(value));
    return value >= 0 ? `+${formatted}` : `-${formatted}`;
  };

  const formatPercent = (value: number) =>
    `${value >= 0 ? '+' : ''}${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}%`;

  const gainColor = (value: number) => (value >= 0 ? '#16794b' : '#b42318');

  const exportPortfolioData = () => {
    const data = JSON.stringify(
      serializePortfolioData({ loan: loanData, settings: portfolioSettings, transactions: fundData }),
      null,
      2,
    );
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'portfolio-data.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    { label: 'Current Value', value: formatValue(totalCurrentHoldingValue), tone: 'neutral' },
    { label: 'Cost Basis', value: formatValue(totalInvested), tone: 'neutral' },
    { label: 'Realized Gain', value: formatSignedValue(totalRealized), tone: 'gain' },
    { label: 'Unrealized Gain', value: formatSignedValue(totalUnrealizedGain), tone: 'gain' },
    { label: 'Total Gain', value: formatSignedValue(totalGain), tone: 'gain' },
    { label: 'Total Gain', value: formatPercent(totalGainPercent), tone: 'gain' },
    { label: 'Annual Fund Costs', value: formatValue(totalFundCosts), tone: 'cost' },
    { label: 'Estimated Net Result', value: formatSignedValue(totalNetResult), tone: 'net' },
  ];

  const sortIndicator = (key: SortKey) =>
    sortConfig.key === key ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <div style={{ margin: '1.5rem 0' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h3 style={{ marginBottom: '0.25rem' }}>Portfolio Overview</h3>
          <span style={{ color: '#64748b' }}>Holdings, returns, costs and estimated taxes</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <label htmlFor="taxRateInput">
            Tax rate
            <input
              id="taxRateInput"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={taxRateInput}
              onChange={(e) => updateDefaultTaxRate(parseFloat(e.target.value) || 0)}
              style={{ width: '5rem', marginLeft: '0.5rem' }}
            />
          </label>
          <label htmlFor="sourceCurrencySelect">
            From
            <select
              id="sourceCurrencySelect"
              value={sourceCurrency}
              onChange={(e) => setSourceCurrency(e.target.value)}
              style={{ marginLeft: '0.5rem' }}
            >
              <option value="SEK">SEK</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
          <label htmlFor="targetCurrencySelect">
            To
            <select
              id="targetCurrencySelect"
              value={targetCurrency}
              onChange={(e) => setTargetCurrency(e.target.value)}
              style={{ marginLeft: '0.5rem' }}
            >
              <option value="SEK">SEK</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
          <span style={{ color: '#64748b', fontSize: '0.875rem' }}>
            1 {sourceCurrency} = {exchangeRate.toFixed(4)} {targetCurrency}
          </span>
        </div>
      </div>

      <details
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          background: '#ffffff',
          padding: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Fund settings</summary>
        <div style={{ display: 'grid', gap: '0.65rem', marginTop: '0.75rem' }}>
          {Object.entries(portfolioSettings.funds).map(([fundName, setting]) => (
            <div
              key={fundName}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(180px, 1fr) repeat(2, minmax(120px, 160px))',
                alignItems: 'center',
                gap: '0.75rem',
              }}
              className="fund-setting-row"
            >
              <strong>{fundName}</strong>
              <label>
                Fund cost %
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={setting.annualFundCostPercent}
                  onChange={(event) =>
                    updateFundSetting(
                      fundName,
                      'annualFundCostPercent',
                      parseFloat(event.target.value) || 0,
                    )
                  }
                  style={{ width: '100%', marginTop: '0.25rem' }}
                />
              </label>
              <label>
                Tax %
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={(setting.taxRate * 100).toFixed(2)}
                  onChange={(event) =>
                    updateFundSetting(
                      fundName,
                      'taxRate',
                      (parseFloat(event.target.value) || 0) / 100,
                    )
                  }
                  style={{ width: '100%', marginTop: '0.25rem' }}
                />
              </label>
            </div>
          ))}
          <button
            type="button"
            onClick={exportPortfolioData}
            style={{
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              background: '#ffffff',
              color: '#334155',
              padding: '0.5rem 0.75rem',
              justifySelf: 'start',
              cursor: 'pointer',
            }}
          >
            Export portfolio JSON
          </button>
        </div>
      </details>

      <div
        className="portfolio-summary-grid"
        style={{
          display: 'grid',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        {summaryCards.map((card) => {
          const valueColor =
            card.tone === 'gain' || card.tone === 'net'
              ? gainColor(
                  card.label === 'Annual Fund Costs' ? 0 : card.value.startsWith('-') ? -1 : 1,
                )
              : card.tone === 'cost'
                ? '#475569'
                : '#0f172a';
          return (
            <div
              key={card.label + card.value}
              style={{
                border: '1px solid #e2e8f0',
                borderTop:
                  card.tone === 'net'
                    ? '3px solid #2563eb'
                    : card.tone === 'cost'
                      ? '3px solid #94a3b8'
                      : '3px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0.85rem',
                minHeight: '5.25rem',
                background: '#ffffff',
              }}
            >
              <div style={{ color: '#64748b', fontSize: '0.78rem', marginBottom: '0.35rem' }}>
                {card.label}
              </div>
              <strong style={{ color: valueColor, fontSize: '1.05rem' }}>{card.value}</strong>
            </div>
          );
        })}
      </div>

      <div
        className="portfolio-desktop-table"
        style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}
      >
        <Table hover responsive style={{ marginBottom: 0, minWidth: '980px' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th onClick={() => handleSort('fundName')} style={{ cursor: 'pointer' }}>
                Fund{sortIndicator('fundName')}
              </th>
              <th>Holding</th>
              <th onClick={() => handleSort('totalInvested')} style={{ cursor: 'pointer' }}>
                Value{sortIndicator('totalInvested')}
              </th>
              <th onClick={() => handleSort('totalGain')} style={{ cursor: 'pointer' }}>
                Gain{sortIndicator('totalGain')}
              </th>
              <th onClick={() => handleSort('fundCostTotal')} style={{ cursor: 'pointer' }}>
                Cost / year{sortIndicator('fundCostTotal')}
              </th>
              <th>Tax estimate</th>
              <th onClick={() => handleSort('netResult')} style={{ cursor: 'pointer' }}>
                Net result{sortIndicator('netResult')}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedFundOverview.map((fund) => (
              <tr key={fund.fundName}>
                <td>
                  <strong>{fund.fundName}</strong>
                  {fund.remainingUnits === 0 && (
                    <span
                      style={{
                        display: 'block',
                        color: '#64748b',
                        fontSize: '0.75rem',
                        marginTop: '0.15rem',
                      }}
                    >
                      Fully sold
                    </span>
                  )}
                </td>
                <td>
                  <div>
                    {fund.remainingUnits.toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
                    units
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                    {fund.holdingPeriod || '—'}
                  </div>
                </td>
                <td>
                  <div>
                    <strong>{formatValue(fund.currentHoldingValue)}</strong>
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                    Cost basis {formatValue(fund.totalInvested)}
                  </div>
                </td>
                <td>
                  <div style={{ color: gainColor(fund.realizedGain), fontWeight: 600 }}>
                    {formatSignedValue(fund.realizedGain)} realized
                  </div>
                  <div style={{ color: gainColor(fund.unrealizedGain) }}>
                    {formatSignedValue(fund.unrealizedGain)} unrealized
                  </div>
                  <div style={{ color: gainColor(fund.totalGain), fontSize: '0.78rem' }}>
                    {formatPercent(fund.totalGainPercent)} total
                  </div>
                </td>
                <td>
                  <strong>{formatValue(fund.fundCostTotal)}</strong>
                  <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                    {fund.fundCostPercent.toFixed(2)}% annual
                  </div>
                </td>
                <td>{formatValue(fund.taxes)}</td>
                <td>
                  <strong style={{ color: gainColor(fund.netResult) }}>
                    {formatSignedValue(fund.netResult)}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: '#f8fafc' }}>
              <td>
                <strong>Total</strong>
              </td>
              <td>{fundOverview.length} funds</td>
              <td>
                <strong>{formatValue(totalCurrentHoldingValue)}</strong>
                <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                  Cost basis {formatValue(totalInvested)}
                </div>
              </td>
              <td>
                <strong style={{ color: gainColor(totalGain) }}>
                  {formatSignedValue(totalGain)}
                </strong>
                <div style={{ color: gainColor(totalGainPercent), fontSize: '0.78rem' }}>
                  {formatPercent(totalGainPercent)} total
                </div>
              </td>
              <td>
                <strong>{formatValue(totalFundCosts)}</strong>
              </td>
              <td>
                <strong>{formatValue(totalTaxes)}</strong>
              </td>
              <td>
                <strong style={{ color: gainColor(totalNetResult) }}>
                  {formatSignedValue(totalNetResult)}
                </strong>
              </td>
            </tr>
          </tfoot>
        </Table>
      </div>

      <div className="portfolio-mobile-funds">
        {sortedFundOverview.map((fund) => (
          <div className="portfolio-mobile-fund" key={fund.fundName}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '0.65rem',
              }}
            >
              <div>
                <strong>{fund.fundName}</strong>
                {fund.remainingUnits === 0 && (
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Fully sold</div>
                )}
              </div>
              <strong style={{ color: gainColor(fund.netResult) }}>
                {formatSignedValue(fund.netResult)}
              </strong>
            </div>

            <div className="portfolio-mobile-fund-grid">
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Holding</div>
                <strong>
                  {fund.remainingUnits.toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
                  units
                </strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Holding period</div>
                <strong>{fund.holdingPeriod || '—'}</strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Current value</div>
                <strong className="portfolio-mobile-value">
                  {formatValue(fund.currentHoldingValue)}
                </strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Cost basis</div>
                <strong className="portfolio-mobile-value">
                  {formatValue(fund.totalInvested)}
                </strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Realized / unrealized</div>
                <div style={{ color: gainColor(fund.realizedGain) }}>
                  {formatSignedValue(fund.realizedGain)}
                </div>
                <div style={{ color: gainColor(fund.unrealizedGain) }}>
                  {formatSignedValue(fund.unrealizedGain)}
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Total gain</div>
                <strong style={{ color: gainColor(fund.totalGain) }}>
                  {formatSignedValue(fund.totalGain)}
                </strong>
                <div style={{ color: gainColor(fund.totalGainPercent) }}>
                  {formatPercent(fund.totalGainPercent)}
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Annual fund cost</div>
                <strong>{formatValue(fund.fundCostTotal)}</strong>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                  {fund.fundCostPercent.toFixed(2)}%
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Tax estimate</div>
                <strong>{formatValue(fund.taxes)}</strong>
              </div>
            </div>
          </div>
        ))}

        <div className="portfolio-mobile-fund">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '0.75rem',
              marginBottom: '0.65rem',
            }}
          >
            <strong>Total</strong>
            <strong style={{ color: gainColor(totalNetResult) }}>
              {formatSignedValue(totalNetResult)}
            </strong>
          </div>
          <div className="portfolio-mobile-fund-grid">
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Current value</div>
              <strong>{formatValue(totalCurrentHoldingValue)}</strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Cost basis</div>
              <strong>{formatValue(totalInvested)}</strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Realized</div>
              <strong style={{ color: gainColor(totalRealized) }}>
                {formatSignedValue(totalRealized)}
              </strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Unrealized</div>
              <strong style={{ color: gainColor(totalUnrealizedGain) }}>
                {formatSignedValue(totalUnrealizedGain)}
              </strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Annual fund cost</div>
              <strong>{formatValue(totalFundCosts)}</strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Tax estimate</div>
              <strong>{formatValue(totalTaxes)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
