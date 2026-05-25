// import React, { useState, useEffect, useMemo } from 'react';
// import { Calendar, AlertCircle, X, ChevronDown } from 'lucide-react';

// // Use local API in dev, production microservice API otherwise
// const API_BASE =
//   (typeof window !== 'undefined' &&
//     (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
//     ? 'http://127.0.0.1:9000/api'
//     : 'https://microservice.bullscatch.com/api';

// // ============================================================================
// // INTERFACES
// // ============================================================================
// interface LedgerEntry {
//   date: string;
//   broker: string;
//   margin: number;
//   percent_interest: number;
//   sharing_percentage: number;
//   value_percentage: number;
//   value_sharing: number;
//   // Optional debug fields to inspect interest/sharing fallback behaviour
//   dataentry_interest?: number;
//   interest_table_value?: number;
//   dataentry_sharing?: number;
//   sharing_table_value?: number;
//   gross_pnl?: number;
//   cost?: number;
//   net_pnl?: number;
// }

// interface DataEntry {
//   grosspnl?: string | number;
//   grossPnl?: string | number;
//   gross_pnl?: string | number;
//   cost?: string | number;
//   netpnl?: string | number;
//   netPnl?: string | number;
//   net_pnl?: string | number;
//   date?: string;
//   broker?: string;
//   [key: string]: any;
// }

// interface DataEntryResponse {
//   data?: DataEntry[];
//   [key: string]: any;
// }

// interface BrokerInfraCost {
//   servers: Array<{
//     server_id: number;
//     server_name: string;
//     server_rent: number;
//     line_charge: number;
//     rack_charge: number;
//     total: number;
//   }>;
//   total: number;
// }

// interface LedgerResponse {
//   start_date: string;
//   end_date: string;
//   total_records: number;
//   ledger: LedgerEntry[];
//   broker_infracost?: Record<string, BrokerInfraCost>;
//   adjustments?: Record<string, number>;
//   interests?: Record<string, number>;
//   sharings?: Record<string, number>;
// }

// interface HierarchicalBroker {
//   broker: string;
//   broker_margin: number;
//   total_entries: number;
//   net_pnl: number;
//   pnl_percentage: number;
//   servers: any[];
// }

// interface HierarchicalResponse {
//   total_records: number;
//   start_date: string;
//   end_date: string;
//   hierarchical_breakdown: HierarchicalBroker[];
// }

// interface TotalSummary {
//   id: number;
//   broker: string;
//   year: number;
//   month: number;
//   margin: number;
//   pnl: number;
//   interest: number;
//   infra_cost: number;
//   net_pnl: number;
//   sharing: number;
//   net_pnl_after_sharing: number;
//   adjustment: number;
//   net_pnl_final: number;
//   start_date?: string;
//   end_date?: string;
// }

// // ============================================================================
// // HELPER FUNCTIONS
// // ============================================================================
// const dateKeyLocal = (d: Date) => {
//   const y = d.getFullYear();
//   const m = String(d.getMonth() + 1).padStart(2, '0');
//   const day = String(d.getDate()).padStart(2, '0');
//   return `${y}-${m}-${day}`;
// };

// const parseDateKey = (dateStr: string | undefined): string => {
//   if (!dateStr) return '';
//   try {
//     if (/^\d{4}-\d{2}-\d{2}/.test(dateStr.trim())) {
//       return dateStr.trim().slice(0, 10);
//     }
//     const date = new Date(dateStr);
//     return dateKeyLocal(date);
//   } catch {
//     return '';
//   }
// };

// const getLastTuesday = (year: number, month: number): Date => {
//   const lastDay = new Date(year, month + 1, 0);
//   const day = lastDay.getDay();
//   const daysToSubtract = day >= 2 ? day - 2 : 7 - (2 - day);
//   const lastTuesday = new Date(year, month + 1, 0);
//   lastTuesday.setDate(lastDay.getDate() - daysToSubtract);
//   return lastTuesday;
// };

// const getExpiryCycleDates = (year: number, month: number) => {
//   const currentExpiry = getLastTuesday(year, month);
//   const prevMonth = month === 0 ? 11 : month - 1;
//   const prevYear = month === 0 ? year - 1 : year;
//   const previousExpiry = getLastTuesday(prevYear, prevMonth);
//   const startDate = new Date(previousExpiry);
//   startDate.setDate(startDate.getDate() + 1);
//   startDate.setHours(0, 0, 0, 0);
//   const endDate = new Date(currentExpiry);
//   endDate.setHours(23, 59, 59, 999);
//   return {
//     startDate,
//     endDate,
//     expiryDate: currentExpiry
//   };
// };

// const formatCurrency = (value: number) => {
//   if (value >= 10000000) {
//     return `₹${(value / 10000000).toFixed(2)} Cr`;
//   } else if (value >= 100000) {
//     return `₹${(value / 100000).toFixed(2)} L`;
//   }
//   return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
// };

// const formatPNL = (value: number) => {
//   return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
// };

// const formatDate = (dateStr: string) => {
//   try {
//     // Backend may return ISO date strings OR `dd-mm-yyyy HH:MM:SS`
//     const trimmed = (dateStr || '').trim();
//     const m = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s|T|$)/);
//     const date = m
//       ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
//       : new Date(trimmed);

//     if (Number.isNaN(date.getTime())) return trimmed;
//     return date.toLocaleDateString('en-IN', {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric',
//     });
//   } catch {
//     return dateStr;
//   }
// };

// const getPNLClass = (value: number) => {
//   return value >= 0 ? 'text-green-700' : 'text-red-700';
// };

// const getGrossPnl = (entry: DataEntry): number => {
//   const value = entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0';
//   return parseFloat(String(value)) || 0;
// };

// const getCost = (entry: DataEntry): number => {
//   const value = entry.cost || '0';
//   return parseFloat(String(value)) || 0;
// };

// const getNetPnl = (entry: DataEntry): number => {
//   const raw = entry.netpnl ?? entry.net_pnl ?? entry.netPnl ?? '0';
//   return parseFloat(String(raw)) || 0;
// };

// // ============================================================================
// // MAIN COMPONENT
// // ============================================================================
// const TradingLedger = () => {
//   // Data States
//   const [ledgerData, setLedgerData] = useState<LedgerEntry[]>([]);
//   const [dataEntryData, setDataEntryData] = useState<DataEntry[]>([]);
//   const [adjustments, setAdjustments] = useState<Record<string, number>>({});
//   const [interests, setInterests] = useState<Record<string, number>>({});
//   const [sharings, setSharings] = useState<Record<string, number>>({});
//   const [sixMonthSummary, setSixMonthSummary] = useState<TotalSummary[]>([]);

//   // Loading States
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSummaryLoading, setIsSummaryLoading] = useState(false);
//   const [isExpiryDetailLoading, setIsExpiryDetailLoading] = useState(false);
//   const [isSavingAdjustment, setIsSavingAdjustment] = useState(false);
//   const [isSavingInterest, setIsSavingInterest] = useState(false);
//   const [isSavingSharing, setIsSavingSharing] = useState(false);

//   // Error States
//   const [error, setError] = useState<string | null>(null);
//   const [summaryError, setSummaryError] = useState<string | null>(null);

//   // Date States
//   const [startDate, setStartDate] = useState<string>('');
//   const [endDate, setEndDate] = useState<string>('');

//   // Broker Selection States
//   const [selectedBroker, setSelectedBroker] = useState<string | null>(null);
//   const [brokerDropdownOpen, setBrokerDropdownOpen] = useState(false);
//   const [selectedBrokers, setSelectedBrokers] = useState<string[]>([]);

//   // Modal States
//   const [brokerModalOpen, setBrokerModalOpen] = useState(false);
//   const [expiryDetailModalOpen, setExpiryDetailModalOpen] = useState(false);
//   const [expiryDetailBroker, setExpiryDetailBroker] = useState<string | null>(null);
//   const [expiryDetailMonth, setExpiryDetailMonth] = useState<{ year: number; month: number } | null>(null);
//   const [expiryDetailData, setExpiryDetailData] = useState<TotalSummary | null>(null);
//   const [expiryDetailLedgerData, setExpiryDetailLedgerData] = useState<LedgerEntry[]>([]);
//   const [expiryDetailInfraCost, setExpiryDetailInfraCost] = useState<BrokerInfraCost | null>(null);

//   // Input Values
//   const [adjustmentValue, setAdjustmentValue] = useState<string>('0');
//   const [interestValue, setInterestValue] = useState<string>('0');
//   const [sharingValue, setSharingValue] = useState<string>('0');
//   const [expiryDetailAdjustmentValue, setExpiryDetailAdjustmentValue] = useState<string>('0');
//   const [expiryDetailInterestValue, setExpiryDetailInterestValue] = useState<string>('0');
//   const [expiryDetailSharingValue, setExpiryDetailSharingValue] = useState<string>('0');

//   // ============================================================================
//   // HELPER: Refresh Total Summary
//   // ============================================================================
//   const refreshTotalSummary = async (broker: string, month: number, year: number): Promise<boolean> => {
//     try {
//       const response = await fetch(
//         `${API_BASE}/ledger/total-summary/update-after-adjustment?broker=${encodeURIComponent(broker)}&month=${month}&year=${year}`,
//         { method: 'POST' }
//       );
//       if (!response.ok) {
//         const err = await response.json().catch(() => ({}));
//         console.warn('TotalSummary refresh failed:', err);
//         return false;
//       }
//       return true;
//     } catch (err) {
//       console.error('Failed to refresh TotalSummary:', err);
//       return false;
//     }
//   };

//   // ============================================================================
//   // MEMOIZED CALCULATIONS
//   // ============================================================================
//   const aggregatedDataEntry = useMemo(() => {
//     const aggregated: Record<string, { gross_pnl: number; cost: number; net_pnl: number }> = {};
//     dataEntryData.forEach(entry => {
//       if (!entry.date) return;
//       const dateStr = parseDateKey(entry.date);
//       if (!dateStr) return;
//       if (!aggregated[dateStr]) {
//         aggregated[dateStr] = { gross_pnl: 0, cost: 0, net_pnl: 0 };
//       }
//       aggregated[dateStr].gross_pnl += getGrossPnl(entry);
//       aggregated[dateStr].cost += getCost(entry);
//       aggregated[dateStr].net_pnl += getNetPnl(entry);
//     });
//     return aggregated;
//   }, [dataEntryData]);

//   const enrichedLedgerEntries = useMemo(() => {
//     return ledgerData.map(ledgerEntry => {
//       const ledgerDate = parseDateKey(ledgerEntry.date);
//       const aggregated = aggregatedDataEntry[ledgerDate];
//       if (aggregated) {
//         return {
//           ...ledgerEntry,
//           gross_pnl: aggregated.gross_pnl,
//           cost: aggregated.cost,
//           net_pnl: aggregated.net_pnl,
//         };
//       }
//       return ledgerEntry;
//     });
//   }, [ledgerData, aggregatedDataEntry]);

//   const brokerSummaries = useMemo(() => {
//     const grouped: Record<
//       string,
//       {
//         maxMargin: number;
//         maxValuePercentage: number;
//         totalValuePercentage: number;
//         totalValueSharing: number;
//         avgInterest: number;
//         entryCount: number;
//         entries: LedgerEntry[];
//       }
//     > = {};
//     enrichedLedgerEntries.forEach(entry => {
//       if (!grouped[entry.broker]) {
//         grouped[entry.broker] = {
//           maxMargin: 0,
//           maxValuePercentage: 0,
//           totalValuePercentage: 0,
//           totalValueSharing: 0,
//           avgInterest: 0,
//           entryCount: 0,
//           entries: [],
//         };
//       }
//       grouped[entry.broker].maxMargin = Math.max(grouped[entry.broker].maxMargin, entry.margin);
//       grouped[entry.broker].maxValuePercentage = Math.max(
//         grouped[entry.broker].maxValuePercentage,
//         entry.value_percentage
//       );
//       grouped[entry.broker].totalValuePercentage += entry.value_percentage;
//       grouped[entry.broker].totalValueSharing += entry.value_sharing || 0;
//       grouped[entry.broker].avgInterest += entry.percent_interest;
//       grouped[entry.broker].entryCount += 1;
//       grouped[entry.broker].entries.push(entry);
//     });
//     return grouped;
//   }, [enrichedLedgerEntries]);

