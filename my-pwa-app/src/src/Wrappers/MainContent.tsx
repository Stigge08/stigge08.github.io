import React, { useState } from 'react';
import { Container } from 'react-bootstrap';
import type { interFaceFundData, MainContentProps } from '../Components/Interfaces/interfaces';
import EditableFundTable from '../Components/EditableFundTable';
import { PortfolioOverview } from '../Components/PortfolioOverview';
import { FundData } from '../Components/Data/FundData';
import LoanCalculation from '../Components/LoanCalculation';
import FundGraph from '../Components/FundGraph';
import PortfolioPerformance from '../Components/PortfolioPerformance';
import CombinedFundDashboard from '../Components/CombinedFundDashboard';

const MainContent: React.FC<MainContentProps> = ({ activeComponent }) => {
  const [fundData, setFundData] = useState<interFaceFundData[]>(FundData);

  const sortedFundData = [...fundData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <Container fluid style={{ paddingTop: '74px', paddingBottom: '30px', maxWidth: '1600px' }}>
      {activeComponent === 'LoanCalculation' && <LoanCalculation />}

      {activeComponent === 'EditableFundTable' && (
        <EditableFundTable fundData={sortedFundData} setfundData={setFundData} />
      )}

      {activeComponent === 'PortfolioOverview' && <PortfolioOverview fundData={sortedFundData} />}
      {activeComponent === 'PortfolioPerformance' && (
        <PortfolioPerformance fundData={sortedFundData} />
      )}
      {activeComponent === ('FundGraph' as const) && <FundGraph fundData={sortedFundData} />}
      {activeComponent === 'CombinedFundDashboard' && (
        <CombinedFundDashboard fundData={sortedFundData} />
      )}
    </Container>
  );
};

export default MainContent;
