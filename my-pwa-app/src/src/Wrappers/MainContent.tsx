import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { Container } from 'react-bootstrap';
import type {
  LoanExtraPayment,
  LoadedPortfolioData,
  MainContentProps,
  PortfolioSettings,
} from '../Components/Interfaces/interfaces';
import { PortfolioOverview } from '../Components/PortfolioOverview';
import { DemoPortfolioData } from '../Components/Data/FundData';
import { parsePortfolioData, serializePortfolioData } from '../Components/Data/portfolioData';
import LoanCalculation from '../Components/LoanCalculation';
import PortfolioPerformance from '../Components/PortfolioPerformance';
import CombinedFundDashboard from '../Components/CombinedFundDashboard';
import JsonExampleModal from '../Components/JSONexample';
import { FaInfoCircle } from 'react-icons/fa';

const MainContent: React.FC<MainContentProps> = ({
  activeComponent,
  showFundDataPrompt,
  onCloseFundDataPrompt,
}) => {
  const [portfolioState, setPortfolioState] = useState<LoadedPortfolioData>(() =>
    parsePortfolioData(DemoPortfolioData, DemoPortfolioData.loan),
  );
  const [uploadError, setUploadError] = useState('');
  const [showJsonExample, setShowJsonExample] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { loan: loanData, settings: portfolioSettings, transactions: fundData } = portfolioState;

  useEffect(() => {
    const savedData = localStorage.getItem('portfolioData');
    if (!savedData) return;

    try {
      const loadedData = parsePortfolioData(JSON.parse(savedData), DemoPortfolioData.loan);
      setPortfolioState(loadedData);
      localStorage.setItem('portfolioData', JSON.stringify(serializePortfolioData(loadedData)));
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

        const uploadedData = parsePortfolioData(
          JSON.parse(result),
          DemoPortfolioData.loan,
        );
        setPortfolioState(uploadedData);
        localStorage.setItem('portfolioData', JSON.stringify(serializePortfolioData(uploadedData)));
        setUploadError('');
        onCloseFundDataPrompt();
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Could not load fund data');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const savePortfolioState = (nextState: LoadedPortfolioData) => {
    setPortfolioState(nextState);
    localStorage.setItem('portfolioData', JSON.stringify(serializePortfolioData(nextState)));
  };

  const updatePortfolioSettings = (nextSettings: PortfolioSettings) => {
    savePortfolioState({ ...portfolioState, settings: nextSettings });
  };

  const updateExtraPayments = (extraPayments: LoanExtraPayment[]) => {
    savePortfolioState({
      ...portfolioState,
      loan: { ...loanData, extraPayments },
    });
  };

  const sortedFundData = [...fundData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <>
      <Modal show={showFundDataPrompt} onHide={onCloseFundDataPrompt} centered size="sm">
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
              savePortfolioState(parsePortfolioData(DemoPortfolioData, DemoPortfolioData.loan));
              onCloseFundDataPrompt();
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
        {activeComponent === 'LoanCalculation' && (
          <LoanCalculation loanData={loanData} onExtraPaymentsChange={updateExtraPayments} />
        )}

        {activeComponent === 'PortfolioOverview' && (
          <PortfolioOverview
            fundData={sortedFundData}
            loanData={loanData}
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
            loanData={loanData}
            portfolioSettings={portfolioSettings}
            onSettingsChange={updatePortfolioSettings}
          />
        )}
      </Container>
    </>
  );
};

export default MainContent;
