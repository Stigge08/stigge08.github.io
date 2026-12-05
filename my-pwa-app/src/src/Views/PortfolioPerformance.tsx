import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { interFaceFundData, PortfolioSettings } from '../Components/Interfaces/interfaces';
import {
  calculatePortfolioHistory,
  calculatePortfolioOverview,
} from '../Calculations/portfolioCalculations';

interface PortfolioPerformanceProps {
  fundData: interFaceFundData[];
  portfolioSettings: PortfolioSettings;
}

const FUND_COLORS = ['#2563eb', '#16856b', '#d97706', '#7c3aed', '#dc2626'];

const formatCurrency = (value: number) =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

const formatSignedCurrency = (value: number) =>
  `${value >= 0 ? '+' : '-'}${formatCurrency(Math.abs(value))}`;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: '2-digit',
  }).format(new Date(value));

export const PortfolioPerformance: React.FC<PortfolioPerformanceProps> = ({
  fundData,
  portfolioSettings,
}) => {
  const [view, setView] = useState<'portfolio' | 'funds'>('portfolio');
  const [range, setRange] = useState<'all' | '3y' | '1y' | '6m'>('all');
  const [visibleMetrics, setVisibleMetrics] = useState<Record<string, boolean>>({
    totalValue: true,
    costBasis: true,
    realized: true,
    unrealized: true,
  });

  const sortedData = useMemo(
    () => [...fundData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [fundData],
  );

  const funds = useMemo(
    () => Array.from(new Set(sortedData.map((item) => item.fundName).filter(Boolean))),
    [sortedData],
  );

  const history = useMemo(() => calculatePortfolioHistory(sortedData), [sortedData]);
  const overview = useMemo(
    () => calculatePortfolioOverview(sortedData, portfolioSettings),
    [sortedData, portfolioSettings],
  );

  const chartData = useMemo(() => {
    const points = history.map((point) => ({
      date: point.date,
      totalValue: point.totalValue,
      costBasis: point.costBasis,
      realized: point.realized,
      unrealized: point.unrealized,
      ...point.fundValues,
      ...point.fundActions,
    })) as Array<Record<string, any>>;

    if (range === 'all' || points.length === 0) return points;

    const lastDate = new Date(points[points.length - 1].date);
    const cutoff = new Date(lastDate);

    if (range === '3y') cutoff.setFullYear(cutoff.getFullYear() - 3);
    if (range === '1y') cutoff.setFullYear(cutoff.getFullYear() - 1);
    if (range === '6m') cutoff.setMonth(cutoff.getMonth() - 6);

    const relevantPoints = points.filter((point) => new Date(point.date) >= cutoff);

    // Carry the latest known valuation forward monthly. Transaction data is sparse,
    // but the portfolio value should remain continuous between recorded dates.
    const monthlyPoints: Array<Record<string, any>> = [];
    const cursor = new Date(cutoff.getFullYear(), cutoff.getMonth(), 1);

    while (cursor <= lastDate) {
      const monthlyDate = cursor.toISOString().slice(0, 10);
      const knownPoint = points.filter((point) => new Date(point.date) <= cursor).at(-1);

      if (knownPoint) {
        monthlyPoints.push({
          ...knownPoint,
          date: monthlyDate,
        });
      }

      cursor.setMonth(cursor.getMonth() + 1);
    }

    relevantPoints.forEach((point) => {
      const exactDate = point.date;
      const existingIndex = monthlyPoints.findIndex(
        (monthlyPoint) => monthlyPoint.date === exactDate,
      );
      if (existingIndex >= 0) {
        monthlyPoints[existingIndex] = point;
      } else {
        monthlyPoints.push(point);
      }
    });

    return monthlyPoints.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [history, range]);

  const latest = chartData[chartData.length - 1];
  const totalHoldingValue = overview.totalCurrentHoldingValue;
  const totalReturn = overview.totalGain;

  const allocation = overview.fundOverview
    .filter((fund) => fund.currentHoldingValue > 0)
    .map((fund) => ({
      ...fund,
      share: totalHoldingValue > 0 ? (fund.currentHoldingValue / totalHoldingValue) * 100 : 0,
    }))
    .sort((a, b) => b.currentHoldingValue - a.currentHoldingValue);

  const toggleMetric = (key: string) => {
    setVisibleMetrics((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;

    return (
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #dbe3ec',
          borderRadius: '8px',
          boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
          padding: '0.75rem',
          minWidth: '180px',
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: '0.45rem' }}>{formatDate(label)}</div>
        {payload
          .filter((entry: any) => entry.value !== null && entry.value !== undefined)
          .map((entry: any) => (
            <div
              key={entry.dataKey}
              style={{
                color: entry.color,
                display: 'flex',
                justifyContent: 'space-between',
                gap: '1.25rem',
                fontSize: '0.82rem',
                marginTop: '0.25rem',
              }}
            >
              <span>{entry.name}</span>
              <strong>{formatSignedCurrency(Number(entry.value))}</strong>
            </div>
          ))}
      </div>
    );
  };

  const metricOptions = [
    { key: 'totalValue', label: 'Current Value', color: '#2563eb' },
    { key: 'costBasis', label: 'Cost Basis', color: '#64748b' },
    { key: 'realized', label: 'Realized', color: '#16856b' },
    { key: 'unrealized', label: 'Unrealized', color: '#d97706' },
  ];

  return (
    <div style={{ margin: '1.5rem 0' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h3 style={{ marginBottom: '0.25rem' }}>Portfolio Performance</h3>
          <span style={{ color: '#64748b' }}>Historical value, returns and fund allocation</span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(['all', '3y', '1y', '6m'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              style={{
                border: '1px solid #dbe3ec',
                borderRadius: '6px',
                background: range === option ? '#0f172a' : '#ffffff',
                color: range === option ? '#ffffff' : '#475569',
                padding: '0.45rem 0.7rem',
                cursor: 'pointer',
                fontSize: '0.82rem',
              }}
            >
              {option === 'all' ? 'All' : option.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div
        className="performance-summary-grid"
        style={{
          display: 'grid',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        {[
          { label: 'Portfolio Value', value: formatCurrency(totalHoldingValue), tone: 'neutral' },
          { label: 'Cost Basis', value: formatCurrency(overview.totalInvested), tone: 'neutral' },
          { label: 'Realized', value: formatSignedCurrency(overview.totalRealized), tone: 'gain' },
          {
            label: 'Unrealized',
            value: formatSignedCurrency(overview.totalUnrealizedGain),
            tone: 'gain',
          },
          { label: 'Total Return', value: formatSignedCurrency(totalReturn), tone: 'gain' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '0.8rem',
              background: '#ffffff',
              minHeight: '4.75rem',
            }}
          >
            <div style={{ color: '#64748b', fontSize: '0.78rem', marginBottom: '0.35rem' }}>
              {card.label}
            </div>
            <strong
              style={{
                color:
                  card.tone === 'gain'
                    ? card.value.startsWith('-')
                      ? '#b42318'
                      : '#16794b'
                    : '#0f172a',
                fontSize: '1.05rem',
              }}
            >
              {card.value}
            </strong>
          </div>
        ))}
      </div>

      <div
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          background: '#ffffff',
          padding: '1rem',
          marginBottom: '1rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '0.75rem',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              gap: '0.25rem',
              background: '#f1f5f9',
              borderRadius: '6px',
              padding: '0.25rem',
            }}
          >
            {(['portfolio', 'funds'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                style={{
                  border: 0,
                  borderRadius: '4px',
                  background: view === option ? '#ffffff' : 'transparent',
                  color: '#334155',
                  padding: '0.45rem 0.75rem',
                  boxShadow: view === option ? '0 1px 3px rgba(15, 23, 42, 0.12)' : 'none',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                }}
              >
                {option === 'portfolio' ? 'Portfolio' : 'By fund'}
              </button>
            ))}
          </div>

          {view === 'portfolio' && (
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {metricOptions.map((metric) => (
                <button
                  key={metric.key}
                  type="button"
                  onClick={() => toggleMetric(metric.key)}
                  style={{
                    border: '1px solid #dbe3ec',
                    borderRadius: '999px',
                    background: visibleMetrics[metric.key] ? '#ffffff' : '#f8fafc',
                    color: visibleMetrics[metric.key] ? '#334155' : '#94a3b8',
                    padding: '0.35rem 0.55rem',
                    cursor: 'pointer',
                    fontSize: '0.76rem',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: '0.55rem',
                      height: '0.55rem',
                      borderRadius: '50%',
                      background: metric.color,
                      marginRight: '0.35rem',
                      opacity: visibleMetrics[metric.key] ? 1 : 0.25,
                    }}
                  />
                  {metric.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="performance-chart" style={{ width: '100%' }}>
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
              <CartesianGrid stroke="#eef2f7" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatDate(value)}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value) => `${Math.round(value / 1000)}k`}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '0.78rem' }} />

              {view === 'portfolio' ? (
                <>
                  {visibleMetrics.totalValue && (
                    <Line
                      type="monotone"
                      dataKey="totalValue"
                      name="Current Value"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  {visibleMetrics.costBasis && (
                    <Line
                      type="monotone"
                      dataKey="costBasis"
                      name="Cost Basis"
                      stroke="#64748b"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  {visibleMetrics.realized && (
                    <Line
                      type="monotone"
                      dataKey="realized"
                      name="Realized"
                      stroke="#16856b"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  {visibleMetrics.unrealized && (
                    <Line
                      type="monotone"
                      dataKey="unrealized"
                      name="Unrealized"
                      stroke="#d97706"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                </>
              ) : (
                funds.map((fund, index) => (
                  <Line
                    key={fund}
                    type="monotone"
                    dataKey={fund}
                    name={fund}
                    stroke={FUND_COLORS[index % FUND_COLORS.length]}
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
                    activeDot={{ r: 5 }}
                  />
                ))
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        className="performance-details-grid"
        style={{
          display: 'grid',
          gap: '1rem',
        }}
      >
        <div
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            background: '#ffffff',
            padding: '1rem',
          }}
        >
          <h4 style={{ fontSize: '0.95rem', marginBottom: '0.85rem' }}>Latest fund allocation</h4>
          {allocation.map((fund, index) => (
            <div key={fund.fundName} style={{ marginBottom: '0.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  marginBottom: '0.3rem',
                }}
              >
                <span style={{ fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {fund.fundName}
                </span>
                <strong style={{ fontSize: '0.82rem' }}>{fund.share.toFixed(1)}%</strong>
              </div>
              <div
                style={{
                  height: '7px',
                  borderRadius: '999px',
                  background: '#eef2f7',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${fund.share}%`,
                    height: '100%',
                    background: FUND_COLORS[index % FUND_COLORS.length],
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            background: '#ffffff',
            padding: '1rem',
          }}
        >
          <h4 style={{ fontSize: '0.95rem', marginBottom: '0.85rem' }}>Latest snapshot</h4>
          {latest && (
            <>
              <SnapshotRow label="Date" value={formatDate(latest.date)} />
              <SnapshotRow label="Portfolio value" value={formatCurrency(latest.totalValue)} />
              <SnapshotRow label="Cost basis" value={formatCurrency(latest.costBasis)} />
              <SnapshotRow label="Realized" value={formatSignedCurrency(latest.realized)} />
              <SnapshotRow label="Unrealized" value={formatSignedCurrency(latest.unrealized)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SnapshotRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      gap: '1rem',
      padding: '0.55rem 0',
      borderBottom: '1px solid #edf2f7',
      fontSize: '0.82rem',
    }}
  >
    <span style={{ color: '#64748b' }}>{label}</span>
    <strong>{value}</strong>
  </div>
);

export default PortfolioPerformance;