//   const getBrokerEntries = (broker: string): LedgerEntry[] => {
//     if (!broker || !brokerSummaries[broker]) return [];
//     const brokerEntries = enrichedLedgerEntries.filter(e => e.broker === broker);
//     if (brokerEntries.length === 0) return [];
//     brokerEntries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
//     const lastEntry = brokerEntries[brokerEntries.length - 1];
//     const defaultMargin = lastEntry.margin;
//     const defaultInterestPercent = lastEntry.percent_interest;
//     const defaultInterestValue = lastEntry.value_percentage;
//     const entriesMap = new Map<string, LedgerEntry>();
//     brokerEntries.forEach(entry => {
//       const dateKey = parseDateKey(entry.date);
//       entriesMap.set(dateKey, entry);
//     });
//     const filledEntries: LedgerEntry[] = [];
//     const start = startDate ? new Date(startDate) : new Date();
//     const end = endDate ? new Date(endDate) : new Date();
//     const current = new Date(start);
//     while (current <= end) {
//       const dateKey = dateKeyLocal(current);
//       const existingEntry = entriesMap.get(dateKey);
//       if (existingEntry) {
//         filledEntries.push(existingEntry);
//       } else {
//         filledEntries.push({
//           date: dateKey,
//           broker: broker,
//           margin: defaultMargin,
//           percent_interest: defaultInterestPercent,
//           sharing_percentage: 0,
//           value_percentage: defaultInterestValue,
//           value_sharing: 0,
//           gross_pnl: 0,
//           cost: 0,
//           net_pnl: 0,
//         });
//       }
//       current.setDate(current.getDate() + 1);
//     }
//     return filledEntries;
//   };

//   const selectedBrokerEntries = useMemo(() => {
//     return getBrokerEntries(selectedBroker || '');
//   }, [selectedBroker, brokerSummaries, enrichedLedgerEntries, startDate, endDate]);

//   const getLastSixMonthsConfig = () => {
//     const configs: { year: number; month: number; label: string }[] = [];
//     const now = new Date();
//     let currentYear = now.getFullYear();
//     let currentMonth = now.getMonth();
//     for (let offset = 5; offset >= 0; offset--) {
//       let month = currentMonth - offset;
//       let year = currentYear;
//       if (month < 0) {
//         month += 12;
//         year -= 1;
//       }
//       const date = new Date(year, month, 1);
//       const monthLabel = date.toLocaleString('en-IN', { month: 'short' });
//       const yearShort = String(date.getFullYear()).slice(-2);
//       configs.push({
//         year: year,
//         month: month,
//         label: `${monthLabel}-${yearShort}`,
//       });
//     }
//     return configs;
//   };

//   const getFilteredSummary = () => {
//     if (selectedBrokers.length === 0 || selectedBrokers.includes('ALL_BROKERS')) {
//       return sixMonthSummary;
//     }
//     return sixMonthSummary.filter(s => selectedBrokers.includes(s.broker));
//   };

//   const handleBrokerDropdownSelect = (broker: string) => {
//     if (broker === 'ALL_BROKERS') {
//       setSelectedBrokers(['ALL_BROKERS']);
//     } else {
//       setSelectedBrokers([broker]);
//     }
//     setBrokerDropdownOpen(false);
//   };

//   // ============================================================================
//   // API CALLS
//   // ============================================================================
//   const fetchSixMonthSummary = async () => {
//     try {
//       setIsSummaryLoading(true);
//       setSummaryError(null);
//       const response = await fetch(`${API_BASE}/ledger/total-summary/six-month`);
//       if (!response.ok) {
//         throw new Error('Failed to fetch total summary');
//       }
//       const data: TotalSummary[] = await response.json();
//       setSixMonthSummary(data);
//       const uniqueBrokers = [...new Set(data.map(s => s.broker))];
//       if (uniqueBrokers.length > 0 && selectedBrokers.length === 0) {
//         setSelectedBrokers([uniqueBrokers[0]]);
//       }
//     } catch (err) {
//       setSummaryError(err instanceof Error ? err.message : 'Failed to fetch summary');
//     } finally {
//       setIsSummaryLoading(false);
//       setIsLoading(false); // ✅ FIXED: Set loading to false after data is loaded
//     }
//   };

//   const rebuildSixMonthSummary = async () => {
//     try {
//       setIsSummaryLoading(true);
//       setSummaryError(null);
//       const resp = await fetch(`${API_BASE}/ledger/total-summary/calculate-and-store`, {
//         method: 'POST',
//       });
//       if (!resp.ok) {
//         const err = await resp.json().catch(() => ({}));
//         throw new Error(err?.detail?.error || 'Failed to rebuild total summary');
//       }
//       await fetchSixMonthSummary();
//     } catch (err) {
//       setSummaryError(err instanceof Error ? err.message : 'Failed to rebuild summary');
//     } finally {
//       setIsSummaryLoading(false);
//     }
//   };

//   const fetchExpiryDetailData = async (brokerName: string, year: number, month: number) => {
//     try {
//       setIsExpiryDetailLoading(true);
//       // ✅ FIXED: First fetch TotalSummary for this broker/month/year to get precomputed values
//       const summaryResponse = await fetch(
//         `${API_BASE}/ledger/total-summary/by-broker-expiry?broker=${encodeURIComponent(brokerName)}&month=${month}&year=${year}`
//       );
//       let summaryData: TotalSummary | null = null;
//       if (summaryResponse.ok) {
//         summaryData = await summaryResponse.json();
//       }
      
//       // Fetch detailed ledger entries for the modal display
//       const { startDate: cycleStart, endDate: cycleEnd } = getExpiryCycleDates(year, month);
//       const [ledgerResponse, dataEntryResponse] = await Promise.all([
//         fetch(
//           `${API_BASE}/data/broker/dataentry/ledger?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
//         ),
//         fetch(
//           `${API_BASE}/data/broker/dataentry?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
//         ),
//       ]);
      
//       if (!ledgerResponse.ok || !dataEntryResponse.ok) {
//         throw new Error('Failed to fetch detail data');
//       }
      
//       const ledgerJson: LedgerResponse = await ledgerResponse.json();
//       const dataEntryJson: DataEntryResponse = await dataEntryResponse.json();
//       const brokerEntries = (ledgerJson.ledger || []).filter((entry) => entry.broker === brokerName);
      
//       const aggregatedCycleData: Record<string, { gross_pnl: number; cost: number; net_pnl: number }> = {};
//       (dataEntryJson.data || []).forEach(entry => {
//         if (!entry.date) return;
//         const dateStr = parseDateKey(entry.date);
//         if (!dateStr) return;
//         if (!aggregatedCycleData[dateStr]) {
//           aggregatedCycleData[dateStr] = { gross_pnl: 0, cost: 0, net_pnl: 0 };
//         }
//         aggregatedCycleData[dateStr].gross_pnl += getGrossPnl(entry);
//         aggregatedCycleData[dateStr].cost += getCost(entry);
//         aggregatedCycleData[dateStr].net_pnl += getNetPnl(entry);
//       });
      
//       const enrichedBrokerEntries = brokerEntries.map(ledgerEntry => {
//         const ledgerDate = parseDateKey(ledgerEntry.date);
//         const aggregated = aggregatedCycleData[ledgerDate];
//         if (aggregated) {
//           return {
//             ...ledgerEntry,
//             gross_pnl: aggregated.gross_pnl,
//             cost: aggregated.cost,
//             net_pnl: aggregated.net_pnl,
//           };
//         }
//         return ledgerEntry;
//       });
      
//       // Compute sharing directly from ledger entries (matches popup TOTAL row)
//       const sharingFromLedger = brokerEntries.reduce(
//         (sum, entry) => sum + (entry.value_sharing || 0),
//         0
//       );

//       // ✅ FIXED: Use TotalSummary data if available, but override sharing to match ledger totals
//       if (summaryData) {
//         const updatedSummary: TotalSummary = {
//           ...summaryData,
//           sharing: sharingFromLedger,
//           net_pnl_after_sharing: (summaryData.net_pnl || 0) - sharingFromLedger,
//           net_pnl_final:
//             (summaryData.net_pnl || 0) - sharingFromLedger + (summaryData.adjustment || 0),
//         };

//         setExpiryDetailData(updatedSummary);
//         setExpiryDetailInterestValue(String(updatedSummary.interest || 0));
//         setExpiryDetailAdjustmentValue(String(updatedSummary.adjustment || 0));
//         setExpiryDetailSharingValue(String(updatedSummary.sharing || 0));

//         // Also patch the 6‑month summary row so the Sharing column reflects ledger totals
//         setSixMonthSummary((prev) =>
//           prev.map((row) =>
//             row.id === updatedSummary.id ? { ...row, sharing: updatedSummary.sharing, net_pnl_after_sharing: updatedSummary.net_pnl_after_sharing, net_pnl_final: updatedSummary.net_pnl_final } : row
//           )
//         );
//       } else {
//         // Fallback: calculate manually if TotalSummary not found
//         const margin = brokerEntries.length > 0
//           ? brokerEntries.reduce((max, entry) => Math.max(max, entry.margin), 0)
//           : 0;
//         const pnl = enrichedBrokerEntries.reduce((sum, e) => sum + (e.net_pnl || 0), 0);
//         const infraCost = ledgerJson.broker_infracost?.[brokerName]?.total || 0;
//         const interest = brokerEntries.reduce(
//           (sum, entry) => sum + (entry.value_percentage || 0),
//           0
//         );
//         const sharing = brokerEntries.reduce(
//           (sum, entry) => sum + (entry.value_sharing || 0),
//           0
//         );
//         const netPnl = pnl - interest - infraCost;
//         const netPnlAfterSharing = netPnl - sharing;
//         const adjustmentKey = `${brokerName}-${year}-${month}`;
//         const adjustment = (ledgerJson.adjustments || {})[adjustmentKey] || 0;
//         const netPnlFinal = netPnlAfterSharing + adjustment;
//         setExpiryDetailData({
//           id: 0,
//           broker: brokerName,
//           year,
//           month,
//           margin,
//           pnl,
//           interest,
//           infra_cost: infraCost,
//           net_pnl: netPnl,
//           sharing,
//           net_pnl_after_sharing: netPnlAfterSharing,
//           adjustment,
//           net_pnl_final: netPnlFinal,
//           start_date: dateKeyLocal(cycleStart),
//           end_date: dateKeyLocal(cycleEnd),
//         });
//         setExpiryDetailInterestValue(String(interest));
//         setExpiryDetailAdjustmentValue(String(adjustment));
//         setExpiryDetailSharingValue(String(sharing));
//       }
      
//       setExpiryDetailLedgerData(enrichedBrokerEntries);
//       setExpiryDetailInfraCost(ledgerJson.broker_infracost?.[brokerName] || null);
//     } catch (err) {
//       console.error('Failed to fetch expiry detail:', err);
//       setError(err instanceof Error ? err.message : 'Failed to fetch expiry detail');
//     } finally {
//       setIsExpiryDetailLoading(false);
//     }
//   };

//   const fetchLedgerData = async () => {
//     try {
//       setError(null);
//       const now = new Date();
//       const { startDate: cycleStart, endDate: cycleEnd } = getExpiryCycleDates(now.getFullYear(), now.getMonth());
//       setStartDate(dateKeyLocal(cycleStart));
//       setEndDate(dateKeyLocal(cycleEnd));
//       const [ledgerResponse, hierarchicalResponse, dataEntryResponse] = await Promise.all([
//         fetch(
//           `${API_BASE}/data/broker/dataentry/ledger?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
//         ),
//         fetch(
//           `${API_BASE}/data/broker/dataentry/hierarchical?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
//         ),
//         fetch(
//           `${API_BASE}/data/broker/dataentry?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
//         ),
//       ]);
//       if (!ledgerResponse.ok) {
//         throw new Error(`Failed to fetch ledger: ${ledgerResponse.status} ${ledgerResponse.statusText}`);
//       }
//       if (!hierarchicalResponse.ok) {
//         throw new Error(`Failed to fetch hierarchical: ${hierarchicalResponse.status} ${hierarchicalResponse.statusText}`);
//       }
//       if (!dataEntryResponse.ok) {
//         throw new Error(`Failed to fetch dataentry: ${dataEntryResponse.status} ${dataEntryResponse.statusText}`);
//       }
//       const ledgerData: LedgerResponse = await ledgerResponse.json();
//       const dataEntryData: DataEntryResponse = await dataEntryResponse.json();
//       setLedgerData(ledgerData.ledger || []);
//       setDataEntryData(dataEntryData.data || []);
//       setAdjustments(ledgerData.adjustments || {});
//       setInterests(ledgerData.interests || {});
//       setSharings(ledgerData.sharings || {});
//       if (selectedBroker) {
//         const now = new Date();
//         const adjustmentKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//         const interestKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//         const sharingKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//         setAdjustmentValue(String((ledgerData.adjustments || {})[adjustmentKey] || 0));
//         setInterestValue(String((ledgerData.interests || {})[interestKey] || 0));
//         setSharingValue(String((ledgerData.sharings || {})[sharingKey] || 0));
//       }
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to fetch ledger data');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   // ============================================================================
//   // SAVE HANDLERS
//   // ============================================================================
//   const handleSaveAdjustment = async () => {
//     if (!selectedBroker) return;
//     const now = new Date();
//     setIsSavingAdjustment(true);
//     setError(null);
//     try {
//       const value = parseFloat(adjustmentValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/adjustments`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: selectedBroker,
//           value: value,
//           month: now.getMonth(),
//           year: now.getFullYear(),
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save adjustment');
//       }
//       await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
//       await fetchSixMonthSummary(); // ✅ FIXED: Only refresh summary, no need for fetchLedgerData
//       setAdjustmentValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save adjustment');
//     } finally {
//       setIsSavingAdjustment(false);
//     }
//   };

