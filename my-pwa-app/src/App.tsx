import { useState } from 'react';
import MainContent from './src/Wrappers/MainContent';
import TopNavigation from './src/Components/TopNavigation';
import type { ComponentKey } from './src/Components/Interfaces/interfaces';
import { LAST_EXPORTED_PORTFOLIO_DATA_KEY } from './src/Components/Data/portfolioData';

function App() {
  const [activeComponent, setActiveComponent] = useState<ComponentKey>('CombinedFundDashboard');
  const [hasJsonChanges, setHasJsonChanges] = useState(false);
  const [showFundDataPrompt, setShowFundDataPrompt] = useState(
    () => localStorage.getItem('portfolioData') === null,
  );

  const exportPortfolioData = () => {
    const storedData = localStorage.getItem('portfolioData');
    if (!storedData) return;

    const formattedData = JSON.stringify(JSON.parse(storedData), null, 2);
    const blob = new Blob([formattedData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'portfolio-data.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    localStorage.setItem(LAST_EXPORTED_PORTFOLIO_DATA_KEY, storedData);
    setHasJsonChanges(false);
  };

  return (
    <>
      <TopNavigation
        activeComponent={activeComponent}
        hasJsonChanges={hasJsonChanges}
        onSelectComponent={setActiveComponent}
        onUploadData={() => setShowFundDataPrompt(true)}
        onExportData={exportPortfolioData}
      />
      <MainContent
        activeComponent={activeComponent}
        showFundDataPrompt={showFundDataPrompt}
        onCloseFundDataPrompt={() => setShowFundDataPrompt(false)}
        onOpenFundDataPrompt={() => setShowFundDataPrompt(true)}
        onJsonDirtyChange={setHasJsonChanges}
      />
    </>
  );
}
export default App;
