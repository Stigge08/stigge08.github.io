import { useState } from 'react';
import MainContent from './src/Wrappers/MainContent';
import TopNavigation from './src/Components/TopNavigation';
import type { ComponentKey } from './src/Components/Interfaces/interfaces';

function App() {
  const [activeComponent, setActiveComponent] = useState<ComponentKey>('CombinedFundDashboard');
  const [showFundDataPrompt, setShowFundDataPrompt] = useState(
    () => localStorage.getItem('portfolioData') === null,
  );

  return (
    <>
      <TopNavigation
        activeComponent={activeComponent}
        onSelectComponent={setActiveComponent}
        onUploadData={() => setShowFundDataPrompt(true)}
      />
      <MainContent
        activeComponent={activeComponent}
        showFundDataPrompt={showFundDataPrompt}
        onCloseFundDataPrompt={() => setShowFundDataPrompt(false)}
        onOpenFundDataPrompt={() => setShowFundDataPrompt(true)}
      />
    </>
  );
}
export default App;