//   const handleSaveInterest = async () => {
//     if (!selectedBroker) return;
//     const now = new Date();
//     setIsSavingInterest(true);
//     setError(null);
//     try {
//       const value = parseFloat(interestValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/interest/`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: selectedBroker,
//           interest: value,
//           month: now.getMonth(),
//           year: now.getFullYear(),
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save interest');
//       }
//       await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
//       await fetchSixMonthSummary(); // ✅ FIXED: Only refresh summary, no need for fetchLedgerData
//       setInterestValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save interest');
//     } finally {
//       setIsSavingInterest(false);
//     }
//   };

//   const handleSaveSharing = async () => {
//     if (!selectedBroker) return;
//     const now = new Date();
//     setIsSavingSharing(true);
//     setError(null);
//     try {
//       const value = parseFloat(sharingValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/sharing/`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: selectedBroker,
//           sharing: value,
//           month: now.getMonth(),
//           year: now.getFullYear(),
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save sharing');
//       }
//       await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
//       await fetchSixMonthSummary(); // ✅ FIXED: Only refresh summary, no need for fetchLedgerData
//       setSharingValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save sharing');
//     } finally {
//       setIsSavingSharing(false);
//     }
//   };

//   const handleSaveExpiryDetailInterest = async () => {
//     if (!expiryDetailBroker || !expiryDetailMonth) return;
//     setIsSavingInterest(true);
//     setError(null);
//     try {
//       const value = parseFloat(expiryDetailInterestValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/interest/`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: expiryDetailBroker,
//           interest: value,
//           month: expiryDetailMonth.month,
//           year: expiryDetailMonth.year,
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save interest');
//       }
//       await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
//       await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]); // ✅ FIXED: Refresh summary and detail data
//       setExpiryDetailInterestValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save interest');
//     } finally {
//       setIsSavingInterest(false);
//     }
//   };

//   const handleSaveExpiryDetailAdjustment = async () => {
//     if (!expiryDetailBroker || !expiryDetailMonth) return;
//     setIsSavingAdjustment(true);
//     setError(null);
//     try {
//       const value = parseFloat(expiryDetailAdjustmentValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/adjustments`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: expiryDetailBroker,
//           value: value,
//           month: expiryDetailMonth.month,
//           year: expiryDetailMonth.year,
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save adjustment');
//       }
//       await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
//       await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]); // ✅ FIXED: Refresh summary and detail data
//       setExpiryDetailAdjustmentValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save adjustment');
//     } finally {
//       setIsSavingAdjustment(false);
//     }
//   };

//   const handleSaveExpiryDetailSharing = async () => {
//     if (!expiryDetailBroker || !expiryDetailMonth) return;
//     setIsSavingSharing(true);
//     setError(null);
//     try {
//       const value = parseFloat(expiryDetailSharingValue) || 0;
//       const response = await fetch(`${API_BASE}/ledger/sharing/`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           broker: expiryDetailBroker,
//           sharing: value,
//           month: expiryDetailMonth.month,
//           year: expiryDetailMonth.year,
//         }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json().catch(() => ({}));
//         throw new Error(errorData.detail?.error || 'Failed to save sharing');
//       }
//       await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
//       await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]); // ✅ FIXED: Refresh summary and detail data
//       setExpiryDetailSharingValue(String(value));
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to save sharing');
//     } finally {
//       setIsSavingSharing(false);
//     }
//   };

//   const handleExpiryCellClick = (
//     broker: string,
//     year: number,
//     month: number
//   ) => {
//     setExpiryDetailBroker(broker);
//     setExpiryDetailMonth({ year, month });
//     setExpiryDetailModalOpen(true);
//     fetchExpiryDetailData(broker, year, month);
//   };

//   // ============================================================================
//   // EFFECTS
//   // ============================================================================
//   useEffect(() => {
//     if (!brokerModalOpen || !selectedBroker) return;
//     const now = new Date();
//     const adjustmentKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//     const interestKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//     const sharingKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
//     setAdjustmentValue(String(adjustments[adjustmentKey] || 0));
//     setInterestValue(String(interests[interestKey] || 0));
//     setSharingValue(String(sharings[sharingKey] || 0));
//   }, [brokerModalOpen, selectedBroker, adjustments, interests, sharings]);

//   // ✅ FIXED: Only fetch summary on mount, loading is set to false in fetchSixMonthSummary
//   useEffect(() => {
//     fetchSixMonthSummary();
//   }, []);

//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       const target = event.target as HTMLElement;
//       if (!target.closest('.broker-dropdown-container')) {
//         setBrokerDropdownOpen(false);
//       }
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   const sixMonthConfigs = useMemo(() => getLastSixMonthsConfig(), []);

//   const METRIC_ROWS = [
//     { key: 'margin', label: 'Margin', formatter: formatCurrency, isPNL: false },
//     { key: 'pnl', label: 'PNL', formatter: formatPNL, isPNL: true },
//     { key: 'interest', label: 'Interest', formatter: formatCurrency, isPNL: false },
//     { key: 'infra_cost', label: 'Infra Cost', formatter: formatPNL, isPNL: false },
//     { key: 'net_pnl', label: 'Net PNL', formatter: formatPNL, isPNL: true },
//     { key: 'sharing', label: 'Sharing', formatter: formatPNL, isPNL: false },
//     { key: 'net_pnl_after_sharing', label: 'Net PNL After Sharing', formatter: formatPNL, isPNL: true },
//     { key: 'adjustment', label: 'Adjustment', formatter: formatPNL, isPNL: true },
//     { key: 'net_pnl_final', label: 'Net PNL Final', formatter: formatPNL, isPNL: true },
//   ] as const;

//   // ✅ FIXED: Get broker list from sixMonthSummary instead of brokerSummaries
//   // ✅ Also sort alphabetically for a cleaner dropdown
//   const brokerList: string[] = Array.from(
//     new Set<string>(sixMonthSummary.map((s) => s.broker))
//   ).sort((a, b) => a.localeCompare(b));
//   const isAllBrokersSelected = selectedBrokers.includes('ALL_BROKERS') || selectedBrokers.length === 0;
//   const displayBrokerName = isAllBrokersSelected
//     ? 'All Brokers'
//     : selectedBrokers[0] || 'Select Broker';

//   // ============================================================================
//   // RENDER
//   // ============================================================================
//   return (
//     <div className='space-y-2'>
//       {/* Header */}
//       <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
//         <div>
//           <h1 className='text-xl font-bold text-gray-900'>Trading Ledger</h1>
//           <p className='text-xs text-gray-500 mt-1'>Last 6 Months Expiry Summary</p>
//         </div>
//       </div>

//       {/* Error State */}
//       {error && (
//         <div className='bg-white border border-red-600 rounded p-2'>
//           <div className='flex items-center gap-2 text-red-600'>
//             <AlertCircle className='w-4 h-4' />
//             <span className='font-medium text-xs'>Error:</span>
//             <span className='text-xs'>{error}</span>
//           </div>
//         </div>
//       )}

//       {/* Summary Error State */}
//       {summaryError && (
//         <div className='bg-white border border-red-600 rounded p-2'>
//           <div className='flex items-center gap-2 text-red-600'>
//             <AlertCircle className='w-4 h-4' />
//             <span className='font-medium text-xs'>Summary Error:</span>
//             <span className='text-xs'>{summaryError}</span>
//           </div>
//         </div>
//       )}

//       {/* Loading State */}
//       {isLoading && (
//         <div className='bg-white rounded border border-gray-200 p-4'>
//           <div className='flex items-center justify-center gap-2'>
//             <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-gray-800'></div>
//             <span className='text-gray-600 text-xs font-medium'>Loading 6-month summary...</span>
//           </div>
//         </div>
//       )}

//       {/* 6-Month Expiry Cycle Summary */}
//       <div className='bg-white rounded border border-gray-200 p-3 mt-3'>
//         <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3'>
//           <div>
//             <h2 className='text-sm font-semibold text-gray-900'>
//               6-Month Expiry Cycle Summary
//             </h2>
//             <p className='text-[11px] text-gray-500'>
//               {isAllBrokersSelected
//                 ? 'All brokers • Click any cell to view detailed data'
//                 : `Showing: ${selectedBrokers[0]} • Click any cell to view detailed data`}
//             </p>
//           </div>
//           {/* Broker Selection Dropdown */}
//           <div className='flex items-center gap-2'>
//             <button
//               onClick={rebuildSixMonthSummary}
//               disabled={isSummaryLoading}
//               className='px-3 py-1.5 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//               title='Recalculate and refresh TotalSummary (6 months)'
//             >
//               {isSummaryLoading ? 'Refreshing...' : 'Refresh'}
//             </button>
//             <div className='broker-dropdown-container relative'>
//             <button
//               onClick={() => setBrokerDropdownOpen(!brokerDropdownOpen)}
//               className='flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors'
//             >
//               <span>{displayBrokerName}</span>
//               <ChevronDown className={`w-3.5 h-3.5 text-gray-500 transition-transform ${brokerDropdownOpen ? 'rotate-180' : ''}`} />
//             </button>
//             {brokerDropdownOpen && (
//               <div className='absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto'>
//                 <div className='p-1'>
//                   {brokerList.map(broker => {
//                     const isSelected = selectedBrokers.includes(broker);
//                     return (
//                       <button
//                         key={broker}
//                         onClick={() => handleBrokerDropdownSelect(broker)}
//                         className={`w-full text-left px-3 py-2 text-[11px] rounded transition-colors ${
//                           isSelected
//                             ? 'bg-blue-50 text-blue-700 font-medium'
//                             : 'text-gray-700 hover:bg-gray-50'
//                         }`}
//                       >
//                         {broker}
//                       </button>
//                     );
//                   })}
//                   <button
//                     onClick={() => handleBrokerDropdownSelect('ALL_BROKERS')}
//                     className={`w-full text-left px-3 py-2 text-[11px] rounded transition-colors border-t border-gray-100 mt-1 pt-2 ${
//                       isAllBrokersSelected
//                         ? 'bg-blue-50 text-blue-700 font-medium'
//                         : 'text-gray-700 hover:bg-gray-50'
//                     }`}
//                   >
//                     All Brokers
//                   </button>
//                 </div>
//               </div>
//             )}
//             </div>
//           </div>
//         </div>

//         {summaryError && (
//           <div className='text-[11px] text-red-600 mb-2'>{summaryError}</div>
//         )}

//         {isSummaryLoading && (
//           <div className='py-4 text-center text-xs text-gray-500'>
//             Loading 6-month summary...
//           </div>
//         )}

