import type { interFaceFundData, PortfolioData } from '../Interfaces/interfaces';

export const FundData: interFaceFundData[] = [
  {
    date: '2023-03-15',
    type: 'buy',
    amount: 240000,
    quantity: 2400,
    unitPrice: 100,
    fundName: 'Example Growth Fund',
  },
  {
    date: '2023-06-12',
    type: 'buy',
    amount: 180000,
    quantity: 1200,
    unitPrice: 150,
    fundName: 'Example Balanced Fund',
  },
  {
    date: '2024-02-20',
    type: 'buy',
    amount: 100000,
    quantity: 2000,
    unitPrice: 50,
    fundName: 'Example Income Fund',
  },
  {
    date: '2024-09-10',
    type: 'sell',
    amount: 65000,
    quantity: 500,
    unitPrice: 130,
    fundName: 'Example Growth Fund',
  },
  {
    date: '2025-03-18',
    type: 'buy',
    amount: 80000,
    quantity: 400,
    unitPrice: 200,
    fundName: 'Example Growth Fund',
  },
  {
    date: '2025-11-02',
    type: 'holding',
    quantity: 2300,
    unitPrice: 210,
    fundName: 'Example Growth Fund',
  },
  {
    date: '2025-11-02',
    type: 'holding',
    quantity: 1200,
    unitPrice: 175,
    fundName: 'Example Balanced Fund',
  },
  {
    date: '2025-11-02',
    type: 'holding',
    quantity: 2000,
    unitPrice: 58,
    fundName: 'Example Income Fund',
  },
  {
    date: '2026-12-04',
    type: 'holding',
    quantity: 2300,
    unitPrice: 248,
    fundName: 'Example Growth Fund',
  },
  {
    date: '2026-12-04',
    type: 'holding',
    quantity: 1200,
    unitPrice: 192,
    fundName: 'Example Balanced Fund',
  },
  {
    date: '2026-12-04',
    type: 'holding',
    quantity: 2000,
    unitPrice: 63,
    fundName: 'Example Income Fund',
  },
];

export const DemoPortfolioData: PortfolioData = {
  settings: {
    defaultTaxRate: 0.3,
    funds: {
      'Example Growth Fund': { annualFundCostPercent: 0.85, taxRate: 0.3 },
      'Example Balanced Fund': { annualFundCostPercent: 0.65, taxRate: 0.3 },
      'Example Income Fund': { annualFundCostPercent: 0.45, taxRate: 0.25 },
    },
  },
  transactions: FundData,
};
