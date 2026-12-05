// Types
export type ComponentKey =
  | 'Carousel'
  | 'PortfolioOverview'
  | 'PortfolioPerformance'
  | 'CombinedFundDashboard'
  | 'LoanCalculation';

// ComponentProps
export interface TopNavigationProps {
  activeComponent: ComponentKey;
  hasJsonChanges: boolean;
  onSelectComponent: (component: ComponentKey) => void;
  onUploadData: () => void;
  onExportData: () => void;
}

export interface MainContentProps {
  activeComponent: ComponentKey;
  showFundDataPrompt: boolean;
  onCloseFundDataPrompt: () => void;
  onOpenFundDataPrompt: () => void;
  onJsonDirtyChange: (hasChanges: boolean) => void;
}

export interface FundSetting {
  annualFundCostPercent: number;
  taxRate: number;
}

export interface PortfolioSettings {
  defaultTaxRate: number;
  funds: Record<string, FundSetting>;
}

export interface LoanExtraPayment {
  year: number;
  month: number;
  amount: number;
}

export interface LoanData {
  name: string;
  startDate: string;
  amount: number;
  interestRate: number;
  termInYears: number;
  monthlyPayment: number;
  extraPayments: LoanExtraPayment[];
}

export type PortfolioTransaction = Omit<interFaceFundData, 'fundName'>;

export interface PortfolioFund {
  name: string;
  annualFundCostPercent: number;
  taxRate: number;
  transactions: PortfolioTransaction[];
}

export interface PortfolioData {
  loan: LoanData;
  funds: PortfolioFund[];
}

export interface LoadedPortfolioData {
  loan: LoanData;
  settings: PortfolioSettings;
  transactions: interFaceFundData[];
}

export interface PortfolioOverviewProps {
  fundData: interFaceFundData[];
  portfolioSettings: PortfolioSettings;
  onSettingsChange: (settings: PortfolioSettings) => void;
}

export interface LoanCalculationProps {
  loanData: LoanData;
  onExtraPaymentsChange: (payments: LoanExtraPayment[]) => void;
}

export interface EditableFundTableProps {
  fundNames: string[];
  fundData: interFaceFundData[];
  setfundData: React.Dispatch<React.SetStateAction<interFaceFundData[]>>;
}
export interface JsonExampleModalProps {
  show: boolean;
  onClose: () => void;
}

export interface FundTracking {
  quantity: number; // remaining units
  totalCost: number; // total invested for remaining units
  originalCost?: number; // all purchases made for this fund
  realizedGain: number; // accumulated gain from sells
  firstBuyDate?: string;
  holdingEndDate?: string;
}

// Data
export interface interFaceFundData {
  date: string; // transaction date
  type: 'holding' | 'buy' | 'sell';
  amount?: number; // total money spent or received
  quantity: number; // number of units bought/sold/held
  unitPrice: number; // price per unit
  note?: string; // optional description
  fundName: string;
}