//         {!isSummaryLoading && sixMonthSummary.length > 0 && (
//           <div className='space-y-4'>
//             {(() => {
//               const filteredSummary = getFilteredSummary();
//               const brokersToShow: string[] = Array.from(new Set<string>(filteredSummary.map((s) => s.broker)));
//               if (brokersToShow.length === 0) {
//                 return (
//                   <div className='text-center py-6 text-gray-500 text-sm'>
//                     No summary data available
//                   </div>
//                 );
//               }
//               return brokersToShow.map((broker: string) => {
//                 const brokerSummary = filteredSummary
//                   .filter(s => s.broker === broker)
//                   .slice()
//                   .sort((a, b) => (a.year - b.year) || (a.month - b.month));
//                 const totalNetPnlFinal = brokerSummary.reduce((sum, s) => {
//                   const pnlFinal = typeof s.net_pnl_final === 'string'
//                     ? parseFloat(s.net_pnl_final)
//                     : s.net_pnl_final;
//                   return sum + (pnlFinal || 0);
//                 }, 0);
//                 return (
//                   <div key={broker} className='border border-gray-200 rounded-lg overflow-hidden'>
//                     <div className='bg-gray-50 px-3 py-2 border-b border-gray-200 flex items-center justify-between'>
//                       <div className='flex items-center gap-2'>
//                         <span className='font-semibold text-gray-900 text-sm'>{broker}</span>
//                       </div>
//                       <div className='flex items-center gap-3 text-[10px]'>
//                         <span className='text-gray-600'>
//                           Net PNL Final:
//                           <span className={`font-medium ml-1 ${getPNLClass(totalNetPnlFinal)}`}>
//                             {formatPNL(totalNetPnlFinal)}
//                           </span>
//                         </span>
//                       </div>
//                     </div>
//                     <div className='overflow-x-auto'>
//                       <table className='w-full text-[11px]'>
//                         <thead className='bg-gray-50 border-b border-gray-200'>
//                           <tr>
//                             <th className='px-2 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-20 border-r border-gray-200 min-w-[80px]'>
//                               Expiry Cycle
//                             </th>
//                             {METRIC_ROWS.map(row => (
//                               <th
//                                 key={row.key}
//                                 className='px-2 py-2 text-right font-semibold text-gray-700 whitespace-nowrap min-w-[110px] cursor-help'
//                                 title={row.label}
//                               >
//                                 {row.label}
//                               </th>
//                             ))}
//                           </tr>
//                         </thead>
//                         <tbody className='bg-white divide-y divide-gray-100'>
//                           {brokerSummary.map((summaryData, index) => {
//                             const label = new Date(summaryData.year, summaryData.month, 1).toLocaleString('en-IN', { month: 'short' })
//                               + '-' + String(summaryData.year).slice(-2);
//                             return (
//                               <tr
//                                 key={`${broker}-${summaryData.year}-${summaryData.month}`}
//                                 className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-blue-50/50 transition-colors`}
//                               >
//                                 <td className='px-2 py-1.5 text-gray-900 font-medium whitespace-nowrap sticky left-0 bg-inherit z-10 border-r border-gray-200'>
//                                   {label}
//                                 </td>
//                                 {METRIC_ROWS.map(row => {
//                                   const rawValue = (summaryData as any)[row.key] ?? 0;
//                                   const value = typeof rawValue === 'number' ? rawValue : Number(rawValue) || 0;
//                                   const valueClass = row.isPNL ? getPNLClass(value) : 'text-gray-900';
//                                   return (
//                                     <td
//                                       key={`${broker}-${row.key}-${summaryData.year}-${summaryData.month}`}
//                                       onClick={() => handleExpiryCellClick(broker, summaryData.year, summaryData.month)}
//                                       className={`px-2 py-1.5 text-right whitespace-nowrap cursor-pointer hover:bg-blue-100/50 transition-colors ${valueClass}`}
//                                       title={`Click to view ${row.label} details for ${broker} - ${label}`}
//                                     >
//                                       {row.formatter(value)}
//                                     </td>
//                                   );
//                                 })}
//                               </tr>
//                             );
//                           })}
//                         </tbody>
//                       </table>
//                     </div>
//                   </div>
//                 );
//               });
//             })()}
//           </div>
//         )}

//         {!isSummaryLoading && sixMonthSummary.length === 0 && (
//           <div className='text-center py-6 text-gray-500 text-sm'>
//             No summary data available
//           </div>
//         )}
//       </div>

//       {/* Expiry Detail Modal */}
//       {expiryDetailModalOpen && expiryDetailBroker && expiryDetailMonth && (
//         <div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-2'>
//           <div className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
//             <div className='px-3 py-4 border-b border-gray-100 relative'>
//               <button
//                 onClick={() => {
//                   setExpiryDetailModalOpen(false);
//                   setExpiryDetailBroker(null);
//                   setExpiryDetailMonth(null);
//                   setExpiryDetailData(null);
//                   setExpiryDetailLedgerData([]);
//                   setExpiryDetailInfraCost(null);
//                 }}
//                 className='absolute top-3 right-3 p-1.5 hover:bg-gray-100 rounded-full transition-colors z-20 bg-white shadow-sm'
//               >
//                 <X className='w-4 h-4 text-gray-500' />
//               </button>
//               <div className='pr-10'>
//                 <h2 className='text-lg font-semibold text-gray-900'>
//                   Ledger Entries - {expiryDetailBroker}
//                 </h2>
//                 <div className='text-xs text-gray-500 mt-0.5'>
//                   {expiryDetailLedgerData.length} entries
//                   {expiryDetailData?.start_date && expiryDetailData?.end_date && (
//                     <span>
//                       {' '}
//                       • {formatDate(expiryDetailData.start_date)} to {formatDate(expiryDetailData.end_date)}
//                     </span>
//                   )}
//                 </div>
//               </div>
//               <div className='flex flex-col sm:flex-row sm:items-center gap-3 mt-3 pr-10'>
//                 <div className='flex items-center gap-2'>
//                   <span className='text-xs text-gray-600 whitespace-nowrap'>
//                     Interest:
//                   </span>
//                   <input
//                     type='number'
//                     value={expiryDetailInterestValue}
//                     onChange={(e) => setExpiryDetailInterestValue(e.target.value)}
//                     className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
//                   />
//                   <button
//                     onClick={handleSaveExpiryDetailInterest}
//                     disabled={isSavingInterest}
//                     className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                   >
//                     {isSavingInterest ? 'Saving...' : 'Save'}
//                   </button>
//                 </div>
//                 <div className='flex items-center gap-2'>
//                   <span className='text-xs text-gray-600 whitespace-nowrap'>
//                     Sharing:
//                   </span>
//                   <input
//                     type='number'
//                     value={expiryDetailSharingValue}
//                     onChange={(e) => setExpiryDetailSharingValue(e.target.value)}
//                     className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
//                   />
//                   <button
//                     onClick={handleSaveExpiryDetailSharing}
//                     disabled={isSavingSharing}
//                     className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                   >
//                     {isSavingSharing ? 'Saving...' : 'Save'}
//                   </button>
//                 </div>
//                 <div className='flex items-center gap-2'>
//                   <span className='text-xs text-gray-600 whitespace-nowrap'>
//                     Adjustment:
//                   </span>
//                   <input
//                     type='number'
//                     value={expiryDetailAdjustmentValue}
//                     onChange={(e) => {
//                       setExpiryDetailAdjustmentValue(e.target.value);
//                       if (expiryDetailData) {
//                         setExpiryDetailData({
//                           ...expiryDetailData,
//                           adjustment: parseFloat(e.target.value) || 0,
//                           net_pnl_final: (expiryDetailData.net_pnl_after_sharing) + (parseFloat(e.target.value) || 0),
//                         });
//                       }
//                     }}
//                     className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
//                   />
//                   <button
//                     onClick={handleSaveExpiryDetailAdjustment}
//                     disabled={isSavingAdjustment}
//                     className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                   >
//                     {isSavingAdjustment ? 'Saving...' : 'Save'}
//                   </button>
//                 </div>
//               </div>
//             </div>
//             <div className='flex-1 overflow-y-auto px-5 py-4'>
//               {isExpiryDetailLoading ? (
//                 <div className='flex items-center justify-center py-8'>
//                   <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-gray-800'></div>
//                   <span className='text-gray-600 text-xs font-medium ml-2'>Loading...</span>
//                 </div>
//               ) : expiryDetailLedgerData.length > 0 ? (
//                 <div className='overflow-x-auto'>
//                   <table className='w-full text-xs'>
//                     <thead className='bg-gray-50 border-b border-gray-200'>
//                       <tr>
//                         <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-10'>
//                           Date
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Margin
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Interest %
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Interest Value
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Sharing % (DataEntry)
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Sharing % (Table)
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Sharing %
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Sharing Value
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Gross P&L
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Cost
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Net P&L
//                         </th>
//                       </tr>
//                     </thead>
//                     <tbody className='bg-white divide-y divide-gray-200'>
//                       {expiryDetailLedgerData.map((entry, index) => (
//                         <tr key={`${entry.date}-${index}`} className='hover:bg-gray-50 transition-colors'>
//                           <td className='px-3 py-2 text-gray-900 whitespace-nowrap sticky left-0 bg-white'>
//                             {formatDate(entry.date)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatCurrency(entry.margin)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {entry.percent_interest.toFixed(2)}%
//                           </td>
//                           <td className='px-3 py-2 text-green-700 font-medium text-right whitespace-nowrap'>
//                             {formatCurrency(entry.value_percentage)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {(entry.dataentry_sharing ?? 0).toFixed(2)}%
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {(entry.sharing_table_value ?? 0).toFixed(2)}%
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {entry.sharing_percentage.toFixed(2)}%
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 font-medium text-right whitespace-nowrap'>
//                             {formatCurrency(entry.value_sharing || 0)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(entry.gross_pnl || 0)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(entry.cost || 0)}
//                           </td>
//                           <td className={`px-3 py-2 font-medium text-right whitespace-nowrap ${getPNLClass(entry.net_pnl || 0)}`}>
//                             {formatPNL(entry.net_pnl || 0)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                     <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
//                       <tr>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
//                           TOTAL ({expiryDetailLedgerData.length})
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatCurrency(Math.max(...expiryDetailLedgerData.map(e => e.margin), 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {expiryDetailLedgerData.reduce((sum, e) => sum + e.percent_interest, 0).toFixed(2)}%
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-green-700 text-right'>
//                           {formatCurrency(expiryDetailLedgerData.reduce((sum, e) => sum + e.value_percentage, 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {expiryDetailLedgerData
//                             .reduce((sum, e) => sum + (e.dataentry_sharing ?? 0), 0)
//                             .toFixed(2)}
//                           %
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {expiryDetailLedgerData
//                             .reduce((sum, e) => sum + (e.sharing_table_value ?? 0), 0)
//                             .toFixed(2)}
//                           %
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {expiryDetailLedgerData.reduce((sum, e) => sum + e.sharing_percentage, 0).toFixed(2)}%
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatCurrency(expiryDetailLedgerData.reduce((sum, e) => sum + (e.value_sharing || 0), 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.gross_pnl || 0), 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.cost || 0), 0))}
//                         </td>
//                         <td className={`px-3 py-2 text-[11px] font-bold text-right ${getPNLClass(expiryDetailLedgerData.reduce((sum, e) => sum + (e.net_pnl || 0), 0))}`}>
//                           {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.net_pnl || 0), 0))}
//                         </td>
//                       </tr>
//                     </tfoot>
//                   </table>
//                 </div>
//               ) : expiryDetailInfraCost?.servers && expiryDetailInfraCost.servers.length > 0 ? (
//                 <div className='overflow-x-auto'>
//                   <table className='w-full text-xs'>
//                     <thead className='bg-gray-50 border-b border-gray-200'>
//                       <tr>
//                         <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap'>
//                           Server Name
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Server Rent
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Line Charge
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Rack Charge
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Total
//                         </th>
//                       </tr>
//                     </thead>
//                     <tbody className='bg-white divide-y divide-gray-200'>
//                       {expiryDetailInfraCost.servers.map((server, index) => (
//                         <tr key={`${server.server_id}-${index}`} className='hover:bg-gray-50 transition-colors'>
//                           <td className='px-3 py-2 text-gray-900 whitespace-nowrap'>
//                             {server.server_name}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(server.server_rent)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(server.line_charge)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(server.rack_charge)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 font-medium text-right whitespace-nowrap'>
//                             {formatPNL(server.total)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                     <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
//                       <tr>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
//                           TOTAL ({expiryDetailInfraCost.servers.length} servers)
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.server_rent, 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.line_charge, 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.rack_charge, 0))}
//                         </td>
//                         <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                           {formatPNL(expiryDetailInfraCost.total)}
//                         </td>
//                       </tr>
//                     </tfoot>
//                   </table>
//                 </div>
//               ) : (
//                 <div className='text-center py-8 text-gray-500 text-sm'>
//                   No data available for this expiry cycle
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Broker Details Modal */}
//       {brokerModalOpen && selectedBroker && (
//         <div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-2'>
//           <div className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
//             <div className='px-3 py-4 border-b border-gray-100 relative'>
//               <button
//                 onClick={() => {
//                   setBrokerModalOpen(false);
//                   setSelectedBroker(null);
//                 }}
//                 className='absolute top-3 right-3 p-1.5 hover:bg-gray-100 rounded-full transition-colors z-20 bg-white shadow-sm'
//               >
//                 <X className='w-4 h-4 text-gray-500' />
//               </button>
//               <div className='pr-10'>
//                 <h2 className='text-lg font-semibold text-gray-900'>
//                   Ledger Entries - {selectedBroker}
//                 </h2>
//                 <div className='text-xs text-gray-500 mt-0.5'>
//                   {brokerSummaries[selectedBroker]?.entryCount || 0} entries
//                   {startDate && endDate && (
//                     <span>
//                       {' '}
//                       • {formatDate(startDate)} to {formatDate(endDate)}
//                     </span>
//                   )}
//                 </div>
//               </div>
//               <div className='flex flex-col sm:flex-row sm:items-center gap-2 mt-3 pr-10'>
//                 <div className='flex flex-col sm:flex-row gap-3 w-full'>
//                   <div className='flex items-center gap-2'>
//                     <span className='text-xs text-gray-600 whitespace-nowrap'>
//                       Interest:
//                     </span>
//                     <input
//                       type='number'
//                       value={interestValue}
//                       onChange={(e) => setInterestValue(e.target.value)}
//                       className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
//                     />
//                     <button
//                       onClick={handleSaveInterest}
//                       disabled={isSavingInterest}
//                       className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                     >
//                       {isSavingInterest ? 'Saving...' : 'Save'}
//                     </button>
//                   </div>
//                   <div className='flex items-center gap-2'>
//                     <span className='text-xs text-gray-600 whitespace-nowrap'>
//                       Sharing:
//                     </span>
//                     <input
//                       type='number'
//                       value={sharingValue}
//                       onChange={(e) => setSharingValue(e.target.value)}
//                       className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
//                     />
//                     <button
//                       onClick={handleSaveSharing}
//                       disabled={isSavingSharing}
//                       className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                     >
//                       {isSavingSharing ? 'Saving...' : 'Save'}
//                     </button>
//                   </div>
//                   <div className='flex items-center gap-2'>
//                     <span className='text-xs text-gray-600 whitespace-nowrap'>
//                       Adjustment:
//                     </span>
//                     <input
//                       type='number'
//                       value={adjustmentValue}
//                       onChange={(e) => setAdjustmentValue(e.target.value)}
//                       className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
//                     />
//                     <button
//                       onClick={handleSaveAdjustment}
//                       disabled={isSavingAdjustment}
//                       className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
//                     >
//                       {isSavingAdjustment ? 'Saving...' : 'Save'}
//                     </button>
//                   </div>
//                 </div>
//               </div>
//             </div>
//             <div className='flex-1 overflow-y-auto px-5 py-4'>
//               {selectedBrokerEntries.length === 0 ? (
//                 <div className='text-center py-8 text-gray-500 text-sm'>
//                   No entries found for {selectedBroker}
//                 </div>
//               ) : (
//                 <div className='overflow-x-auto'>
//                   <table className='w-full text-xs'>
//                     <thead className='bg-gray-50 border-b border-gray-200'>
//                       <tr>
//                         <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-10'>
//                           Date
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Margin
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Interest %
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Interest Value
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Gross P&L
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Cost
//                         </th>
//                         <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
//                           Net P&L
//                         </th>
//                       </tr>
//                     </thead>
//                     <tbody className='bg-white divide-y divide-gray-200'>
//                       {selectedBrokerEntries.map((entry: LedgerEntry, index: number) => (
//                         <tr key={`${entry.date}-${index}`} className='hover:bg-gray-50 transition-colors'>
//                           <td className='px-3 py-2 text-gray-900 whitespace-nowrap sticky left-0 bg-white'>
//                             {formatDate(entry.date)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatCurrency(entry.margin)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {entry.percent_interest.toFixed(2)}%
//                           </td>
//                           <td className='px-3 py-2 text-green-700 font-medium text-right whitespace-nowrap'>
//                             {formatCurrency(entry.value_percentage)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(entry.gross_pnl || 0)}
//                           </td>
//                           <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
//                             {formatPNL(entry.cost || 0)}
//                           </td>
//                           <td className={`px-3 py-2 font-medium text-right whitespace-nowrap ${getPNLClass(entry.net_pnl || 0)}`}>
//                             {formatPNL(entry.net_pnl || 0)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                     {brokerSummaries[selectedBroker] && (
//                       <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
//                         <tr>
//                           <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
//                             TOTAL ({selectedBrokerEntries.length})
//                           </td>
//                           <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                             {formatCurrency(
//                               Math.max(...selectedBrokerEntries.map((e: LedgerEntry) => e.margin), 0)
//                             )}
//                           </td>
//                           <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                             {selectedBrokerEntries
//                               .reduce((sum: number, e: LedgerEntry) => sum + e.percent_interest, 0)
//                               .toFixed(2)}
//                             %
//                           </td>
//                           <td className='px-3 py-2 text-[11px] font-bold text-green-700 text-right'>
//                             {formatCurrency(brokerSummaries[selectedBroker].totalValuePercentage)}
//                           </td>
//                           <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                             {formatPNL(
//                               selectedBrokerEntries.reduce(
//                                 (sum: number, e: LedgerEntry) => sum + (e.gross_pnl || 0),
//                                 0
//                               )
//                             )}
//                           </td>
//                           <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
//                             {formatPNL(
//                               selectedBrokerEntries.reduce((sum: number, e: LedgerEntry) => sum + (e.cost || 0), 0)
//                             )}
//                           </td>
//                           <td className={`px-3 py-2 text-[11px] font-bold text-right ${getPNLClass(selectedBrokerEntries.reduce((sum: number, e: LedgerEntry) => sum + (e.net_pnl || 0), 0))}`}>
//                             {formatPNL(
//                               selectedBrokerEntries.reduce((sum: number, e: LedgerEntry) => sum + (e.net_pnl || 0), 0)
//                             )}
//                           </td>
//                         </tr>
//                       </tfoot>
//                     )}
//                   </table>
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Empty State */}
//       {!isLoading && !error && ledgerData.length === 0 && sixMonthSummary.length === 0 && (
//         <div className='bg-white rounded border border-gray-200 p-6 text-center'>
//           <Calendar className='w-8 h-8 text-gray-400 mx-auto mb-2' />
//           <h3 className='text-sm font-medium text-gray-900 mb-0.5'>No data available</h3>
//           <p className='text-xs text-gray-600'>
//             The 6-month summary is loading or no data exists
//           </p>
//         </div>
//       )}
//     </div>
//   );
// };

