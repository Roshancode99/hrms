export interface TradingEntry {
  id: string;
  serverNo: string;
  userId: string;
  strategy: string;
  strategyType: string;
  marginAllocated: number;
  instrument: string;
  tradeDate: Date | string;
  grossPnl: number;
  cost: number;
  netPnl: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdBy: string;
}

export interface TradingEntryInput {
  serverNo: string;
  userId: string;
  strategy: string;
  strategyType: string;
  marginAllocated: number;
  instrument: string;
  date: string;
  grossPnl: number;
  cost: number;
  netPnl: number;
}

export interface TradingSetting {
  id: string;
  settingType: TradingSettingType;
  settingValue: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export enum TradingSettingType {
  SERVER_NUMBERS = 'SERVER_NUMBERS',
  USER_IDS = 'USER_IDS',
  STRATEGIES = 'STRATEGIES',
  STRATEGY_TYPES = 'STRATEGY_TYPES',
  INSTRUMENTS = 'INSTRUMENTS'
}

export interface TradingSettingsResponse {
  serverNumbers: Array<{ id: string; value: string }>;
  userIds: Array<{ id: string; value: string }>;
  strategies: Array<{ id: string; value: string }>;
  strategyTypes: Array<{ id: string; value: string }>;
  instruments: Array<{ id: string; value: string }>;
}

export interface TradingSummary {
  totalTrades: number;
  totalPnl: number;
  avgPnl: number;
  winningTrades: number;
  losingTrades: number;
  maxWin: number;
  maxLoss: number;
}

export interface TradingEntriesResponse {
  entries: TradingEntry[];
  total: number;
  page: number;
  totalPages: number;
  summary: TradingSummary;
}

export interface TradingAnalytics {
  monthlyPerformance: Array<{
    month: string;
    totalTrades: number;
    totalPnl: number;
    winningTrades: number;
  }>;
  strategyPerformance: Array<{
    strategy: string;
    totalTrades: number;
    totalPnl: number;
    avgPnl: number;
    winningTrades: number;
  }>;
  instrumentPerformance: Array<{
    instrument: string;
    totalTrades: number;
    totalPnl: number;
    avgPnl: number;
  }>;
}

export interface TradingFilters {
  startDate?: string;
  endDate?: string;
  strategy?: string;
  instrument?: string;
}
