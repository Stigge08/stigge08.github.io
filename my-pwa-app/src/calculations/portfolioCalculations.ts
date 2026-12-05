import type {
  FundTracking,
  interFaceFundData,
  PortfolioSettings,
} from '../types/interfaces';

export interface FundOverviewCalculation {
  fundName: string;
  hasTransactions: boolean;
  remainingUnits: number;
  totalInvested: number;
  realizedGain: number;
  currentHoldingValue: number;
  unrealizedGain: number;
  totalGain: number;
  totalGainPercent: number;
  fundCostPercent: number;
  fundCostTotal: number;
  taxes: number;
  netResult: number;
  holdingPeriod: string;
}

export interface PortfolioOverviewCalculation {
  fundOverview: FundOverviewCalculation[];
  totalInvested: number;
  totalRealized: number;
  totalCurrentHoldingValue: number;
  totalUnrealizedGain: number;
  totalGain: number;
  totalGainPercent: number;
  totalFundCosts: number;
  totalTaxes: number;
  totalNetResult: number;
}

export interface PortfolioHistoryPoint {
  date: string;
  totalValue: number;
  costBasis: number;
  unrealized: number;
  realized: number;
  fundValues: Record<string, number | null>;
  fundActions: Record<string, boolean>;
}

const sortTransactions = (fundData: interFaceFundData[]) =>
  [...fundData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

export const processTransactions = (fundData: interFaceFundData[]) => {
  const sortedData = sortTransactions(fundData);
  const fundMap: Record<string, FundTracking> = {};
  const lastUnitPriceMap: Record<string, number> = {};

  sortedData.forEach((transaction) => {
    const name = transaction.fundName;
    if (!name) return;

    if (!fundMap[name]) {
      fundMap[name] = { quantity: 0, totalCost: 0, originalCost: 0, realizedGain: 0 };
    }

    const fund = fundMap[name];

    if (transaction.type === 'buy') {
      if (fund.quantity === 0) {
        fund.firstBuyDate = transaction.date;
        fund.holdingEndDate = undefined;
      }
      fund.quantity += transaction.quantity;
      fund.totalCost += transaction.quantity * transaction.unitPrice;
      fund.originalCost = (fund.originalCost || 0) + transaction.quantity * transaction.unitPrice;
    } else if (transaction.type === 'sell') {
      if (fund.quantity === 0) return;

      const soldQuantity = Math.min(transaction.quantity, fund.quantity);
      const avgCost = fund.quantity > 0 ? fund.totalCost / fund.quantity : 0;
      const costOfSoldUnits = avgCost * soldQuantity;

      fund.realizedGain += soldQuantity * transaction.unitPrice - costOfSoldUnits;
      fund.quantity = Math.max(0, fund.quantity - soldQuantity);
      fund.totalCost = Math.max(0, fund.totalCost - costOfSoldUnits);

      if (fund.quantity === 0) {
        fund.totalCost = 0;
        fund.holdingEndDate = transaction.date;
      }
    } else if (transaction.type === 'holding') {
      fund.quantity = transaction.quantity;
    }

    lastUnitPriceMap[name] = transaction.unitPrice;
  });

  return { fundMap, lastUnitPriceMap };
};

export const calculateFundUnitsThroughDate = (
  fundData: interFaceFundData[],
  fundName: string,
  date: string,
) => {
  const transactionsThroughDate = fundData.filter(
    (transaction) => transaction.fundName === fundName && transaction.date <= date,
  );
  const { fundMap } = processTransactions(transactionsThroughDate);
  return fundMap[fundName]?.quantity ?? 0;
};

export const calculatePortfolioOverview = (
  fundData: interFaceFundData[],
  portfolioSettings: PortfolioSettings,
): PortfolioOverviewCalculation => {
  const sortedData = sortTransactions(fundData);
  const { fundMap, lastUnitPriceMap } = processTransactions(sortedData);

  const fundNames = new Set([
    ...Object.keys(portfolioSettings.funds),
    ...Object.keys(fundMap),
  ]);
  const fundOverview = Array.from(fundNames, (name) => {
    const trackedFund = fundMap[name];
    const fund = trackedFund ?? {
      quantity: 0,
      totalCost: 0,
      originalCost: 0,
      realizedGain: 0,
    };
    const currentHoldingValue = fund.quantity * (lastUnitPriceMap[name] || 0);
    const unrealizedGain = currentHoldingValue - fund.totalCost;
    const totalGain = fund.realizedGain + unrealizedGain;
    const originalCost = fund.originalCost || fund.totalCost;
    const totalGainPercent = originalCost > 0 ? (totalGain / originalCost) * 100 : 0;
    const fundSetting = portfolioSettings.funds[name];
    const fundCostPercent = fundSetting?.annualFundCostPercent ?? 0;
    const fundCostTotal = currentHoldingValue * (fundCostPercent / 100);
    const taxes = fund.realizedGain * (fundSetting?.taxRate ?? portfolioSettings.defaultTaxRate);
    const netResult = totalGain - fundCostTotal - taxes;

    let holdingPeriod = '';
    if (fund.firstBuyDate) {
      const endDate =
        fund.quantity === 0 && fund.holdingEndDate ? new Date(fund.holdingEndDate) : new Date();
      const firstBuy = new Date(fund.firstBuyDate);
      const diffInMonths =
        (endDate.getFullYear() - firstBuy.getFullYear()) * 12 +
        (endDate.getMonth() - firstBuy.getMonth());
      const years = Math.floor(diffInMonths / 12);
      const months = diffInMonths % 12;
      holdingPeriod = `${years}y ${months}m`;
    }

    return {
      fundName: name,
      hasTransactions: Boolean(trackedFund),
      remainingUnits: fund.quantity,
      totalInvested: fund.totalCost,
      realizedGain: fund.realizedGain,
      currentHoldingValue,
      unrealizedGain,
      totalGain,
      totalGainPercent,
      fundCostPercent,
      fundCostTotal,
      taxes,
      netResult,
      holdingPeriod,
    };
  });

  const totalInvested = fundOverview.reduce((sum, fund) => sum + fund.totalInvested, 0);
  const totalRealized = fundOverview.reduce((sum, fund) => sum + fund.realizedGain, 0);
  const totalCurrentHoldingValue = fundOverview.reduce(
    (sum, fund) => sum + fund.currentHoldingValue,
    0,
  );
  const totalUnrealizedGain = fundOverview.reduce((sum, fund) => sum + fund.unrealizedGain, 0);
  const totalOriginalCost = fundOverview.reduce(
    (sum, fund) =>
      sum +
      (fundMap[fund.fundName]?.originalCost || fundMap[fund.fundName]?.totalCost || 0),
    0,
  );
  const totalGain = totalRealized + totalUnrealizedGain;
  const totalGainPercent = totalOriginalCost > 0 ? (totalGain / totalOriginalCost) * 100 : 0;
  const totalFundCosts = fundOverview.reduce((sum, fund) => sum + fund.fundCostTotal, 0);
  const totalTaxes = fundOverview.reduce((sum, fund) => sum + fund.taxes, 0);
  const totalNetResult = totalGain - totalFundCosts - totalTaxes;

  return {
    fundOverview,
    totalInvested,
    totalRealized,
    totalCurrentHoldingValue,
    totalUnrealizedGain,
    totalGain,
    totalGainPercent,
    totalFundCosts,
    totalTaxes,
    totalNetResult,
  };
};

export const calculatePortfolioHistory = (
  fundData: interFaceFundData[],
): PortfolioHistoryPoint[] => {
  const sortedData = sortTransactions(fundData);
  const fundMap: Record<string, FundTracking> = {};
  const lastUnitPriceMap: Record<string, number> = {};
  const closedFunds = new Set<string>();
  const transactionsByDate = new Map<string, interFaceFundData[]>();

  sortedData.forEach((transaction) => {
    if (transaction.fundName) {
      const dateTransactions = transactionsByDate.get(transaction.date) || [];
      dateTransactions.push(transaction);
      transactionsByDate.set(transaction.date, dateTransactions);
    }
  });

  const chartData: PortfolioHistoryPoint[] = [];

  transactionsByDate.forEach((transactions, date) => {
    const fundActions: Record<string, boolean> = {};

    transactions.forEach((transaction) => {
      const name = transaction.fundName;
      if (!name) return;

      if (!fundMap[name]) {
        fundMap[name] = { quantity: 0, totalCost: 0, realizedGain: 0 };
      }

      const fund = fundMap[name];

      if (transaction.type === 'buy') {
        fund.quantity += transaction.quantity;
        fund.totalCost += transaction.quantity * transaction.unitPrice;
        closedFunds.delete(name);
        fundActions[`${name}_hasBuy`] = true;
      } else if (transaction.type === 'sell') {
        if (fund.quantity > 0) {
          const soldQuantity = Math.min(transaction.quantity, fund.quantity);
          const avgCost = fund.quantity > 0 ? fund.totalCost / fund.quantity : 0;
          const costOfSoldUnits = avgCost * soldQuantity;

          fund.realizedGain += soldQuantity * transaction.unitPrice - costOfSoldUnits;
          fund.quantity = Math.max(0, fund.quantity - soldQuantity);
          fund.totalCost = Math.max(0, fund.totalCost - costOfSoldUnits);
          if (fund.quantity === 0) {
            fund.totalCost = 0;
            closedFunds.add(name);
          }
        }
        fundActions[`${name}_hasSell`] = true;
      } else if (transaction.type === 'holding') {
        fund.quantity = transaction.quantity;
        if (fund.quantity > 0) closedFunds.delete(name);
      }

      lastUnitPriceMap[name] = transaction.unitPrice;
    });

    let totalValue = 0;
    let costBasis = 0;
    let realized = 0;
    const fundValues: Record<string, number | null> = {};

    Object.entries(fundMap).forEach(([name, fund]) => {
      const value = fund.quantity * (lastUnitPriceMap[name] || 0);
      if (fund.quantity > 0) {
        fundValues[name] = Math.round(value);
      } else if (fundActions[`${name}_hasSell`] && closedFunds.has(name)) {
        fundValues[name] = 0;
      } else if (closedFunds.has(name)) {
        fundValues[name] = null;
      } else {
        fundValues[name] = null;
      }
      totalValue += value;
      costBasis += fund.totalCost;
      realized += fund.realizedGain;
    });

    chartData.push({
      date,
      totalValue: Math.round(totalValue),
      costBasis: Math.round(costBasis),
      unrealized: Math.round(totalValue - costBasis),
      realized: Math.round(realized),
      fundValues,
      fundActions,
    });
  });

  return chartData;
};