// export default TradingLedger;


import { useState, useEffect, useMemo } from 'react';
import { Calendar, AlertCircle, X, ChevronDown } from 'lucide-react';
// Use local API in dev, production microservice API otherwise
// const API_BASE =
//   (typeof window !== 'undefined' &&
//   (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
//   ? 'http://127.0.0.1:9000/api'
//   : 'https://microservice.bullscatch.com/api';

const API_BASE = 'https://microservice.bullscatch.com/api';
// const API_BASE = 'http://127.0.0.1:9000/api';

// ============================================================================
// INTERFACES
// ============================================================================
interface LedgerEntry {
  date: string;
  broker: string;
  margin: number;
  percent_interest: number;
  sharing_percentage: number;
  value_percentage: number;
  value_sharing: number;
  dataentry_interest?: number;
  interest_table_value?: number;
  dataentry_sharing?: number;
  sharing_table_value?: number;
  gross_pnl?: number;
  cost?: number;
  net_pnl?: number;
}
interface DataEntry {
  grosspnl?: string | number;
  grossPnl?: string | number;
  gross_pnl?: string | number;
  cost?: string | number;
  netpnl?: string | number;
  netPnl?: string | number;
  net_pnl?: string | number;
  date?: string;
  broker?: string;
  [key: string]: any;
}
interface DataEntryResponse {
  data?: DataEntry[];
  [key: string]: any;
}
interface BrokerInfraCost {
  servers: Array<{
    server_id: number;
    server_name: string;
    server_rent: number;
    line_charge: number;
    rack_charge: number;
    total: number;
  }>;
  total: number;
}
interface LedgerResponse {
  start_date: string;
  end_date: string;
  total_records: number;
  ledger: LedgerEntry[];
  broker_infracost?: Record<string, BrokerInfraCost>;
  adjustments?: Record<string, number>;
  interests?: Record<string, number>;
  sharings?: Record<string, number>;
}
interface TotalSummary {
  id: number;
  broker: string;
  year: number;
  month: number;
  margin: number;
  pnl: number;
  interest: number;
  infra_cost: number;
  net_pnl: number;
  sharing: number;
  net_pnl_after_sharing: number;
  adjustment: number;
  net_pnl_final: number;
  start_date?: string;
  end_date?: string;
}
// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
const dateKeyLocal = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const parseDateKey = (dateStr: string | undefined): string => {
  if (!dateStr) return '';
  try {
    if (/^\d{4}-\d{2}-\d{2}/.test(dateStr.trim())) {
      return dateStr.trim().slice(0, 10);
    }
    const date = new Date(dateStr);
    return dateKeyLocal(date);
  } catch {
    return '';
  }
};
const getLastTuesday = (year: number, month: number): Date => {
  const lastDay = new Date(year, month + 1, 0);
  const day = lastDay.getDay();
  const daysToSubtract = day >= 2 ? day - 2 : 7 - (2 - day);
  const lastTuesday = new Date(year, month + 1, 0);
  lastTuesday.setDate(lastDay.getDate() - daysToSubtract);
  return lastTuesday;
};
const getExpiryCycleDates = (year: number, month: number) => {
  const currentExpiry = getLastTuesday(year, month);
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const previousExpiry = getLastTuesday(prevYear, prevMonth);
  const startDate = new Date(previousExpiry);
  startDate.setDate(startDate.getDate() + 1);
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(currentExpiry);
  endDate.setHours(23, 59, 59, 999);
  return {
    startDate,
    endDate,
    expiryDate: currentExpiry
  };
};
const formatCurrency = (value: number) => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  } else if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};
const formatPNL = (value: number) => {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
};
const formatDate = (dateStr: string) => {
  try {
    const trimmed = (dateStr || '').trim();
    const m = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s|T|$)/);
    const date = m
      ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
      : new Date(trimmed);
    if (Number.isNaN(date.getTime())) return trimmed;
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};
const getPNLClass = (value: number) => {
  return value >= 0 ? 'text-green-700' : 'text-red-700';
};
const getGrossPnl = (entry: DataEntry): number => {
  const value = entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0';
  return parseFloat(String(value)) || 0;
};
const getCost = (entry: DataEntry): number => {
  const value = entry.cost || '0';
  return parseFloat(String(value)) || 0;
};
const getNetPnl = (entry: DataEntry): number => {
  const raw = entry.netpnl ?? entry.net_pnl ?? entry.netPnl ?? '0';
  return parseFloat(String(raw)) || 0;
};
// ============================================================================
// MAIN COMPONENT
// ============================================================================
const TradingLedger = () => {
  // ✅ FIXED: Removed unused state variables (ledgerData, dataEntryData, adjustments, interests, sharings, startDate, endDate)
  // Data States
  const [adjustments, _setAdjustments] = useState<Record<string, number>>({});
  const [interests, _setInterests] = useState<Record<string, number>>({});
  const [sharings, _setSharings] = useState<Record<string, number>>({});
  const [sixMonthSummary, setSixMonthSummary] = useState<TotalSummary[]>([]);
  // Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isExpiryDetailLoading, setIsExpiryDetailLoading] = useState(false);
  const [isSavingAdjustment, setIsSavingAdjustment] = useState(false);
  const [isSavingInterest, setIsSavingInterest] = useState(false);
  const [isSavingSharing, setIsSavingSharing] = useState(false);
  // Error States
  const [error, setError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  // Broker Selection States
  const [selectedBroker, setSelectedBroker] = useState<string | null>(null);
  const [brokerDropdownOpen, setBrokerDropdownOpen] = useState(false);
  const [selectedBrokers, setSelectedBrokers] = useState<string[]>([]);
  // Modal States
  const [brokerModalOpen, setBrokerModalOpen] = useState(false);
  const [expiryDetailModalOpen, setExpiryDetailModalOpen] = useState(false);
  const [expiryDetailBroker, setExpiryDetailBroker] = useState<string | null>(null);
  const [expiryDetailMonth, setExpiryDetailMonth] = useState<{ year: number; month: number } | null>(null);
  const [expiryDetailData, setExpiryDetailData] = useState<TotalSummary | null>(null);
  const [expiryDetailLedgerData, setExpiryDetailLedgerData] = useState<LedgerEntry[]>([]);
  const [expiryDetailInfraCost, setExpiryDetailInfraCost] = useState<BrokerInfraCost | null>(null);
  // Input Values
  const [adjustmentValue, setAdjustmentValue] = useState<string>('0');
  const [interestValue, setInterestValue] = useState<string>('0');
  const [sharingValue, setSharingValue] = useState<string>('0');
  const [expiryDetailAdjustmentValue, setExpiryDetailAdjustmentValue] = useState<string>('0');
  const [expiryDetailInterestValue, setExpiryDetailInterestValue] = useState<string>('0');
  const [expiryDetailSharingValue, setExpiryDetailSharingValue] = useState<string>('0');
  // ============================================================================
  // HELPER: Refresh Total Summary
  // ============================================================================
  const refreshTotalSummary = async (broker: string, month: number, year: number): Promise<boolean> => {
    try {
      const response = await fetch(
        `${API_BASE}/ledger/total-summary/update-after-adjustment?broker=${encodeURIComponent(broker)}&month=${month}&year=${year}`,
        { method: 'POST' }
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        console.warn('TotalSummary refresh failed:', err);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Failed to refresh TotalSummary:', err);
      return false;
    }
  };
  // ============================================================================
  // MEMOIZED CALCULATIONS
  // ============================================================================
  const brokerSummaries = useMemo(() => {
    const grouped: Record<
      string,
      {
        maxMargin: number;
        maxValuePercentage: number;
        totalValuePercentage: number;
        totalValueSharing: number;
        avgInterest: number;
        entryCount: number;
        entries: LedgerEntry[];
      }
    > = {};
    const enrichedLedgerEntries = expiryDetailLedgerData;
    enrichedLedgerEntries.forEach(entry => {
      if (!grouped[entry.broker]) {
        grouped[entry.broker] = {
          maxMargin: 0,
          maxValuePercentage: 0,
          totalValuePercentage: 0,
          totalValueSharing: 0,
          avgInterest: 0,
          entryCount: 0,
          entries: [],
        };
      }
      grouped[entry.broker].maxMargin = Math.max(grouped[entry.broker].maxMargin, entry.margin);
      grouped[entry.broker].maxValuePercentage = Math.max(
        grouped[entry.broker].maxValuePercentage,
        entry.value_percentage
      );
      grouped[entry.broker].totalValuePercentage += entry.value_percentage;
      grouped[entry.broker].totalValueSharing += entry.value_sharing || 0;
      grouped[entry.broker].avgInterest += entry.percent_interest;
      grouped[entry.broker].entryCount += 1;
      grouped[entry.broker].entries.push(entry);
    });
    return grouped;
  }, [expiryDetailLedgerData]);
  const getFilteredSummary = () => {
    if (selectedBrokers.length === 0 || selectedBrokers.includes('ALL_BROKERS')) {
      return sixMonthSummary;
    }
    return sixMonthSummary.filter(s => selectedBrokers.includes(s.broker));
  };
  const handleBrokerDropdownSelect = (broker: string) => {
    if (broker === 'ALL_BROKERS') {
      setSelectedBrokers(['ALL_BROKERS']);
    } else {
      setSelectedBrokers([broker]);
    }
    setBrokerDropdownOpen(false);
  };
  // ============================================================================
  // API CALLS
  // ============================================================================
  const fetchSixMonthSummary = async () => {
    try {
      setIsSummaryLoading(true);
      setSummaryError(null);
      const response = await fetch(`${API_BASE}/ledger/total-summary/six-month`);
      if (!response.ok) {
        throw new Error('Failed to fetch total summary');
      }
      const data: TotalSummary[] = await response.json();
      setSixMonthSummary(data);
      const uniqueBrokers = [...new Set(data.map(s => s.broker))];
      if (uniqueBrokers.length > 0 && selectedBrokers.length === 0) {
        setSelectedBrokers([uniqueBrokers[0]]);
      }
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Failed to fetch summary');
    } finally {
      setIsSummaryLoading(false);
      setIsLoading(false);
    }
  };
  const rebuildSixMonthSummary = async () => {
    try {
      setIsSummaryLoading(true);
      setSummaryError(null);
      const resp = await fetch(`${API_BASE}/ledger/total-summary/calculate-and-store`, {
        method: 'POST',
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err?.detail?.error || 'Failed to rebuild total summary');
      }
      await fetchSixMonthSummary();
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Failed to rebuild summary');
    } finally {
      setIsSummaryLoading(false);
    }
  };
  const fetchExpiryDetailData = async (brokerName: string, year: number, month: number) => {
    try {
      setIsExpiryDetailLoading(true);
      const summaryResponse = await fetch(
        `${API_BASE}/ledger/total-summary/by-broker-expiry?broker=${encodeURIComponent(brokerName)}&month=${month}&year=${year}`
      );
      let summaryData: TotalSummary | null = null;
      if (summaryResponse.ok) {
        summaryData = await summaryResponse.json();
      }
      const { startDate: cycleStart, endDate: cycleEnd } = getExpiryCycleDates(year, month);
      const [ledgerResponse, dataEntryResponse] = await Promise.all([
        fetch(
          `${API_BASE}/data/broker/dataentry/ledger?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
        ),
        fetch(
          `${API_BASE}/data/broker/dataentry?startDate=${dateKeyLocal(cycleStart)}&endDate=${dateKeyLocal(cycleEnd)}`
        ),
      ]);
      if (!ledgerResponse.ok || !dataEntryResponse.ok) {
        throw new Error('Failed to fetch detail data');
      }
      const ledgerJson: LedgerResponse = await ledgerResponse.json();
      const dataEntryJson: DataEntryResponse = await dataEntryResponse.json();
      const brokerEntries = (ledgerJson.ledger || []).filter((entry) => entry.broker === brokerName);
      const aggregatedCycleData: Record<string, { gross_pnl: number; cost: number; net_pnl: number }> = {};
      (dataEntryJson.data || []).forEach(entry => {
        if (!entry.date) return;
        const dateStr = parseDateKey(entry.date);
        if (!dateStr) return;
        if (!aggregatedCycleData[dateStr]) {
          aggregatedCycleData[dateStr] = { gross_pnl: 0, cost: 0, net_pnl: 0 };
        }
        aggregatedCycleData[dateStr].gross_pnl += getGrossPnl(entry);
        aggregatedCycleData[dateStr].cost += getCost(entry);
        aggregatedCycleData[dateStr].net_pnl += getNetPnl(entry);
      });
      const enrichedBrokerEntries = brokerEntries.map(ledgerEntry => {
        const ledgerDate = parseDateKey(ledgerEntry.date);
        const aggregated = aggregatedCycleData[ledgerDate];
        if (aggregated) {
          return {
            ...ledgerEntry,
            gross_pnl: aggregated.gross_pnl,
            cost: aggregated.cost,
            net_pnl: aggregated.net_pnl,
          };
        }
        return ledgerEntry;
      });
      const sharingFromLedger = brokerEntries.reduce(
        (sum, entry) => sum + (entry.value_sharing || 0),
        0
      );
      if (summaryData) {
        const updatedSummary: TotalSummary = {
          ...summaryData,
          sharing: sharingFromLedger,
          net_pnl_after_sharing: (summaryData.net_pnl || 0) - sharingFromLedger,
          net_pnl_final:
            (summaryData.net_pnl || 0) - sharingFromLedger + (summaryData.adjustment || 0),
        };
        setExpiryDetailData(updatedSummary);
        setExpiryDetailInterestValue(String(updatedSummary.interest || 0));
        setExpiryDetailAdjustmentValue(String(updatedSummary.adjustment || 0));
        setExpiryDetailSharingValue(String(updatedSummary.sharing || 0));
        setSixMonthSummary((prev) =>
          prev.map((row) =>
            row.id === updatedSummary.id ? { ...row, sharing: updatedSummary.sharing, net_pnl_after_sharing: updatedSummary.net_pnl_after_sharing, net_pnl_final: updatedSummary.net_pnl_final } : row
          )
        );
      } else {
        const margin = brokerEntries.length > 0
          ? brokerEntries.reduce((max, entry) => Math.max(max, entry.margin), 0)
          : 0;
        const pnl = enrichedBrokerEntries.reduce((sum, e) => sum + (e.net_pnl || 0), 0);
        const infraCost = ledgerJson.broker_infracost?.[brokerName]?.total || 0;
        const interest = brokerEntries.reduce(
          (sum, entry) => sum + (entry.value_percentage || 0),
          0
        );
        const sharing = brokerEntries.reduce(
          (sum, entry) => sum + (entry.value_sharing || 0),
          0
        );
        const netPnl = pnl - interest - infraCost;
        const netPnlAfterSharing = netPnl - sharing;
        const adjustmentKey = `${brokerName}-${year}-${month}`;
        const adjustment = (ledgerJson.adjustments || {})[adjustmentKey] || 0;
        const netPnlFinal = netPnlAfterSharing + adjustment;
        setExpiryDetailData({
          id: 0,
          broker: brokerName,
          year,
          month,
          margin,
          pnl,
          interest,
          infra_cost: infraCost,
          net_pnl: netPnl,
          sharing,
          net_pnl_after_sharing: netPnlAfterSharing,
          adjustment,
          net_pnl_final: netPnlFinal,
          start_date: dateKeyLocal(cycleStart),
          end_date: dateKeyLocal(cycleEnd),
        });
        setExpiryDetailInterestValue(String(interest));
        setExpiryDetailAdjustmentValue(String(adjustment));
        setExpiryDetailSharingValue(String(sharing));
      }
      setExpiryDetailLedgerData(enrichedBrokerEntries);
      setExpiryDetailInfraCost(ledgerJson.broker_infracost?.[brokerName] || null);
    } catch (err) {
      console.error('Failed to fetch expiry detail:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch expiry detail');
    } finally {
      setIsExpiryDetailLoading(false);
    }
  };
  // ============================================================================
  // SAVE HANDLERS
  // ============================================================================
  const handleSaveAdjustment = async () => {
    if (!selectedBroker) return;
    const now = new Date();
    setIsSavingAdjustment(true);
    setError(null);
    try {
      const value = parseFloat(adjustmentValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/adjustments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: selectedBroker,
          value: value,
          month: now.getMonth(),
          year: now.getFullYear(),
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save adjustment');
      }
      await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
      await fetchSixMonthSummary();
      setAdjustmentValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save adjustment');
    } finally {
      setIsSavingAdjustment(false);
    }
  };
  const handleSaveInterest = async () => {
    if (!selectedBroker) return;
    const now = new Date();
    setIsSavingInterest(true);
    setError(null);
    try {
      const value = parseFloat(interestValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/interest/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: selectedBroker,
          interest: value,
          month: now.getMonth(),
          year: now.getFullYear(),
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save interest');
      }
      await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
      await fetchSixMonthSummary();
      setInterestValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save interest');
    } finally {
      setIsSavingInterest(false);
    }
  };
  const handleSaveSharing = async () => {
    if (!selectedBroker) return;
    const now = new Date();
    setIsSavingSharing(true);
    setError(null);
    try {
      const value = parseFloat(sharingValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/sharing/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: selectedBroker,
          sharing: value,
          month: now.getMonth(),
          year: now.getFullYear(),
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save sharing');
      }
      await refreshTotalSummary(selectedBroker, now.getMonth(), now.getFullYear());
      await fetchSixMonthSummary();
      setSharingValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sharing');
    } finally {
      setIsSavingSharing(false);
    }
  };
  const handleSaveExpiryDetailInterest = async () => {
    if (!expiryDetailBroker || !expiryDetailMonth) return;
    setIsSavingInterest(true);
    setError(null);
    try {
      const value = parseFloat(expiryDetailInterestValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/interest/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: expiryDetailBroker,
          interest: value,
          month: expiryDetailMonth.month,
          year: expiryDetailMonth.year,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save interest');
      }
      await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
      await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]);
      setExpiryDetailInterestValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save interest');
    } finally {
      setIsSavingInterest(false);
    }
  };
  const handleSaveExpiryDetailAdjustment = async () => {
    if (!expiryDetailBroker || !expiryDetailMonth) return;
    setIsSavingAdjustment(true);
    setError(null);
    try {
      const value = parseFloat(expiryDetailAdjustmentValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/adjustments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: expiryDetailBroker,
          value: value,
          month: expiryDetailMonth.month,
          year: expiryDetailMonth.year,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save adjustment');
      }
      await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
      await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]);
      setExpiryDetailAdjustmentValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save adjustment');
    } finally {
      setIsSavingAdjustment(false);
    }
  };
  const handleSaveExpiryDetailSharing = async () => {
    if (!expiryDetailBroker || !expiryDetailMonth) return;
    setIsSavingSharing(true);
    setError(null);
    try {
      const value = parseFloat(expiryDetailSharingValue) || 0;
      const response = await fetch(`${API_BASE}/ledger/sharing/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broker: expiryDetailBroker,
          sharing: value,
          month: expiryDetailMonth.month,
          year: expiryDetailMonth.year,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.error || 'Failed to save sharing');
      }
      await refreshTotalSummary(expiryDetailBroker, expiryDetailMonth.month, expiryDetailMonth.year);
      await Promise.all([fetchSixMonthSummary(), fetchExpiryDetailData(expiryDetailBroker, expiryDetailMonth.year, expiryDetailMonth.month)]);
      setExpiryDetailSharingValue(String(value));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sharing');
    } finally {
      setIsSavingSharing(false);
    }
  };
  const handleExpiryCellClick = (
    broker: string,
    year: number,
    month: number
  ) => {
    setExpiryDetailBroker(broker);
    setExpiryDetailMonth({ year, month });
    setExpiryDetailModalOpen(true);
    fetchExpiryDetailData(broker, year, month);
  };
  // ============================================================================
  // EFFECTS
  // ============================================================================
  useEffect(() => {
    if (!brokerModalOpen || !selectedBroker) return;
    const now = new Date();
    const adjustmentKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
    const interestKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
    const sharingKey = `${selectedBroker}-${now.getFullYear()}-${now.getMonth()}`;
    setAdjustmentValue(String(adjustments[adjustmentKey] || 0));
    setInterestValue(String(interests[interestKey] || 0));
    setSharingValue(String(sharings[sharingKey] || 0));
  }, [brokerModalOpen, selectedBroker, adjustments, interests, sharings]);
  useEffect(() => {
    fetchSixMonthSummary();
  }, []);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.broker-dropdown-container')) {
        setBrokerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  // ✅ FIXED: Removed unused getLastSixMonthsConfig function and sixMonthConfigs
  const METRIC_ROWS = [
    { key: 'margin', label: 'Margin', formatter: formatCurrency, isPNL: false },
    { key: 'pnl', label: 'PNL', formatter: formatPNL, isPNL: true },
    { key: 'interest', label: 'Interest', formatter: formatCurrency, isPNL: false },
    { key: 'infra_cost', label: 'Infra Cost', formatter: formatPNL, isPNL: false },
    { key: 'net_pnl', label: 'Net PNL', formatter: formatPNL, isPNL: true },
    { key: 'sharing', label: 'Sharing', formatter: formatPNL, isPNL: false },
    { key: 'net_pnl_after_sharing', label: 'Net PNL After Sharing', formatter: formatPNL, isPNL: true },
    { key: 'adjustment', label: 'Adjustment', formatter: formatPNL, isPNL: true },
    { key: 'net_pnl_final', label: 'Net PNL Final', formatter: formatPNL, isPNL: true },
  ] as const;
  const brokerList: string[] = Array.from(
    new Set<string>(sixMonthSummary.map((s) => s.broker))
  ).sort((a, b) => a.localeCompare(b));
  const isAllBrokersSelected = selectedBrokers.includes('ALL_BROKERS') || selectedBrokers.length === 0;
  const displayBrokerName = isAllBrokersSelected
    ? 'All Brokers'
    : selectedBrokers[0] || 'Select Broker';
  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <div className='space-y-2'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
        <div>
          <h1 className='text-xl font-bold text-gray-900'>Trading Ledger</h1>
          <p className='text-xs text-gray-500 mt-1'>Last 6 Months Expiry Summary</p>
        </div>
      </div>
      {/* Error State */}
      {error && (
        <div className='bg-white border border-red-600 rounded p-2'>
          <div className='flex items-center gap-2 text-red-600'>
            <AlertCircle className='w-4 h-4' />
            <span className='font-medium text-xs'>Error:</span>
            <span className='text-xs'>{error}</span>
          </div>
        </div>
      )}
      {/* Summary Error State */}
      {summaryError && (
        <div className='bg-white border border-red-600 rounded p-2'>
          <div className='flex items-center gap-2 text-red-600'>
            <AlertCircle className='w-4 h-4' />
            <span className='font-medium text-xs'>Summary Error:</span>
            <span className='text-xs'>{summaryError}</span>
          </div>
        </div>
      )}
      {/* Loading State */}
      {isLoading && (
        <div className='bg-white rounded border border-gray-200 p-4'>
          <div className='flex items-center justify-center gap-2'>
            <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-gray-800'></div>
            <span className='text-gray-600 text-xs font-medium'>Loading 6-month summary...</span>
          </div>
        </div>
      )}
      {/* 6-Month Expiry Cycle Summary */}
      <div className='bg-white rounded border border-gray-200 p-3 mt-3'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3'>
          <div>
            <h2 className='text-sm font-semibold text-gray-900'>
              6-Month Expiry Cycle Summary
            </h2>
            <p className='text-[11px] text-gray-500'>
              {isAllBrokersSelected
                ? 'All brokers • Click any cell to view detailed data'
                : `Showing: ${selectedBrokers[0]} • Click any cell to view detailed data`}
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <button
              onClick={rebuildSixMonthSummary}
              disabled={isSummaryLoading}
              className='px-3 py-1.5 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
              title='Recalculate and refresh TotalSummary (6 months)'
            >
              {isSummaryLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <div className='broker-dropdown-container relative'>
              <button
                onClick={() => setBrokerDropdownOpen(!brokerDropdownOpen)}
                className='flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors'
              >
                <span>{displayBrokerName}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-gray-500 transition-transform ${brokerDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {brokerDropdownOpen && (
                <div className='absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto'>
                  <div className='p-1'>
                    {brokerList.map(broker => {
                      const isSelected = selectedBrokers.includes(broker);
                      return (
                        <button
                          key={broker}
                          onClick={() => handleBrokerDropdownSelect(broker)}
                          className={`w-full text-left px-3 py-2 text-[11px] rounded transition-colors ${
                            isSelected
                              ? 'bg-blue-50 text-blue-700 font-medium'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {broker}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => handleBrokerDropdownSelect('ALL_BROKERS')}
                      className={`w-full text-left px-3 py-2 text-[11px] rounded transition-colors border-t border-gray-100 mt-1 pt-2 ${
                        isAllBrokersSelected
                          ? 'bg-blue-50 text-blue-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      All Brokers
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        {summaryError && (
          <div className='text-[11px] text-red-600 mb-2'>{summaryError}</div>
        )}
        {isSummaryLoading && (
          <div className='py-4 text-center text-xs text-gray-500'>
            Loading 6-month summary...
          </div>
        )}
        {!isSummaryLoading && sixMonthSummary.length > 0 && (
          <div className='space-y-4'>
            {(() => {
              const filteredSummary = getFilteredSummary();
              const brokersToShow: string[] = Array.from(new Set<string>(filteredSummary.map((s) => s.broker)));
              if (brokersToShow.length === 0) {
                return (
                  <div className='text-center py-6 text-gray-500 text-sm'>
                    No summary data available
                  </div>
                );
              }
              return brokersToShow.map((broker: string) => {
                const brokerSummary = filteredSummary
                  .filter(s => s.broker === broker)
                  .slice()
                  .sort((a, b) => (a.year - b.year) || (a.month - b.month));
                const totalNetPnlFinal = brokerSummary.reduce((sum, s) => {
                  const pnlFinal = typeof s.net_pnl_final === 'string'
                    ? parseFloat(s.net_pnl_final)
                    : s.net_pnl_final;
                  return sum + (pnlFinal || 0);
                }, 0);
                return (
                  <div key={broker} className='border border-gray-200 rounded-lg overflow-hidden'>
                    <div className='bg-gray-50 px-3 py-2 border-b border-gray-200 flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <span className='font-semibold text-gray-900 text-sm'>{broker}</span>
                      </div>
                      <div className='flex items-center gap-3 text-[10px]'>
                        <span className='text-gray-600'>
                          Net PNL Final:
                          <span className={`font-medium ml-1 ${getPNLClass(totalNetPnlFinal)}`}>
                            {formatPNL(totalNetPnlFinal)}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className='overflow-x-auto'>
                      <table className='w-full text-[11px]'>
                        <thead className='bg-gray-50 border-b border-gray-200'>
                          <tr>
                            <th className='px-2 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-20 border-r border-gray-200 min-w-[80px]'>
                              Expiry Cycle
                            </th>
                            {METRIC_ROWS.map(row => (
                              <th
                                key={row.key}
                                className='px-2 py-2 text-right font-semibold text-gray-700 whitespace-nowrap min-w-[110px] cursor-help'
                                title={row.label}
                              >
                                {row.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className='bg-white divide-y divide-gray-100'>
                          {brokerSummary.map((summaryData, index) => {
                            const label = new Date(summaryData.year, summaryData.month, 1).toLocaleString('en-IN', { month: 'short' })
                              + '-' + String(summaryData.year).slice(-2);
                            return (
                              <tr
                                key={`${broker}-${summaryData.year}-${summaryData.month}`}
                                className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-blue-50/50 transition-colors`}
                              >
                                <td className='px-2 py-1.5 text-gray-900 font-medium whitespace-nowrap sticky left-0 bg-inherit z-10 border-r border-gray-200'>
                                  {label}
                                </td>
                                {METRIC_ROWS.map(row => {
                                  const rawValue = (summaryData as any)[row.key] ?? 0;
                                  const value = typeof rawValue === 'number' ? rawValue : Number(rawValue) || 0;
                                  const valueClass = row.isPNL ? getPNLClass(value) : 'text-gray-900';
                                  return (
                                    <td
                                      key={`${broker}-${row.key}-${summaryData.year}-${summaryData.month}`}
                                      onClick={() => handleExpiryCellClick(broker, summaryData.year, summaryData.month)}
                                      className={`px-2 py-1.5 text-right whitespace-nowrap cursor-pointer hover:bg-blue-100/50 transition-colors ${valueClass}`}
                                      title={`Click to view ${row.label} details for ${broker} - ${label}`}
                                    >
                                      {row.formatter(value)}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}
        {!isSummaryLoading && sixMonthSummary.length === 0 && (
          <div className='text-center py-6 text-gray-500 text-sm'>
            No summary data available
          </div>
        )}
      </div>
      {/* Expiry Detail Modal */}
      {expiryDetailModalOpen && expiryDetailBroker && expiryDetailMonth && (
        <div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-2'>
          <div className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
            <div className='px-3 py-4 border-b border-gray-100 relative'>
              <button
                onClick={() => {
                  setExpiryDetailModalOpen(false);
                  setExpiryDetailBroker(null);
                  setExpiryDetailMonth(null);
                  setExpiryDetailData(null);
                  setExpiryDetailLedgerData([]);
                  setExpiryDetailInfraCost(null);
                }}
                className='absolute top-3 right-3 p-1.5 hover:bg-gray-100 rounded-full transition-colors z-20 bg-white shadow-sm'
              >
                <X className='w-4 h-4 text-gray-500' />
              </button>
              <div className='pr-10'>
                <h2 className='text-lg font-semibold text-gray-900'>
                  Ledger Entries - {expiryDetailBroker}
                </h2>
                <div className='text-xs text-gray-500 mt-0.5'>
                  {expiryDetailLedgerData.length} entries
                  {expiryDetailData?.start_date && expiryDetailData?.end_date && (
                    <span>
                      {' '}
                      • {formatDate(expiryDetailData.start_date)} to {formatDate(expiryDetailData.end_date)}
                    </span>
                  )}
                </div>
              </div>
              <div className='flex flex-col sm:flex-row sm:items-center gap-3 mt-3 pr-10'>
                <div className='flex items-center gap-2'>
                  <span className='text-xs text-gray-600 whitespace-nowrap'>
                    Interest:
                  </span>
                  <input
                    type='number'
                    value={expiryDetailInterestValue}
                    onChange={(e) => setExpiryDetailInterestValue(e.target.value)}
                    className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
                  />
                  <button
                    onClick={handleSaveExpiryDetailInterest}
                    disabled={isSavingInterest}
                    className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                  >
                    {isSavingInterest ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <div className='flex items-center gap-2'>
                  <span className='text-xs text-gray-600 whitespace-nowrap'>
                    Sharing:
                  </span>
                  <input
                    type='number'
                    value={expiryDetailSharingValue}
                    onChange={(e) => setExpiryDetailSharingValue(e.target.value)}
                    className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
                  />
                  <button
                    onClick={handleSaveExpiryDetailSharing}
                    disabled={isSavingSharing}
                    className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                  >
                    {isSavingSharing ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <div className='flex items-center gap-2'>
                  <span className='text-xs text-gray-600 whitespace-nowrap'>
                    Adjustment:
                  </span>
                  <input
                    type='number'
                    value={expiryDetailAdjustmentValue}
                    onChange={(e) => {
                      setExpiryDetailAdjustmentValue(e.target.value);
                      if (expiryDetailData) {
                        setExpiryDetailData({
                          ...expiryDetailData,
                          adjustment: parseFloat(e.target.value) || 0,
                          net_pnl_final: (expiryDetailData.net_pnl_after_sharing) + (parseFloat(e.target.value) || 0),
                        });
                      }
                    }}
                    className='w-24 px-2 py-1 text-xs border border-gray-300 rounded'
                  />
                  <button
                    onClick={handleSaveExpiryDetailAdjustment}
                    disabled={isSavingAdjustment}
                    className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                  >
                    {isSavingAdjustment ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
            <div className='flex-1 overflow-y-auto px-5 py-4'>
              {isExpiryDetailLoading ? (
                <div className='flex items-center justify-center py-8'>
                  <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-gray-800'></div>
                  <span className='text-gray-600 text-xs font-medium ml-2'>Loading...</span>
                </div>
              ) : expiryDetailLedgerData.length > 0 ? (
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs'>
                    <thead className='bg-gray-50 border-b border-gray-200'>
                      <tr>
                        <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-10'>
                          Date
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Margin
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Interest %
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Interest Value
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Sharing % (DataEntry)
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Sharing % (Table)
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Sharing %
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Sharing Value
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Gross P&L
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Cost
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Net P&L
                        </th>
                      </tr>
                    </thead>
                    <tbody className='bg-white divide-y divide-gray-200'>
                      {expiryDetailLedgerData.map((entry, index) => (
                        <tr key={`${entry.date}-${index}`} className='hover:bg-gray-50 transition-colors'>
                          <td className='px-3 py-2 text-gray-900 whitespace-nowrap sticky left-0 bg-white'>
                            {formatDate(entry.date)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatCurrency(entry.margin)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {entry.percent_interest.toFixed(2)}%
                          </td>
                          <td className='px-3 py-2 text-green-700 font-medium text-right whitespace-nowrap'>
                            {formatCurrency(entry.value_percentage)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {(entry.dataentry_sharing ?? 0).toFixed(2)}%
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {(entry.sharing_table_value ?? 0).toFixed(2)}%
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {entry.sharing_percentage.toFixed(2)}%
                          </td>
                          <td className='px-3 py-2 text-gray-900 font-medium text-right whitespace-nowrap'>
                            {formatCurrency(entry.value_sharing || 0)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(entry.gross_pnl || 0)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(entry.cost || 0)}
                          </td>
                          <td className={`px-3 py-2 font-medium text-right whitespace-nowrap ${getPNLClass(entry.net_pnl || 0)}`}>
                            {formatPNL(entry.net_pnl || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
                      <tr>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
                          TOTAL ({expiryDetailLedgerData.length})
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatCurrency(Math.max(...expiryDetailLedgerData.map(e => e.margin), 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {expiryDetailLedgerData.reduce((sum, e) => sum + e.percent_interest, 0).toFixed(2)}%
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-green-700 text-right'>
                          {formatCurrency(expiryDetailLedgerData.reduce((sum, e) => sum + e.value_percentage, 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {expiryDetailLedgerData
                            .reduce((sum, e) => sum + (e.dataentry_sharing ?? 0), 0)
                            .toFixed(2)}
                          %
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {expiryDetailLedgerData
                            .reduce((sum, e) => sum + (e.sharing_table_value ?? 0), 0)
                            .toFixed(2)}
                          %
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {expiryDetailLedgerData.reduce((sum, e) => sum + e.sharing_percentage, 0).toFixed(2)}%
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatCurrency(expiryDetailLedgerData.reduce((sum, e) => sum + (e.value_sharing || 0), 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.gross_pnl || 0), 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.cost || 0), 0))}
                        </td>
                        <td className={`px-3 py-2 text-[11px] font-bold text-right ${getPNLClass(expiryDetailLedgerData.reduce((sum, e) => sum + (e.net_pnl || 0), 0))}`}>
                          {formatPNL(expiryDetailLedgerData.reduce((sum, e) => sum + (e.net_pnl || 0), 0))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : expiryDetailInfraCost?.servers && expiryDetailInfraCost.servers.length > 0 ? (
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs'>
                    <thead className='bg-gray-50 border-b border-gray-200'>
                      <tr>
                        <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap'>
                          Server Name
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Server Rent
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Line Charge
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Rack Charge
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className='bg-white divide-y divide-gray-200'>
                      {expiryDetailInfraCost.servers.map((server, index) => (
                        <tr key={`${server.server_id}-${index}`} className='hover:bg-gray-50 transition-colors'>
                          <td className='px-3 py-2 text-gray-900 whitespace-nowrap'>
                            {server.server_name}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(server.server_rent)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(server.line_charge)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(server.rack_charge)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 font-medium text-right whitespace-nowrap'>
                            {formatPNL(server.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
                      <tr>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
                          TOTAL ({expiryDetailInfraCost.servers.length} servers)
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.server_rent, 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.line_charge, 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailInfraCost.servers.reduce((sum, s) => sum + s.rack_charge, 0))}
                        </td>
                        <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                          {formatPNL(expiryDetailInfraCost.total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className='text-center py-8 text-gray-500 text-sm'>
                  No data available for this expiry cycle
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Broker Details Modal */}
      {brokerModalOpen && selectedBroker && (
        <div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-2'>
          <div className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
            <div className='px-3 py-4 border-b border-gray-100 relative'>
              <button
                onClick={() => {
                  setBrokerModalOpen(false);
                  setSelectedBroker(null);
                }}
                className='absolute top-3 right-3 p-1.5 hover:bg-gray-100 rounded-full transition-colors z-20 bg-white shadow-sm'
              >
                <X className='w-4 h-4 text-gray-500' />
              </button>
              <div className='pr-10'>
                <h2 className='text-lg font-semibold text-gray-900'>
                  Ledger Entries - {selectedBroker}
                </h2>
                <div className='text-xs text-gray-500 mt-0.5'>
                  {brokerSummaries[selectedBroker]?.entryCount || 0} entries
                </div>
              </div>
              <div className='flex flex-col sm:flex-row sm:items-center gap-2 mt-3 pr-10'>
                <div className='flex flex-col sm:flex-row gap-3 w-full'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-gray-600 whitespace-nowrap'>
                      Interest:
                    </span>
                    <input
                      type='number'
                      value={interestValue}
                      onChange={(e) => setInterestValue(e.target.value)}
                      className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
                    />
                    <button
                      onClick={handleSaveInterest}
                      disabled={isSavingInterest}
                      className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                    >
                      {isSavingInterest ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-gray-600 whitespace-nowrap'>
                      Sharing:
                    </span>
                    <input
                      type='number'
                      value={sharingValue}
                      onChange={(e) => setSharingValue(e.target.value)}
                      className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
                    />
                    <button
                      onClick={handleSaveSharing}
                      disabled={isSavingSharing}
                      className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                    >
                      {isSavingSharing ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-gray-600 whitespace-nowrap'>
                      Adjustment:
                    </span>
                    <input
                      type='number'
                      value={adjustmentValue}
                      onChange={(e) => setAdjustmentValue(e.target.value)}
                      className='w-20 px-2 py-1 text-xs border border-gray-300 rounded'
                    />
                    <button
                      onClick={handleSaveAdjustment}
                      disabled={isSavingAdjustment}
                      className='px-3 py-1 text-xs font-medium text-white bg-gray-800 hover:bg-gray-900 rounded disabled:bg-gray-400'
                    >
                      {isSavingAdjustment ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className='flex-1 overflow-y-auto px-5 py-4'>
              {expiryDetailLedgerData.length === 0 ? (
                <div className='text-center py-8 text-gray-500 text-sm'>
                  No entries found for {selectedBroker}
                </div>
              ) : (
                <div className='overflow-x-auto'>
                  <table className='w-full text-xs'>
                    <thead className='bg-gray-50 border-b border-gray-200'>
                      <tr>
                        <th className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap sticky left-0 bg-gray-50 z-10'>
                          Date
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Margin
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Interest %
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Interest Value
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Gross P&L
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Cost
                        </th>
                        <th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
                          Net P&L
                        </th>
                      </tr>
                    </thead>
                    <tbody className='bg-white divide-y divide-gray-200'>
                      {expiryDetailLedgerData.map((entry: LedgerEntry, index: number) => (
                        <tr key={`${entry.date}-${index}`} className='hover:bg-gray-50 transition-colors'>
                          <td className='px-3 py-2 text-gray-900 whitespace-nowrap sticky left-0 bg-white'>
                            {formatDate(entry.date)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatCurrency(entry.margin)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {entry.percent_interest.toFixed(2)}%
                          </td>
                          <td className='px-3 py-2 text-green-700 font-medium text-right whitespace-nowrap'>
                            {formatCurrency(entry.value_percentage)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(entry.gross_pnl || 0)}
                          </td>
                          <td className='px-3 py-2 text-gray-900 text-right whitespace-nowrap'>
                            {formatPNL(entry.cost || 0)}
                          </td>
                          <td className={`px-3 py-2 font-medium text-right whitespace-nowrap ${getPNLClass(entry.net_pnl || 0)}`}>
                            {formatPNL(entry.net_pnl || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {brokerSummaries[selectedBroker] && (
                      <tfoot className='bg-gray-50 border-t-2 border-gray-300'>
                        <tr>
                          <td className='px-3 py-2 text-[11px] font-bold text-gray-900'>
                            TOTAL ({expiryDetailLedgerData.length})
                          </td>
                          <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                            {formatCurrency(
                              Math.max(...expiryDetailLedgerData.map((e: LedgerEntry) => e.margin), 0)
                            )}
                          </td>
                          <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                            {expiryDetailLedgerData
                              .reduce((sum: number, e: LedgerEntry) => sum + e.percent_interest, 0)
                              .toFixed(2)}
                            %
                          </td>
                          <td className='px-3 py-2 text-[11px] font-bold text-green-700 text-right'>
                            {formatCurrency(brokerSummaries[selectedBroker].totalValuePercentage)}
                          </td>
                          <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                            {formatPNL(
                              expiryDetailLedgerData.reduce(
                                (sum: number, e: LedgerEntry) => sum + (e.gross_pnl || 0),
                                0
                              )
                            )}
                          </td>
                          <td className='px-3 py-2 text-[11px] font-bold text-gray-900 text-right'>
                            {formatPNL(
                              expiryDetailLedgerData.reduce((sum: number, e: LedgerEntry) => sum + (e.cost || 0), 0)
                            )}
                          </td>
                          <td className={`px-3 py-2 text-[11px] font-bold text-right ${getPNLClass(expiryDetailLedgerData.reduce((sum: number, e: LedgerEntry) => sum + (e.net_pnl || 0), 0))}`}>
                            {formatPNL(
                              expiryDetailLedgerData.reduce((sum: number, e: LedgerEntry) => sum + (e.net_pnl || 0), 0)
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Empty State */}
      {!isLoading && !error && sixMonthSummary.length === 0 && (
        <div className='bg-white rounded border border-gray-200 p-6 text-center'>
          <Calendar className='w-8 h-8 text-gray-400 mx-auto mb-2' />
          <h3 className='text-sm font-medium text-gray-900 mb-0.5'>No data available</h3>
          <p className='text-xs text-gray-600'>
            The 6-month summary is loading or no data exists
          </p>
        </div>
      )}
    </div>
  );
};
export default TradingLedger;