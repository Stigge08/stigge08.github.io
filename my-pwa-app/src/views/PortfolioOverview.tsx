import React, { useState, useEffect } from 'react';
import { Button, Dropdown, Form, Modal, Table } from 'react-bootstrap';
import { FiFilter, FiPlus } from 'react-icons/fi';
import AddFundTransactionModal from '../components/AddFundTransactionModal';
import type { PortfolioOverviewProps } from '../types/interfaces';
import { calculatePortfolioOverview } from '../calculations/portfolioCalculations';

export const PortfolioOverview: React.FC<PortfolioOverviewProps> = ({
  fundData,
  portfolioSettings,
  onSettingsChange,
  onTransactionAdd,
}) => {
  const [taxRateInput, setTaxRateInput] = useState(portfolioSettings.defaultTaxRate);
  const [sourceCurrency, setSourceCurrency] = useState('SEK');
  const [targetCurrency, setTargetCurrency] = useState('SEK');
  const [exchangeRate, setExchangeRate] = useState(1);
  const [showAddFundModal, setShowAddFundModal] = useState(false);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [preferredTransactionFundName, setPreferredTransactionFundName] = useState<
    string | undefined
  >();
  const [newFundName, setNewFundName] = useState('');
  const [newFundCost, setNewFundCost] = useState('0');
  const [newFundTaxRate, setNewFundTaxRate] = useState(
    (portfolioSettings.defaultTaxRate * 100).toFixed(2),
  );
  const [addFundError, setAddFundError] = useState('');
  const availableFundNames = React.useMemo(
    () => Object.keys(portfolioSettings.funds).sort((a, b) => a.localeCompare(b)),
    [portfolioSettings.funds],
  );
  const previousFundNames = React.useRef(availableFundNames);
  const [selectedFundNames, setSelectedFundNames] = useState(
    () => new Set(availableFundNames),
  );

  useEffect(() => {
    const previousNames = new Set(previousFundNames.current);
    const currentNames = new Set(availableFundNames);
    const addedFundNames = availableFundNames.filter((name) => !previousNames.has(name));

    setSelectedFundNames((selectedNames) => {
      const nextNames = new Set([...selectedNames].filter((name) => currentNames.has(name)));
      addedFundNames.forEach((name) => nextNames.add(name));
      if (
        nextNames.size === selectedNames.size &&
        [...nextNames].every((name) => selectedNames.has(name))
      ) {
        return selectedNames;
      }
      return nextNames;
    });
    previousFundNames.current = availableFundNames;
  }, [availableFundNames]);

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

  const visibleFundNames = availableFundNames.filter((name) => selectedFundNames.has(name));
  const visibleFundNameSet = new Set(visibleFundNames);
  const portfolio = calculatePortfolioOverview(
    fundData.filter((transaction) => visibleFundNameSet.has(transaction.fundName)),
    {
      ...portfolioSettings,
      defaultTaxRate: taxRateInput,
      funds: Object.fromEntries(
        visibleFundNames.map((name) => [name, portfolioSettings.funds[name]]),
      ),
    },
  );
  const fundOverview = portfolio.fundOverview;
  const selectedFundCount = visibleFundNames.length;
  const allFundsSelected =
    availableFundNames.length > 0 && selectedFundCount === availableFundNames.length;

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

  const openAddFundModal = () => {
    setNewFundName('');
    setNewFundCost('0');
    setNewFundTaxRate((portfolioSettings.defaultTaxRate * 100).toFixed(2));
    setAddFundError('');
    setShowAddFundModal(true);
  };

  const addFund = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fundName = newFundName.trim();
    const annualFundCostPercent = Number(newFundCost);
    const taxRatePercent = Number(newFundTaxRate);

    if (!fundName) {
      setAddFundError('Enter a fund name.');
      return;
    }

    if (
      Object.keys(portfolioSettings.funds).some(
        (existingName) => existingName.toLowerCase() === fundName.toLowerCase(),
      )
    ) {
      setAddFundError('A fund with this name already exists.');
      return;
    }

    if (!Number.isFinite(annualFundCostPercent) || annualFundCostPercent < 0) {
      setAddFundError('Fund cost must be zero or greater.');
      return;
    }

    if (!Number.isFinite(taxRatePercent) || taxRatePercent < 0 || taxRatePercent > 100) {
      setAddFundError('Tax rate must be between 0 and 100%.');
      return;
    }

    onSettingsChange({
      ...portfolioSettings,
      funds: {
        ...portfolioSettings.funds,
        [fundName]: {
          annualFundCostPercent,
          taxRate: taxRatePercent / 100,
        },
      },
    });
    setPreferredTransactionFundName(fundName);
    setShowAddFundModal(false);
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
    <>
      <Modal
        show={showAddFundModal}
        onHide={() => setShowAddFundModal(false)}
        onExited={() => {
          if (preferredTransactionFundName) setShowAddTransactionModal(true);
        }}
        centered
      >
        <Form onSubmit={addFund}>
          <Modal.Header closeButton>
            <Modal.Title>Add a fund</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="new-fund-name">
              <Form.Label>Fund name</Form.Label>
              <Form.Control
                autoFocus
                required
                value={newFundName}
                onChange={(event) => setNewFundName(event.target.value)}
                placeholder="e.g. Global Equity Fund"
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="new-fund-cost">
              <Form.Label>Annual fund cost (%)</Form.Label>
              <Form.Control
                required
                type="number"
                min="0"
                step="0.01"
                value={newFundCost}
                onChange={(event) => setNewFundCost(event.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="new-fund-tax-rate">
              <Form.Label>Tax rate (%)</Form.Label>
              <Form.Control
                required
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={newFundTaxRate}
                onChange={(event) => setNewFundTaxRate(event.target.value)}
              />
            </Form.Group>
            <p className="text-body-secondary small mt-3 mb-0">
              The fund starts with no transactions. Add a transaction here or upload portfolio JSON.
            </p>
            {addFundError && (
              <div className="text-danger mt-3" role="alert">
                {addFundError}
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShowAddFundModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add fund
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <AddFundTransactionModal
        show={showAddTransactionModal}
        fundNames={availableFundNames}
        fundData={fundData}
        initialFundName={preferredTransactionFundName}
        onClose={() => {
          setShowAddTransactionModal(false);
          setPreferredTransactionFundName(undefined);
        }}
        onAdd={onTransactionAdd}
      />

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ marginBottom: '0.25rem' }}>Portfolio Overview</h3>
            <span style={{ color: '#64748b' }}>Holdings, returns, costs and estimated taxes</span>
          </div>
          <Button type="button" onClick={openAddFundModal}>
            <FiPlus aria-hidden="true" />
            <span className="ms-1">Add fund</span>
          </Button>
          <Button
            type="button"
            variant="outline-primary"
            disabled={availableFundNames.length === 0}
            onClick={() => {
              setPreferredTransactionFundName(undefined);
              setShowAddTransactionModal(true);
            }}
          >
            <FiPlus aria-hidden="true" />
            <span className="ms-1">Add transaction</span>
          </Button>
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
                <div className="d-flex align-items-center gap-1">
                  <span>Fund{sortIndicator('fundName')}</span>
                  <div onClick={(event) => event.stopPropagation()}>
                    <Dropdown autoClose="outside">
                      <Dropdown.Toggle
                        variant="link"
                        className="p-0 text-secondary text-decoration-none"
                        id="portfolio-fund-filter"
                        disabled={availableFundNames.length === 0}
                        aria-label={`Filter funds to show (${selectedFundCount} of ${availableFundNames.length} selected)`}
                        title="Filter funds to show"
                      >
                        <FiFilter aria-hidden="true" />
                        <span className="badge text-bg-secondary ms-1">
                          {selectedFundCount}/{availableFundNames.length}
                        </span>
                      </Dropdown.Toggle>
                      <Dropdown.Menu style={{ minWidth: '16rem' }}>
                        <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
                          <strong>Show funds</strong>
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="p-0"
                            onClick={() =>
                              setSelectedFundNames(
                                allFundsSelected ? new Set() : new Set(availableFundNames),
                              )
                            }
                          >
                            {allFundsSelected ? 'Clear all' : 'Select all'}
                          </Button>
                        </div>
                        <div
                          className="px-3 py-2"
                          style={{ maxHeight: 'min(50vh, 20rem)', overflowY: 'auto' }}
                        >
                          {availableFundNames.map((fundName, index) => (
                            <Form.Check
                              key={fundName}
                              id={`portfolio-fund-filter-${index}`}
                              type="checkbox"
                              label={fundName}
                              checked={selectedFundNames.has(fundName)}
                              onChange={() =>
                                setSelectedFundNames((selectedNames) => {
                                  const nextNames = new Set(selectedNames);
                                  if (nextNames.has(fundName)) nextNames.delete(fundName);
                                  else nextNames.add(fundName);
                                  return nextNames;
                                })
                              }
                            />
                          ))}
                        </div>
                      </Dropdown.Menu>
                    </Dropdown>
                  </div>
                </div>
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
            {sortedFundOverview.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-body-secondary py-4">
                  Select one or more funds to show.
                </td>
              </tr>
            )}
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
                      {fund.hasTransactions ? 'Fully sold' : 'No transactions yet'}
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
        {sortedFundOverview.length === 0 && (
          <div className="portfolio-mobile-fund text-body-secondary">
            Select one or more funds to show.
          </div>
        )}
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
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    {fund.hasTransactions ? 'Fully sold' : 'No transactions yet'}
                  </div>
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
    </>
  );
};
