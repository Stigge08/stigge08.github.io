import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { Container } from 'react-bootstrap';
import type {
  interFaceFundData,
  LoanExtraPayment,
  LoadedPortfolioData,
  MainContentProps,
  PortfolioSettings,
} from '../types/interfaces';
import { PortfolioOverview } from '../views/PortfolioOverview';
import { DemoPortfolioData } from '../data/demoPortfolio';
import {
  LAST_EXPORTED_PORTFOLIO_DATA_KEY,
  parsePortfolioData,
  serializePortfolioData,
} from '../data/portfolioData';
import LoanCalculation from '../views/LoanCalculation';
import PortfolioPerformance from '../views/PortfolioPerformance';
import CombinedFundDashboard from '../views/CombinedFundDashboard';
import JsonExampleModal from '../components/JsonExampleModal';
import { FaInfoCircle } from 'react-icons/fa';

const MainContent: React.FC<MainContentProps> = ({
  activeComponent,
  showFundDataPrompt,
  onCloseFundDataPrompt,
  onJsonDirtyChange,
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
    if (!savedData) {
      const initialData = parsePortfolioData(DemoPortfolioData, DemoPortfolioData.loan);
      const initialJson = JSON.stringify(serializePortfolioData(initialData));
      const lastExportedJson = localStorage.getItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY);
      if (lastExportedJson === null) {
        localStorage.setItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY, initialJson);
      }
      onJsonDirtyChange(initialJson !== (lastExportedJson ?? initialJson));
      return;
    }

    try {
      const loadedData = parsePortfolioData(JSON.parse(savedData), DemoPortfolioData.loan);
      const serializedData = JSON.stringify(serializePortfolioData(loadedData));
      setPortfolioState(loadedData);
      localStorage.setItem('portfolioData', serializedData);
      let lastExportedJson = localStorage.getItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY);
      if (lastExportedJson === null) {
        lastExportedJson = serializedData;
        localStorage.setItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY, serializedData);
      }
      onJsonDirtyChange(serializedData !== lastExportedJson);
    } catch {
      localStorage.removeItem('portfolioData');
      onJsonDirtyChange(false);
    }
  }, [onJsonDirtyChange]);

  const persistPortfolioState = (data: LoadedPortfolioData, resetExportBaseline = false) => {
    const serializedData = JSON.stringify(serializePortfolioData(data));
    localStorage.setItem('portfolioData', serializedData);

    let lastExportedJson = localStorage.getItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY);
    if (resetExportBaseline || lastExportedJson === null) {
      lastExportedJson = serializedData;
      localStorage.setItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY, serializedData);
    }

    onJsonDirtyChange(serializedData !== lastExportedJson);
  };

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
        persistPortfolioState(uploadedData, true);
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
    persistPortfolioState(nextState);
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

  const addTransaction = (transaction: interFaceFundData) => {
    savePortfolioState({
      ...portfolioState,
      transactions: [...portfolioState.transactions, transaction],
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
          <LoanCalculation
            loanData={loanData}
            onExtraPaymentsChange={updateExtraPayments}
          />
        )}

        {activeComponent === 'PortfolioOverview' && (
          <PortfolioOverview
            fundData={sortedFundData}
            portfolioSettings={portfolioSettings}
            onSettingsChange={updatePortfolioSettings}
            onTransactionAdd={addTransaction}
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
            onTransactionAdd={addTransaction}
          />
        )}
      </Container>
    </>
  );
};

export default MainContent;
