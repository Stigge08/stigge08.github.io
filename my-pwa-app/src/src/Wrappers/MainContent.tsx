import React, { useRef, useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { Container } from 'react-bootstrap';
import type { interFaceFundData, MainContentProps } from '../Components/Interfaces/interfaces';
import EditableFundTable from '../Components/EditableFundTable';
import { PortfolioOverview } from '../Components/PortfolioOverview';
import { FundData } from '../Components/Data/FundData';
import LoanCalculation from '../Components/LoanCalculation';
import PortfolioPerformance from '../Components/PortfolioPerformance';
import CombinedFundDashboard from '../Components/CombinedFundDashboard';

const MainContent: React.FC<MainContentProps> = ({ activeComponent }) => {
  const [fundData, setFundData] = useState<interFaceFundData[]>(FundData);
  const [showFundDataPrompt, setShowFundDataPrompt] = useState(true);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFundDataUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const result = loadEvent.target?.result;
        if (typeof result !== 'string') throw new Error('Could not read file');

        const uploadedData = JSON.parse(result);
        if (!Array.isArray(uploadedData)) throw new Error('JSON must contain an array');

        const validFundNames = [
          'Nordea Optima',
          'Nordea Global Enhanced Small Cap Fund BP',
          'Nordea Global',
          '',
        ];
        const isValid = uploadedData.every(
          (item) =>
            item &&
            typeof item.date === 'string' &&
            ['holding', 'buy', 'sell'].includes(item.type) &&
            typeof item.quantity === 'number' &&
            typeof item.unitPrice === 'number' &&
            validFundNames.includes(item.fundName),
        );

        if (!isValid) throw new Error('Fund data contains invalid fields');

        setFundData(uploadedData as interFaceFundData[]);
        setUploadError('');
        setShowFundDataPrompt(false);
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Could not load fund data');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const sortedFundData = [...fundData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <>
      <Modal
        show={showFundDataPrompt}
        onHide={() => setShowFundDataPrompt(false)}
        centered
        size="sm"
      >
        <Modal.Header closeButton>
          <Modal.Title>Get started</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-3">Add your own fund data or continue with the demo portfolio.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFundDataUpload}
            style={{ display: 'none' }}
          />
          {uploadError && (
            <div className="text-danger mb-3" role="alert">
              {uploadError}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="d-flex justify-content-between">
          <Button
            variant="outline-secondary"
            onClick={() => {
              setUploadError('');
              setFundData(FundData);
              setShowFundDataPrompt(false);
            }}
          >
            Use demo data
          </Button>
          <Button variant="primary" onClick={() => fileInputRef.current?.click()}>
            Upload JSON
          </Button>
        </Modal.Footer>
      </Modal>

      <Container
        fluid
        className="app-main-content"
        style={{ paddingTop: '74px', paddingBottom: '30px', maxWidth: '1600px' }}
      >
        {activeComponent === 'LoanCalculation' && <LoanCalculation />}

        {activeComponent === 'EditableFundTable' && (
          <EditableFundTable fundData={sortedFundData} setfundData={setFundData} />
        )}

        {activeComponent === 'PortfolioOverview' && <PortfolioOverview fundData={sortedFundData} />}
        {activeComponent === 'PortfolioPerformance' && (
          <PortfolioPerformance fundData={sortedFundData} />
        )}
        {activeComponent === 'CombinedFundDashboard' && (
          <CombinedFundDashboard fundData={sortedFundData} />
        )}
      </Container>
    </>
  );
};

export default MainContent;
