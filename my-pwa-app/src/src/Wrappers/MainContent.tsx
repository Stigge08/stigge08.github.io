import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { Container } from 'react-bootstrap';
import type {
  interFaceFundData,
  MainContentProps,
  PortfolioData,
  PortfolioSettings,
} from '../Components/Interfaces/interfaces';
import { PortfolioOverview } from '../Components/PortfolioOverview';
import { DemoPortfolioData } from '../Components/Data/FundData';
import LoanCalculation from '../Components/LoanCalculation';
import PortfolioPerformance from '../Components/PortfolioPerformance';
import CombinedFundDashboard from '../Components/CombinedFundDashboard';
import JsonExampleModal from '../Components/JSONexample';
import { FaInfoCircle } from 'react-icons/fa';

const MainContent: React.FC<MainContentProps> = ({ activeComponent }) => {
  const [fundData, setFundData] = useState<interFaceFundData[]>(DemoPortfolioData.transactions);
  const [portfolioSettings, setPortfolioSettings] = useState<PortfolioSettings>(
    DemoPortfolioData.settings,
  );
  const [showFundDataPrompt, setShowFundDataPrompt] = useState(
    () => localStorage.getItem('portfolioData') === null,
  );
  const [uploadError, setUploadError] = useState('');
  const [showJsonExample, setShowJsonExample] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedData = localStorage.getItem('portfolioData');
    if (!savedData) return;

    try {
      const portfolioData = JSON.parse(savedData) as PortfolioData;
      if (portfolioData?.settings?.funds && Array.isArray(portfolioData.transactions)) {
        setFundData(portfolioData.transactions);
        setPortfolioSettings(portfolioData.settings);
      }
    } catch {
      localStorage.removeItem('portfolioData');
    }
  }, []);

  const handleFundDataUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const result = loadEvent.target?.result;
        if (typeof result !== 'string') throw new Error('Could not read file');

        const uploadedData = JSON.parse(result) as PortfolioData;
        if (!uploadedData?.settings?.funds || !Array.isArray(uploadedData.transactions)) {
          throw new Error('JSON must contain settings and transactions');
        }

        const validFundNames = Object.keys(uploadedData.settings.funds);
        if (typeof uploadedData.settings.defaultTaxRate !== 'number') {
          throw new Error('settings.defaultTaxRate must be a number');
        }

        const isValid = uploadedData.transactions.every(
          (item) =>
            item &&
            typeof item.date === 'string' &&
            ['holding', 'buy', 'sell'].includes(item.type) &&
            typeof item.quantity === 'number' &&
            typeof item.unitPrice === 'number' &&
            validFundNames.includes(item.fundName),
        );

        const settingsValid = Object.values(uploadedData.settings.funds).every(
          (fund) =>
            typeof fund.annualFundCostPercent === 'number' && typeof fund.taxRate === 'number',
        );
        if (!isValid) throw new Error('Transactions contain invalid fields or unknown funds');
        if (!settingsValid) throw new Error('Each fund requires annualFundCostPercent and taxRate');

        setFundData(uploadedData.transactions);
        setPortfolioSettings(uploadedData.settings);
        localStorage.setItem('portfolioData', JSON.stringify(uploadedData));
        setUploadError('');
        setShowFundDataPrompt(false);
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Could not load fund data');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const updatePortfolioSettings = (nextSettings: PortfolioSettings) => {
    setPortfolioSettings(nextSettings);
    localStorage.setItem(
      'portfolioData',
      JSON.stringify({ settings: nextSettings, transactions: fundData } satisfies PortfolioData),
    );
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
              setFundData(DemoPortfolioData.transactions);
              setPortfolioSettings(DemoPortfolioData.settings);
              localStorage.setItem('portfolioData', JSON.stringify(DemoPortfolioData));
              setShowFundDataPrompt(false);
            }}
          >
            Use demo data
          </Button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Button
              variant="link"
              onClick={() => setShowJsonExample(true)}
              aria-label="Show JSON example"
              title="Show JSON example"
              style={{ padding: 0 }}
            >
              <FaInfoCircle color="#64748b" size={20} />
            </Button>
            <Button variant="primary" onClick={() => fileInputRef.current?.click()}>
              Upload JSON
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      <JsonExampleModal show={showJsonExample} onClose={() => setShowJsonExample(false)} />

      <Container
        fluid
        className="app-main-content"
        style={{ paddingTop: '74px', paddingBottom: '30px', maxWidth: '1600px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
          <Button
            variant="outline-primary"
            onClick={() => {
              setUploadError('');
              setShowFundDataPrompt(true);
            }}
          >
            Upload New Data
          </Button>
        </div>

        {activeComponent === 'LoanCalculation' && <LoanCalculation />}

        {activeComponent === 'PortfolioOverview' && (
          <PortfolioOverview
            fundData={sortedFundData}
            portfolioSettings={portfolioSettings}
            onSettingsChange={updatePortfolioSettings}
          />
        )}
        {activeComponent === 'PortfolioPerformance' && (
          <PortfolioPerformance fundData={sortedFundData} portfolioSettings={portfolioSettings} />
        )}
        {activeComponent === 'CombinedFundDashboard' && (
          <CombinedFundDashboard
            fundData={sortedFundData}
            portfolioSettings={portfolioSettings}
            onSettingsChange={updatePortfolioSettings}
          />
        )}
      </Container>
    </>
  );
};

export default MainContent;
