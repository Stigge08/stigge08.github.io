import React, { useState, useEffect } from 'react';
import { Button, Dropdown, Form, Modal, Table } from 'react-bootstrap';
import { FiFilter, FiPlus, FiRepeat } from 'react-icons/fi';
import AddFundTransactionModal from '../components/AddFundTransactionModal';
import type { PortfolioOverviewProps } from '../types/interfaces';
import { calculatePortfolioOverview } from '../calculations/portfolioCalculations';

export const PortfolioOverview: React.FC<PortfolioOverviewProps> = ({
  fundData,
  portfolioSettings,
  onSettingsChange,
  onTransactionAdd,
}) => {
  type PortfolioMetric =
    | 'currentHoldingValue'
    | 'totalInvested'
    | 'realizedGain'
    | 'unrealizedGain'
    | 'totalGain'
    | 'totalGainPercent'
    | 'fundCostTotal'
    | 'taxes'
    | 'netResult';

  const [showAddFundModal, setShowAddFundModal] = useState(false);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [isNewFundTransaction, setIsNewFundTransaction] = useState(false);
  const [openFundActionsName, setOpenFundActionsName] = useState<string | null>(null);
  const [selectedPortfolioMetric, setSelectedPortfolioMetric] =
    useState<PortfolioMetric | null>(null);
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

  const visibleFundNames = availableFundNames.filter((name) => selectedFundNames.has(name));
  const visibleFundNameSet = new Set(visibleFundNames);
  const portfolio = calculatePortfolioOverview(
    fundData.filter((transaction) => visibleFundNameSet.has(transaction.fundName)),
    {
      ...portfolioSettings,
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
    `${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} SEK`;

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
    | 'taxes'
    | 'netResult';
  const metricSortKeys: Record<PortfolioMetric, SortKey> = {
    currentHoldingValue: 'currentHoldingValue',
    totalInvested: 'totalInvested',
    realizedGain: 'realizedGain',
    unrealizedGain: 'unrealizedGain',
    totalGain: 'totalGain',
    totalGainPercent: 'totalGainPercent',
    fundCostTotal: 'fundCostTotal',
    taxes: 'taxes',
    netResult: 'netResult',
  };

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

  const openAddTransactionModal = (fundName?: string) => {
    setPreferredTransactionFundName(fundName);
    setIsNewFundTransaction(false);
    setShowAddTransactionModal(true);
  };

  const toggleFundActions = (fundName: string) => {
    setOpenFundActionsName((openFundName) =>
      openFundName === fundName ? null : fundName,
    );
  };

  const renderFundActionsPane = (fundName: string) => {
    const setting = portfolioSettings.funds[fundName];

    return (
      <div
        className="portfolio-fund-actions-pane"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="portfolio-fund-actions-fields">
          <label className="portfolio-fund-setting-field">
            <span>Annual fund cost (%)</span>
            <Form.Control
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
            />
          </label>
          <label className="portfolio-fund-setting-field">
            <span>Tax rate (%)</span>
            <Form.Control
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
            />
          </label>
        </div>
        <Button
          type="button"
          variant="primary"
          className="portfolio-fund-pane-transaction-button"
          onClick={() => openAddTransactionModal(fundName)}
        >
          <FiRepeat aria-hidden="true" />
          <span>Add transaction</span>
        </Button>
      </div>
    );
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
    setIsNewFundTransaction(true);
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

  const summaryCards: {
    metric: PortfolioMetric;
    label: string;
    value: string;
    tone: 'neutral' | 'gain' | 'cost' | 'net';
  }[] = [
    {
      metric: 'currentHoldingValue',
      label: 'Current Value',
      value: formatValue(totalCurrentHoldingValue),
      tone: 'neutral',
    },
    {
      metric: 'totalInvested',
      label: 'Cost Basis',
      value: formatValue(totalInvested),
      tone: 'neutral',
    },
    {
      metric: 'realizedGain',
      label: 'Realized Gain',
      value: formatSignedValue(totalRealized),
      tone: 'gain',
    },
    {
      metric: 'unrealizedGain',
      label: 'Unrealized Gain',
      value: formatSignedValue(totalUnrealizedGain),
      tone: 'gain',
    },
    {
      metric: 'totalGain',
      label: 'Total Gain',
      value: formatSignedValue(totalGain),
      tone: 'gain',
    },
    {
      metric: 'totalGainPercent',
      label: 'Total Gain (%)',
      value: formatPercent(totalGainPercent),
      tone: 'gain',
    },
    {
      metric: 'fundCostTotal',
      label: 'Annual Fund Costs',
      value: formatValue(totalFundCosts),
      tone: 'cost',
    },
    {
      metric: 'taxes',
      label: 'Estimated Taxes',
      value: formatValue(totalTaxes),
      tone: 'cost',
    },
    {
      metric: 'netResult',
      label: 'Estimated Net Result',
      value: formatSignedValue(totalNetResult),
      tone: 'net',
    },
  ];

  const selectedMetricLabel = selectedPortfolioMetric
    ? summaryCards.find((card) => card.metric === selectedPortfolioMetric)?.label
    : undefined;
  const toggleSummaryMetric = (metric: PortfolioMetric) => {
    setSelectedPortfolioMetric((selectedMetric) =>
      selectedMetric === metric ? null : metric,
    );
    setOpenFundActionsName(null);
  };

  const resetSummaryMetric = () => {
    setSelectedPortfolioMetric(null);
    setOpenFundActionsName(null);
  };

  const formatFundMetric = (
    fund: (typeof fundOverview)[number],
    metric: PortfolioMetric,
  ): string => {
    switch (metric) {
      case 'currentHoldingValue':
        return formatValue(fund.currentHoldingValue);
      case 'totalInvested':
        return formatValue(fund.totalInvested);
      case 'realizedGain':
        return formatSignedValue(fund.realizedGain);
      case 'unrealizedGain':
        return formatSignedValue(fund.unrealizedGain);
      case 'totalGain':
        return formatSignedValue(fund.totalGain);
      case 'totalGainPercent':
        return formatPercent(fund.totalGainPercent);
      case 'fundCostTotal':
        return formatValue(fund.fundCostTotal);
      case 'taxes':
        return formatValue(fund.taxes);
      case 'netResult':
        return formatSignedValue(fund.netResult);
    }
  };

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
        isNewFundTransaction={isNewFundTransaction}
        onClose={() => {
          setShowAddTransactionModal(false);
          setPreferredTransactionFundName(undefined);
          setIsNewFundTransaction(false);
        }}
        onAdd={onTransactionAdd}
      />

      <div style={{ margin: '1.5rem 0' }}>
      <div style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '0.25rem' }}>Portfolio Overview</h3>
        <span style={{ color: '#64748b' }}>
          Holdings, returns, costs and estimated taxes. Select a fund to manage it.
        </span>
      </div>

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
            <button
              type="button"
              key={card.metric}
              className={`portfolio-summary-card portfolio-summary-card--${card.tone}${
                selectedPortfolioMetric === card.metric ? ' portfolio-summary-card--selected' : ''
              }`}
              aria-pressed={selectedPortfolioMetric === card.metric}
              onClick={() => toggleSummaryMetric(card.metric)}
              style={{
                background: '#ffffff',
              }}
            >
              <div style={{ color: '#64748b', fontSize: '0.78rem', marginBottom: '0.35rem' }}>
                {card.label}
              </div>
              <strong style={{ color: valueColor, fontSize: '1.05rem' }}>{card.value}</strong>
            </button>
          );
        })}
      </div>
      {selectedPortfolioMetric && (
        <div className="portfolio-summary-filter-status">
          <span>Showing {selectedMetricLabel} by fund</span>
          <Button type="button" variant="outline-secondary" size="sm" onClick={resetSummaryMetric}>
            Reset selection
          </Button>
        </div>
      )}

      <div
        className="portfolio-desktop-table"
        style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}
      >
        <Table
          hover
          responsive
          style={{
            marginBottom: 0,
            minWidth: selectedPortfolioMetric ? '320px' : '980px',
          }}
        >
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
              {selectedPortfolioMetric ? (
                <th
                  onClick={() => handleSort(metricSortKeys[selectedPortfolioMetric])}
                  style={{ cursor: 'pointer' }}
                >
                  {selectedMetricLabel}
                  {sortIndicator(metricSortKeys[selectedPortfolioMetric])}
                </th>
              ) : (
                <>
                  <th>Holding</th>
                  <th
                    onClick={() => handleSort('currentHoldingValue')}
                    style={{ cursor: 'pointer' }}
                  >
                    Current value{sortIndicator('currentHoldingValue')}
                  </th>
                  <th onClick={() => handleSort('totalGain')} style={{ cursor: 'pointer' }}>
                    Gain{sortIndicator('totalGain')}
                  </th>
                  <th onClick={() => handleSort('fundCostTotal')} style={{ cursor: 'pointer' }}>
                    Cost / year{sortIndicator('fundCostTotal')}
                  </th>
                  <th onClick={() => handleSort('taxes')} style={{ cursor: 'pointer' }}>
                    Tax estimate{sortIndicator('taxes')}
                  </th>
                  <th onClick={() => handleSort('netResult')} style={{ cursor: 'pointer' }}>
                    Net result{sortIndicator('netResult')}
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {sortedFundOverview.length === 0 && (
              <tr>
                <td
                  colSpan={selectedPortfolioMetric ? 2 : 7}
                  className="text-center text-body-secondary py-4"
                >
                  Select one or more funds to show.
                </td>
              </tr>
            )}
            {sortedFundOverview.map((fund) => (
              <React.Fragment key={fund.fundName}>
                <tr
                  className={
                    openFundActionsName === fund.fundName
                      ? 'portfolio-fund-row portfolio-fund-row--selected'
                      : 'portfolio-fund-row'
                  }
                  tabIndex={0}
                  aria-expanded={openFundActionsName === fund.fundName}
                  onClick={() => toggleFundActions(fund.fundName)}
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      (event.key === 'Enter' || event.key === ' ')
                    ) {
                      event.preventDefault();
                      toggleFundActions(fund.fundName);
                    }
                  }}
                >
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
                  {selectedPortfolioMetric ? (
                    <td>
                      <strong>{formatFundMetric(fund, selectedPortfolioMetric)}</strong>
                    </td>
                  ) : (
                    <>
                      <td>
                        <div>
                          {fund.remainingUnits.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}{' '}
                          units
                        </div>
                        <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                          {fund.holdingPeriod || '—'}
                        </div>
                      </td>
                      <td>
                        <strong>{formatValue(fund.currentHoldingValue)}</strong>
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
                    </>
                  )}
                </tr>
                {openFundActionsName === fund.fundName && (
                  <tr className="portfolio-fund-actions-row">
                    <td colSpan={selectedPortfolioMetric ? 2 : 7}>
                      {renderFundActionsPane(fund.fundName)}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </Table>
      </div>

      <div className="portfolio-mobile-funds">
        {sortedFundOverview.length === 0 && (
          <div className="portfolio-mobile-fund text-body-secondary">
            Select one or more funds to show.
          </div>
        )}
        {sortedFundOverview.map((fund) => (
          <div
            className={
              openFundActionsName === fund.fundName
                ? 'portfolio-mobile-fund portfolio-mobile-fund--selected'
                : 'portfolio-mobile-fund portfolio-mobile-fund--selectable'
            }
            key={fund.fundName}
            tabIndex={0}
            aria-expanded={openFundActionsName === fund.fundName}
            aria-label={`Select ${fund.fundName} to open fund actions`}
            onClick={() => toggleFundActions(fund.fundName)}
            onKeyDown={(event) => {
              if (
                event.target === event.currentTarget &&
                (event.key === 'Enter' || event.key === ' ')
              ) {
                event.preventDefault();
                toggleFundActions(fund.fundName);
              }
            }}
          >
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
                <span className="portfolio-fund-select-hint d-block">
                  {openFundActionsName === fund.fundName ? 'Selected' : 'Select fund'}
                </span>
                {fund.remainingUnits === 0 && (
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    {fund.hasTransactions ? 'Fully sold' : 'No transactions yet'}
                  </div>
                )}
              </div>
              {!selectedPortfolioMetric && (
                <strong style={{ color: gainColor(fund.netResult) }}>
                  {formatSignedValue(fund.netResult)}
                </strong>
              )}
            </div>

            {selectedPortfolioMetric ? (
              <div className="portfolio-mobile-selected-metric">
                <span>{selectedMetricLabel}</span>
                <strong>{formatFundMetric(fund, selectedPortfolioMetric)}</strong>
              </div>
            ) : (
              <div className="portfolio-mobile-fund-grid">
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Holding</div>
                  <strong>
                    {fund.remainingUnits.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}{' '}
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
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    Realized / unrealized
                  </div>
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
              )}
            {openFundActionsName === fund.fundName && renderFundActionsPane(fund.fundName)}
          </div>
        ))}

      </div>
      <div className="portfolio-add-fund-footer">
        <Button
          type="button"
          variant="outline-secondary"
          className="portfolio-add-fund-button"
          onClick={openAddFundModal}
        >
          <FiPlus aria-hidden="true" />
          <span>Add fund</span>
        </Button>
      </div>
      </div>
    </>
  );
};
