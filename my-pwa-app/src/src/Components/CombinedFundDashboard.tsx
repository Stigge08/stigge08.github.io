import React from 'react';
import { PortfolioOverview } from './PortfolioOverview';
import PortfolioPerformance from './PortfolioPerformance';
import type { interFaceFundData } from './Interfaces/interfaces';

interface CombinedFundDashboardProps {
  fundData: interFaceFundData[];
}

const CombinedFundDashboard: React.FC<CombinedFundDashboardProps> = ({ fundData }) => {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.9rem',
        gridTemplateColumns: '1fr',
        alignItems: 'start',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '16px',
          padding: '0.6rem',
          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.04)',
        }}
      >
        <PortfolioOverview fundData={fundData} />
      </div>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '16px',
          padding: '0.6rem',
          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.04)',
        }}
      >
        <PortfolioPerformance fundData={fundData} />
      </div>
    </div>
  );
};

export default CombinedFundDashboard;
