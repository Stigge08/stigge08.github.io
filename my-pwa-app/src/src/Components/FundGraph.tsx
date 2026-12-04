import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { interFaceFundData } from './Interfaces/interfaces';
import { calculatePortfolioHistory } from '../Calculations/portfolioCalculations';

interface FundGraphProps {
  fundData: interFaceFundData[];
}

const FundGraph: React.FC<FundGraphProps> = ({ fundData }) => {
  // Sort data by date
  const sortedData = [...fundData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  // Get unique funds
  const funds = Array.from(new Set(sortedData.map((item) => item.fundName).filter(Boolean)));

  const history = calculatePortfolioHistory(sortedData);
  const chartData = history.map((point) => ({
    date: point.date,
    totalValue: point.totalValue,
    costBasis: point.costBasis,
    unrealized: point.unrealized,
    realized: point.realized,
    ...point.fundValues,
    ...point.fundActions,
  }));

  // Custom Tooltip Component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div
          style={{
            backgroundColor: 'white',
            border: '1px solid #ccc',
            padding: '10px',
            borderRadius: '5px',
          }}
        >
          <p style={{ margin: 0, fontWeight: 'bold' }}>{`Date: ${label}`}</p>
          <hr style={{ margin: '5px 0' }} />
          {payload.map(
            (p: any, index: number) =>
              p.value !== 0 && (
                <p key={index} style={{ margin: '2px 0', color: p.color }}>
                  {`${p.name}: $${p.value?.toLocaleString() || 0}`}
                </p>
              ),
          )}
        </div>
      );
    }
    return null;
  };

  // Custom Dot Component for Buy/Sell indicators
  const CustomDot = (props: any) => {
    const { cx, cy, payload, dataKey } = props;
    if (typeof dataKey === 'string' && payload[`${dataKey}_hasBuy`]) {
      return (
        <g>
          <circle cx={cx} cy={cy} r={8} fill="green" stroke="white" strokeWidth={2} />
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dy=".3em"
            fontSize="10"
            fill="white"
            fontWeight="bold"
          >
            B
          </text>
        </g>
      );
    }
    if (typeof dataKey === 'string' && payload[`${dataKey}_hasSell`]) {
      return (
        <g>
          <circle cx={cx} cy={cy} r={8} fill="red" stroke="white" strokeWidth={2} />
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dy=".3em"
            fontSize="10"
            fill="white"
            fontWeight="bold"
          >
            S
          </text>
        </g>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: '70vh' }}>
      <h3>Fund Value Over Time</h3>
      <ResponsiveContainer>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip shared={true} content={<CustomTooltip />} />
          <Legend />
          {funds.map((fund, index) => (
            <Line
              key={fund}
              type="monotone"
              dataKey={fund}
              stroke={`hsl(${index * 60}, 70%, 50%)`}
              name={fund}
              dot={<CustomDot />}
              strokeWidth={3}
              activeDot={{ r: 6, fill: 'red' }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <h3>Portfolio Value Over Time</h3>
      <ResponsiveContainer>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip shared={true} content={<CustomTooltip />} />
          <Legend />
          <Line
            type="monotone"
            dataKey="totalValue"
            stroke="#8884d8"
            name="Total Value"
            strokeWidth={3}
            activeDot={{ r: 6, fill: 'red' }}
          />
          <Line
            type="monotone"
            dataKey="costBasis"
            stroke="#82ca9d"
            name="Cost Basis"
            strokeWidth={3}
            activeDot={{ r: 6, fill: 'red' }}
          />
          <Line
            type="monotone"
            dataKey="realized"
            stroke="#20a4a8"
            name="Realized Gain/Loss"
            strokeWidth={3}
            activeDot={{ r: 6, fill: 'red' }}
          />
          <Line
            type="monotone"
            dataKey="unrealized"
            stroke="#ffc658"
            name="Unrealized Gain/Loss"
            strokeWidth={3}
            activeDot={{ r: 6, fill: 'red' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default FundGraph;
