import React from 'react';
import { PortfolioOverview } from './PortfolioOverview';
import PortfolioPerformance from './PortfolioPerformance';
import type {
  interFaceFundData,
  PortfolioSettings,
} from '../types/interfaces';

interface CombinedFundDashboardProps {
  fundData: interFaceFundData[];
  portfolioSettings: PortfolioSettings;
  onSettingsChange: (settings: PortfolioSettings) => void;
  onTransactionAdd: (transaction: interFaceFundData) => void;
}

const CombinedFundDashboard: React.FC<CombinedFundDashboardProps> = ({
  fundData,
  portfolioSettings,
  onSettingsChange,
  onTransactionAdd,
}) => {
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
        <PortfolioOverview
          fundData={fundData}
          portfolioSettings={portfolioSettings}
          onSettingsChange={onSettingsChange}
          onTransactionAdd={onTransactionAdd}
        />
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
        <PortfolioPerformance fundData={fundData} portfolioSettings={portfolioSettings} />
      </div>
    </div>
  );
};

export default CombinedFundDashboard;
