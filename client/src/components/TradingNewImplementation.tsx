import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
	Activity,
	ChevronUp,
	ChevronDown,
	RefreshCw,
	AlertCircle,
	Maximize2,
	X,
	ChevronLeft,
	ChevronRight,
	BarChart3,
	TrendingUp,
	Users,
	Target,
	Edit2,
} from 'lucide-react';
import DynamicChartModal from './DynamicChartModal';
import EquityCurves from './EquityCurves';
import api from '../services/api';

interface TradingJournalEntry {
	id: number;
	userno: number;
	strategy_name: string;
	strategy_type: string;
	instrument: string;
	min_m2m: number;
	max_m2m: number;
	m2m: number;
	turnover: number;
	cost: number;
	date: string;
	servername: string;
	dte: number;
	trading_type: string;
	binary_num: string;
	created_at: string;
	m2mcurve_url: string;
	spot_straddle_curve_url: string;
	deltacurve_url: string;
}

interface TradingJournalResponse {
	status: string;
	data: TradingJournalEntry[];
}

interface SettingsData {
	serverNumbers: Array<{ value: string; margin: number }>;
	userIds: string[];
	strategies: string[];
	strategyTypes: string[];
	instruments: string[];
	tags: Array<{ value: string; color: string }>;
}

const TradingNewImplementation = () => {
	const [journalData, setJournalData] = useState<TradingJournalEntry[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [expandedEntry, setExpandedEntry] = useState<number | null>(null);
	const [expandedChart, setExpandedChart] = useState<{
		entryId: number;
		chartType: 'm2m' | 'straddle' | 'delta';
	} | null>(null);
	const [dynamicModal, setDynamicModal] = useState<{
		entryId: number;
		chartType: 'm2m' | 'straddle' | 'delta';
	} | null>(null);
	const [isEditSubmitting, setIsEditSubmitting] = useState(false);
	const [editModalOpen, setEditModalOpen] = useState(false);
	const [editModalEntry, setEditModalEntry] =
		useState<TradingJournalEntry | null>(null);
	const [editFormData, setEditFormData] = useState({
		strategy_name: '',
		strategy_type: '',
		userno: '',
		servername: '',
	});
	const [settingsData, setSettingsData] = useState<SettingsData>({
		serverNumbers: [],
		userIds: [],
		strategies: [],
		strategyTypes: [],
		instruments: [],
		tags: [],
	});
	const [showConfirmation, setShowConfirmation] = useState(false);

	const [currentMonth, setCurrentMonth] = useState(new Date());
	const [selectedDate, setSelectedDate] = useState<Date | null>(new Date()); // Default to today
	const [showEquityAnalysis, setShowEquityAnalysis] = useState(false);
	const [showMonthAnalytics, setShowMonthAnalytics] = useState(false);
	const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

	// Trading type toggle (Dummy/Live) - currently for UI only
	const [tradingType, setTradingType] = useState<'dummy' | 'live'>('live');

	// Debug filter for zero entries
	const [filterZeroEntries, setFilterZeroEntries] = useState(false);

	const getLastTuesday = (year: number, month: number): Date => {
		const lastDay = new Date(year, month + 1, 0);
		const day = lastDay.getDay();

		const daysToSubtract = day >= 2 ? day - 2 : 7 - (2 - day);

		const lastTuesday = new Date(year, month + 1, 0);
		lastTuesday.setDate(lastDay.getDate() - daysToSubtract);

		return lastTuesday;
	};

	const getExpiryCycleDates = (referenceDate: Date) => {
		const year = referenceDate.getFullYear();
		const month = referenceDate.getMonth();

		const currentExpiry = getLastTuesday(year, month);

		const prevMonth = month === 0 ? 11 : month - 1;
		const prevYear = month === 0 ? year - 1 : year;
		const previousExpiry = getLastTuesday(prevYear, prevMonth);

		const startDate = new Date(previousExpiry);
		startDate.setDate(startDate.getDate() + 1);
		startDate.setHours(0, 0, 0, 0);

		const endDate = new Date(currentExpiry);
		endDate.setHours(23, 59, 59, 999);

		return { startDate, endDate, expiryDate: currentExpiry };
	};

	const getDaysInMonth = (date: Date) => {
		const { startDate, endDate } = getExpiryCycleDates(date);

		const days = [];

		const startingDayOfWeek = startDate.getDay();

		for (let i = 0; i < startingDayOfWeek; i++) {
			days.push(null);
		}

		const currentDate = new Date(startDate);
		while (currentDate <= endDate) {
			days.push(new Date(currentDate));
			currentDate.setDate(currentDate.getDate() + 1);
		}

		return days;
	};

	const getEntriesForDate = (date: Date) => {
		const day = String(date.getDate()).padStart(2, '0');
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const year = date.getFullYear();

		const formattedDate = `${day}_${month}_${year}`;

		return journalData.filter((entry) => {
			return entry.date === formattedDate;
		});
	};

	const getDaySummary = (date: Date) => {
		/**
		 * DAY SUMMARY CALCULATION EXPLANATION:
		 * For a selected date, we calculate:
		 *
		 * 1. M2M (Mark-to-Market):
		 *    - Sum of all entry.m2m values for the day
		 *    - Each entry's m2m is the current mark-to-market value
		 *    - totalM2M = entry1.m2m + entry2.m2m + ... entryN.m2m
		 *
		 * 2. Total Turnover:
		 *    - Sum of all entry.turnover values for the day
		 *    - totalTurnover = turnover1 + turnover2 + ... turnoverN
		 *
		 * 3. Total Cost (totalCost):
		 *    - Calculated as: Total Turnover * 0.0011 (0.11% brokerage)
		 *    - totalCost = totalTurnover * 0.0011
		 *    - Trading costs/brokerage fees
		 *
		 * 4. Gross P&L (totalGrossPnl):
		 *    - Set to totalM2M (sum of all m2m values)
		 *    - Represents current mark-to-market value before costs
		 *    - totalGrossPnl = totalM2M
		 *
		 * 5. Net P&L (totalPnl):
		 *    - Calculated as: Gross P&L - Total Cost
		 *    - totalPnl = totalGrossPnl - totalCost
		 *    - Final profit after deducting trading costs/brokerage
		 *
		 * All values are summed up from the array of entries for that specific day.
		 */
		const dayEntries = getEntriesForDate(date);
		if (dayEntries.length === 0) return null;

		const totalMaxM2M = dayEntries.reduce(
			(sum, entry) => sum + entry.max_m2m,
			0
		);
		const totalMinM2M = dayEntries.reduce(
			(sum, entry) => sum + entry.min_m2m,
			0
		);
		const totalM2M = dayEntries.reduce((sum, entry) => sum + entry.m2m, 0);
		const totalTurnover = dayEntries.reduce(
			(sum, entry) => sum + entry.turnover,
			0
		);
		const totalCost = totalTurnover * 0.0011;
		const uniqueUsers = new Set(dayEntries.map((entry) => entry.userno)).size;
		const totalGrossPnl = totalM2M;
		const totalPnl = totalGrossPnl - totalCost;
		const totalMargin = 0;

		return {
			entryCount: dayEntries.length,
			totalPnl,
			totalGrossPnl,
			totalMaxM2M,
			totalMinM2M,
			totalM2M,
			totalTurnover,
			totalCost,
			totalMargin,
			uniqueUsers,
			entries: dayEntries,
		};
	};

	const getMonthSummary = () => {
		const { startDate: monthStart, endDate: monthEnd } =
			getExpiryCycleDates(currentMonth);

		const monthEntries = journalData.filter((entry) => {
			const [day, month, year] = entry.date.split('_').map(Number);
			const entryDate = new Date(year, month - 1, day);
			return entryDate >= monthStart && entryDate <= monthEnd;
		});

		if (monthEntries.length === 0) return null;

		const totalTurnover = monthEntries.reduce(
			(sum, entry) => sum + entry.turnover,
			0
		);
		const totalCost = totalTurnover * 0.0011;

		const totalGrossPnl = monthEntries.reduce((sum, entry) => {
			return sum + entry.m2m;
		}, 0);

		const totalNetPnl = totalGrossPnl - totalCost;

		const totalMargin = 0;

		const uniqueUsers = new Set(monthEntries.map((entry) => entry.userno)).size;

		const uniqueDates = new Set(
			monthEntries.map((entry) => {
				const [day, month, year] = entry.date.split('_').map(Number);
				return new Date(year, month - 1, day).toDateString();
			})
		).size;

		const dateGroups = new Map<string, typeof monthEntries>();
		monthEntries.forEach((entry) => {
			const [day, month, year] = entry.date.split('_').map(Number);
			const dateKey = new Date(year, month - 1, day).toDateString();
			if (!dateGroups.has(dateKey)) {
				dateGroups.set(dateKey, []);
			}
			dateGroups.get(dateKey)!.push(entry);
		});

		const profitableDays = Array.from(dateGroups.entries()).filter(
			([, dayEntries]) => {
				const dayTotal = dayEntries.reduce((sum, entry) => sum + entry.m2m, 0);
				return dayTotal > 0;
			}
		).length;

		const winRate = uniqueDates > 0 ? (profitableDays / uniqueDates) * 100 : 0;

		const strategyPerformance = monthEntries.reduce((acc, entry) => {
			const strategy =
				entry.strategy_name === 'NA' ? 'No Strategy' : entry.strategy_name;
			if (!acc[strategy]) {
				acc[strategy] = {
					strategy,
					entries: 0,
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
				};
			}
			acc[strategy].entries += 1;
			acc[strategy].netPnl += entry.m2m;
			acc[strategy].grossPnl += entry.max_m2m;
			acc[strategy].cost += entry.cost;
			return acc;
		}, {} as Record<string, { strategy: string; entries: number; netPnl: number; grossPnl: number; cost: number }>);

		const strategies = Object.values(strategyPerformance)
			.map((strategy) => ({
				strategy: strategy.strategy,
				entries: strategy.entries,
				netPnl: strategy.netPnl,
				grossPnl: strategy.grossPnl,
				cost: strategy.cost,
				margin: 0,
			}))
			.sort((a, b) => b.netPnl - a.netPnl);

		const userPerformance = monthEntries.reduce((acc, entry) => {
			const userId = String(entry.userno);
			if (!acc[userId]) {
				acc[userId] = {
					userId,
					entries: 0,
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					profitableTrades: 0,
					tradingDays: new Set<string>(),
				};
			}
			acc[userId].entries += 1;
			acc[userId].netPnl += entry.m2m;
			acc[userId].grossPnl += entry.max_m2m;
			acc[userId].cost += entry.cost;
			if (entry.m2m > 0) acc[userId].profitableTrades += 1;
			const [day, month, year] = entry.date.split('_').map(Number);
			acc[userId].tradingDays.add(
				new Date(year, month - 1, day).toDateString()
			);
			return acc;
		}, {} as Record<string, { userId: string; entries: number; netPnl: number; grossPnl: number; cost: number; profitableTrades: number; tradingDays: Set<string> }>);

		const users = Object.values(userPerformance)
			.map((user) => ({
				userId: user.userId,
				entries: user.entries,
				netPnl: user.netPnl,
				grossPnl: user.grossPnl,
				cost: user.cost,
				margin: 0,
				profitableTrades: user.profitableTrades,
				tradingDays: user.tradingDays.size,
				winRate:
					user.entries > 0 ? (user.profitableTrades / user.entries) * 100 : 0,
				avgPnlPerTrade: user.entries > 0 ? user.netPnl / user.entries : 0,
				contributionPct:
					totalNetPnl !== 0 ? (user.netPnl / totalNetPnl) * 100 : 0,
			}))
			.sort((a, b) => b.netPnl - a.netPnl);

		return {
			totalEntries: monthEntries.length,
			totalNetPnl,
			totalGrossPnl,
			totalCost,
			totalMargin,
			uniqueUsers,
			tradingDays: uniqueDates,
			profitableDays,
			winRate,
			strategies,
			users,
		};
	};

	const navigateMonth = (direction: 'prev' | 'next') => {
		setCurrentMonth((prev) => {
			const newMonth = new Date(prev);
			if (direction === 'prev') {
				newMonth.setMonth(prev.getMonth() - 1);
			} else {
				newMonth.setMonth(prev.getMonth() + 1);
			}
			return newMonth;
		});
	};

	const handleDateSelect = (date: Date) => {
		setSelectedDate(date);
	};

	const fetchSettings = async () => {
		try {
			const response = await api.get('/trading/settings');
			const data = response.data;
			if (data) {
				setSettingsData({
					serverNumbers: data.serverNumbers || [],
					userIds: data.userIds || [],
					strategies: data.strategies || [],
					strategyTypes: data.strategyTypes || [],
					instruments: data.instruments || [],
					tags: data.tags || [],
				});
			}
		} catch (err) {
			console.error('Error fetching settings:', err);
		}
	};

	const fetchJournalData = async () => {
		try {
			setLoading(true);
			setError(null);

			const { startDate, endDate } = getExpiryCycleDates(currentMonth);

			const startDateStr = startDate.toISOString().split('T')[0];
			const endDateStr = endDate.toISOString().split('T')[0];

			// Use different endpoint based on trading type
			const endpoint =
				tradingType === 'live'
					? `https://microservice.bullscatch.com/api/data/trading-journal/live?startDate=${startDateStr}&endDate=${endDateStr}`
					: `https://microservice.bullscatch.com/api/data/trading-journal?startDate=${startDateStr}&endDate=${endDateStr}`;

			const response = await fetch(endpoint);
			const data: TradingJournalResponse = await response.json();

			if (data.status === 'success') {
				setJournalData(data.data);
			} else {
				setError('Failed to fetch trading journal data');
			}
		} catch (err) {
			setError('Error fetching trading journal data');
			console.error('Error fetching journal data:', err);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchSettings();
		fetchJournalData();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentMonth, tradingType]);

	const filteredData = (
		selectedDate ? getEntriesForDate(selectedDate) : journalData
	)
		.filter((entry) => {
			// If filter is enabled, exclude entries where m2m, max_m2m, min_m2m, and turnover are all 0
			if (filterZeroEntries) {
				const isZeroEntry =
					entry.m2m === 0 &&
					entry.max_m2m === 0 &&
					entry.min_m2m === 0 &&
					entry.turnover === 0;
				return !isZeroEntry;
			}
			return true;
		})
		.sort((a, b) => a.userno - b.userno);

	const formatCurrency = (value: number) => {
		return new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: 'INR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0,
		}).format(value);
	};

	const toggleEntryExpansion = (entryId: number) => {
		setExpandedEntry(expandedEntry === entryId ? null : entryId);
	};

	const openEditModal = (entry: TradingJournalEntry) => {
		setEditModalEntry(entry);
		setEditFormData({
			strategy_name: entry.strategy_name,
			strategy_type: entry.strategy_type,
			userno: entry.userno.toString(),
			servername: entry.servername,
		});
		setEditModalOpen(true);
	};

	const closeEditModal = () => {
		setEditModalOpen(false);
		setEditModalEntry(null);
		setEditFormData({
			strategy_name: '',
			strategy_type: '',
			userno: '',
			servername: '',
		});
	};

	const handleSaveEditEntry = async () => {
		if (!editModalEntry) return;

		try {
			setIsEditSubmitting(true);
			const editBody = {
				strategy_name: editFormData.strategy_name,
				strategy_type: editFormData.strategy_type,
				instrument: editModalEntry.instrument,
				userno: parseInt(editFormData.userno),
				servername: editFormData.servername,
			};

			const response = await fetch(
				`https://microservice.bullscatch.com/api/data/trading-journal/${editModalEntry.id}`,
				{
					method: 'PUT',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(editBody),
				}
			);

			if (response.ok) {
				// Show success message
				alert('Entry updated successfully');
				closeEditModal();
				setShowConfirmation(false);
				// Refresh the data
				fetchJournalData();
			} else {
				alert('Failed to update entry');
			}
		} catch (err) {
			console.error('Error updating entry:', err);
			alert('Error updating entry');
		} finally {
			setIsEditSubmitting(false);
		}
	};

	const openChartModal = (
		entryId: number,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		setExpandedChart({ entryId, chartType });
	};

	const closeChartModal = () => {
		setExpandedChart(null);
	};

	const openDynamicModal = (
		entryId: number,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		setDynamicModal({ entryId, chartType });
	};

	const closeDynamicModal = () => {
		setDynamicModal(null);
	};

	const getChartUrl = (
		entry: TradingJournalEntry,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		const baseUrl = 'https://microservice.bullscatch.com';
		switch (chartType) {
			case 'm2m':
				return `${baseUrl}${entry.m2mcurve_url}`;
			case 'straddle':
				return `${baseUrl}${entry.spot_straddle_curve_url}`;
			case 'delta':
				return `${baseUrl}${entry.deltacurve_url}`;
		}
	};

	const getChartTitle = (chartType: 'm2m' | 'straddle' | 'delta') => {
		switch (chartType) {
			case 'm2m':
				return 'M2M Performance Curve';
			case 'straddle':
				return 'Spot Straddle Curve';
			case 'delta':
				return 'Delta Curve';
		}
	};

	const HybridChart = ({
		entry,
		chartType,
		height = 160,
	}: {
		entry: TradingJournalEntry;
		chartType: 'm2m' | 'straddle' | 'delta';
		height?: number;
	}) => {
		const chartUrl = getChartUrl(entry, chartType);
		return (
			<div style={{ height }}>
				<img
					src={chartUrl}
					alt={getChartTitle(chartType)}
					className='w-full h-full object-contain rounded'
					onError={(e) => {
						const target = e.target as HTMLImageElement;
						target.style.display = 'none';
						target.nextElementSibling?.classList.remove('hidden');
					}}
				/>
				<div className='hidden text-center py-8 text-gray-500'>
					<Activity className='w-8 h-8 mx-auto mb-2 text-gray-400' />
					<p className='text-sm'>Chart loading...</p>
				</div>
			</div>
		);
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='p-2'>
				{/* Header Section */}
				<div className='mb-3'>
					<div className='flex items-center justify-between'>
						<div className='flex items-center gap-4'>
							{/* Dummy/Live Toggle */}
							<div className='flex items-center bg-black rounded-lg p-1'>
								<button
									onClick={() => setTradingType('dummy')}
									className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
										tradingType === 'dummy'
											? 'bg-white text-black shadow-sm'
											: 'text-white hover:text-gray-200'
									}`}
								>
									Dummy
								</button>
								<button
									onClick={() => setTradingType('live')}
									className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
										tradingType === 'live'
											? 'bg-white text-black shadow-sm'
											: 'text-white hover:text-gray-200'
									}`}
								>
									Live
								</button>
							</div>
						</div>
					</div>
				</div>

				<div className='bg-white rounded-lg shadow-sm border border-gray-100 mb-4 p-4'>
					<div className='flex items-center justify-between mb-4'>
						<div>
							<h2 className='text-sm font-semibold text-gray-900'>
								Select Date
							</h2>
							<p className='text-xs text-gray-500 mt-0.5'>
								Expiry Cycle:{' '}
								{(() => {
									const { startDate, endDate } =
										getExpiryCycleDates(currentMonth);
									return `${startDate.toLocaleDateString('en-US', {
										month: 'short',
										day: 'numeric',
									})} - ${endDate.toLocaleDateString('en-US', {
										month: 'short',
										day: 'numeric',
										year: 'numeric',
									})}`;
								})()}
							</p>
						</div>
						<div className='flex items-center gap-2'>
							<button
								onClick={() => navigateMonth('prev')}
								className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							>
								<ChevronLeft className='w-4 h-4 text-gray-600' />
							</button>
							<span className='text-sm font-medium text-gray-900 min-w-[160px] text-center'>
								{(() => {
									const { startDate, endDate } =
										getExpiryCycleDates(currentMonth);
									const startMonth = startDate.toLocaleDateString('en-US', {
										month: 'short',
									});
									const endMonth = endDate.toLocaleDateString('en-US', {
										month: 'short',
									});
									const year = endDate.getFullYear();

									if (startDate.getMonth() === endDate.getMonth()) {
										return `${endDate.toLocaleDateString('en-US', {
											month: 'long',
											year: 'numeric',
										})} Cycle`;
									}

									return `${startMonth} - ${endMonth} ${year} Cycle`;
								})()}
								<span className='block text-xs text-blue-600 font-normal'>
									Expiry Cycle
								</span>
							</span>
							<button
								onClick={() => navigateMonth('next')}
								className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							>
								<ChevronRight className='w-4 h-4 text-gray-600' />
							</button>
						</div>
					</div>

					{(() => {
						const monthSummary = getMonthSummary();
						if (!monthSummary) return null;

						return (
							<div className='mb-4 bg-gradient-to-r from-blue-50 to-green-50 border border-gray-200 rounded-lg p-3'>
								<div className='flex items-center justify-between mb-2'>
									<h3 className='text-sm font-semibold text-gray-900 flex items-center gap-2'>
										<BarChart3 className='w-4 h-4 text-blue-600' />{' '}
										{(() => {
											const { expiryDate } = getExpiryCycleDates(currentMonth);
											return expiryDate.toLocaleDateString('en-US', {
												month: 'long',
												day: 'numeric',
												year: 'numeric',
											});
										})()}{' '}
										Expiry
									</h3>
									<div className='flex items-center gap-2'>
										<button
											onClick={() => setShowEquityAnalysis(true)}
											className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 text-white text-xs font-medium rounded-lg hover:bg-gray-900 transition-colors shadow-sm'
										>
											<TrendingUp className='w-3.5 h-3.5' />
											Equity Analysis
										</button>
										{/* <button
											onClick={() => setShowMonthAnalytics(true)}
											className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 text-white text-xs font-medium rounded-lg hover:bg-gray-900 transition-colors shadow-sm'
										>
											<PieChart className='w-3.5 h-3.5' />
											View Detailed Analysis
										</button> */}
									</div>
								</div>

								<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2'>
									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Net P&L
										</div>
										<div
											className={`text-base font-bold ${
												monthSummary.totalNetPnl >= 0
													? 'text-green-600'
													: 'text-red-600'
											}`}
										>
											₹{Math.abs(monthSummary.totalNetPnl).toLocaleString()}
											{monthSummary.totalNetPnl >= 0 ? '+' : '-'}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Gross P&L
										</div>
										<div className='text-base font-bold text-gray-900'>
											₹{Math.abs(monthSummary.totalGrossPnl).toLocaleString()}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Total Cost
										</div>
										<div className='text-base font-bold text-gray-900'>
											₹{monthSummary.totalCost.toLocaleString()}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Margin Used
										</div>
										<div className='text-base font-bold text-blue-600'>
											₹{(monthSummary.totalMargin / 10000000).toFixed(2)}Cr
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Trading Days
										</div>
										<div className='text-base font-bold text-purple-600'>
											{monthSummary.tradingDays}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Win Rate
										</div>
										<div className='text-base font-bold text-green-600'>
											{monthSummary.winRate.toFixed(1)}%
										</div>
									</div>
								</div>

								<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 mt-2'>
									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Win Days
										</div>
										<div className='text-base font-bold text-green-600'>
											{monthSummary.profitableDays}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Lose Days
										</div>
										<div className='text-base font-bold text-red-600'>
											{monthSummary.tradingDays - monthSummary.profitableDays}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Lose Rate
										</div>
										<div className='text-base font-bold text-red-600'>
											{(100 - monthSummary.winRate).toFixed(1)}%
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Total Entries
										</div>
										<div className='text-base font-bold text-gray-900'>
											{monthSummary.totalEntries}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Active Users
										</div>
										<div className='text-base font-bold text-blue-600'>
											{monthSummary.uniqueUsers}
										</div>
									</div>

									<div className='bg-white rounded-lg p-2 shadow-sm'>
										<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
											Avg P&L/Day
										</div>
										<div
											className={`text-base font-bold ${
												monthSummary.totalNetPnl >= 0
													? 'text-green-600'
													: 'text-red-600'
											}`}
										>
											₹
											{monthSummary.tradingDays > 0
												? (
														monthSummary.totalNetPnl / monthSummary.tradingDays
												  ).toFixed(0)
												: '0'}
										</div>
									</div>
								</div>
							</div>
						);
					})()}

					<div className='grid grid-cols-7 gap-1'>
						{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
							<div
								key={day}
								className='text-center text-xs font-medium text-gray-500 py-2'
							>
								{day}
							</div>
						))}

						{getDaysInMonth(currentMonth).map((day, index) => {
							if (!day) {
								return (
									<div
										key={index}
										className='h-16'
									/>
								);
							}

							const daySummary = getDaySummary(day);
							const isSelected =
								selectedDate &&
								day.toDateString() === selectedDate.toDateString();
							const isToday = day.toDateString() === new Date().toDateString();

							const { startDate, endDate, expiryDate } =
								getExpiryCycleDates(currentMonth);
							const isExpiryDate =
								day.toDateString() === expiryDate.toDateString();
							const isCycleStart =
								day.toDateString() === startDate.toDateString();
							const isCycleEnd = day.toDateString() === endDate.toDateString();

							return (
								<button
									key={index}
									onClick={() => handleDateSelect(day)}
									className={`group h-16 text-xs rounded-lg transition-all relative p-0.5 flex flex-col items-center justify-center hover:z-10 ${
										isSelected
											? 'bg-gray-900 text-white'
											: isExpiryDate
											? 'bg-orange-100 text-orange-900 font-bold border-2 border-orange-400 ring-2 ring-orange-200'
											: isToday
											? 'bg-blue-100 text-blue-900 font-semibold'
											: daySummary
											? 'bg-green-50 text-green-900 hover:bg-green-100 border border-green-200'
											: 'hover:bg-gray-100 text-gray-700'
									}`}
								>
									{isCycleStart && (
										<span className='absolute top-0 left-0 text-[7px] bg-gradient-to-r from-green-500 to-green-600 text-white px-1.5 py-0.5 rounded-br font-bold shadow-sm'>
											START
										</span>
									)}

									{isCycleEnd && isExpiryDate && (
										<span className='absolute top-0 right-0 text-[7px] bg-gradient-to-r from-red-500 to-red-600 text-white px-1.5 py-0.5 rounded-bl font-bold shadow-sm'>
											END
										</span>
									)}

									<div className='font-medium'>
										{day.getDate()}
										{isExpiryDate && (
											<span className='block text-[8px] font-bold text-orange-600'>
												EXPIRY
											</span>
										)}
									</div>
									{daySummary && (
										<>
											<div className='group-hover:hidden mt-0.5 text-[9px] leading-tight'>
												<div
													className={`font-bold ${
														daySummary.totalPnl >= 0
															? isSelected
																? 'text-green-300'
																: 'text-green-600'
															: isSelected
															? 'text-red-300'
															: 'text-red-600'
													}`}
												>
													₹{Math.abs(daySummary.totalPnl).toLocaleString()}
													{daySummary.totalPnl >= 0 ? '+' : '-'}
												</div>
												<div
													className={`${
														isSelected ? 'text-gray-400' : 'text-gray-500'
													} text-[8px]`}
												>
													{daySummary.uniqueUsers} user
													{daySummary.uniqueUsers !== 1 ? 's' : ''}
												</div>
											</div>

											<div className='hidden group-hover:block absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full mb-2 z-50'>
												<div className='bg-white border-2 border-gray-900 rounded-lg shadow-2xl p-3 min-w-[160px]'>
													<div className='text-xs font-semibold text-gray-900 mb-2 pb-2 border-b border-gray-200'>
														{day.toLocaleDateString('en-US', {
															month: 'short',
															day: 'numeric',
														})}
													</div>

													<div className='space-y-1.5 text-[10px]'>
														<div className='flex justify-between items-center'>
															<span className='text-gray-600 font-medium'>
																M2M:
															</span>
															<span
																className={`font-bold ${
																	daySummary.totalM2M >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(daySummary.totalM2M).toLocaleString()}
																{daySummary.totalM2M >= 0 ? '+' : '-'}
															</span>
														</div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600 font-medium'>
																Net P&L:
															</span>
															<span
																className={`font-bold ${
																	daySummary.totalPnl >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(daySummary.totalPnl).toLocaleString()}
																{daySummary.totalPnl >= 0 ? '+' : '-'}
															</span>
														</div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600'>Gross P&L:</span>
															<span className='text-gray-900 font-medium'>
																₹
																{Math.abs(
																	daySummary.totalGrossPnl
																).toLocaleString()}
															</span>
														</div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600'>Cost:</span>
															<span className='text-gray-900 font-medium'>
																₹{daySummary.totalCost.toLocaleString()}
															</span>
														</div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600'>Margin:</span>
															<span className='text-blue-600 font-medium'>
																₹
																{(daySummary.totalMargin / 10000000).toFixed(2)}
																Cr
															</span>
														</div>

														<div className='border-t border-gray-200 my-1.5'></div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600'>Users:</span>
															<span className='text-gray-900 font-medium'>
																{daySummary.uniqueUsers}
															</span>
														</div>

														<div className='flex justify-between items-center'>
															<span className='text-gray-600'>Entries:</span>
															<span className='text-gray-900 font-medium'>
																{daySummary.entryCount}
															</span>
														</div>
													</div>

													<div className='absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full'>
														<div className='w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-gray-900'></div>
													</div>
												</div>
											</div>
										</>
									)}
									{daySummary && (
										<div className='absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full' />
									)}
								</button>
							);
						})}
					</div>

					{selectedDate && (
						<div className='mt-4 pt-4 border-t border-gray-200'>
							<div className='flex items-center justify-between mb-3'>
								<div>
									<p className='text-sm font-medium text-gray-900'>
										Selected:{' '}
										{selectedDate.toLocaleDateString('en-US', {
											weekday: 'long',
											year: 'numeric',
											month: 'long',
											day: 'numeric',
										})}
									</p>
									<p className='text-xs text-gray-500'>
										{getEntriesForDate(selectedDate).length} entries
									</p>
								</div>
								<button
									onClick={() => setSelectedDate(null)}
									className='text-xs text-gray-500 hover:text-gray-700 px-2 py-1 hover:bg-gray-100 rounded'
								>
									Clear filter
								</button>
							</div>
						</div>
					)}
				</div>

				{/* Selected Date Performance Analysis - Inline View */}
				{selectedDate &&
					(() => {
						const daySummary = getDaySummary(selectedDate);
						const dayEntries = daySummary?.entries || [];

						if (!daySummary) return null;

						const profitableEntries = dayEntries.filter(
							(e) => e.m2m > 0
						).length;

						return (
							<div className='mt-4 space-y-4'>
								{/* Day Summary */}
								<div className='bg-gray-50 rounded-lg p-4'>
									{/* Summary Cards with Formulas */}
									<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-4'>
										<div className='text-center'>
											<div className='text-lg font-semibold text-gray-900'>
												{daySummary.entryCount}
											</div>
											<div className='text-xs text-gray-500'>Entries</div>
										</div>
										<div className='text-center group relative'>
											<div
												className={`text-lg font-semibold ${
													daySummary.totalM2M >= 0
														? 'text-green-600'
														: 'text-red-600'
												}`}
											>
												₹{Math.abs(daySummary.totalM2M).toLocaleString()}
												{daySummary.totalM2M >= 0 ? '+' : '-'}
											</div>
											<div className='text-xs text-gray-500'>M2M</div>
											<div className='hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10'>
												Σ(m2m)
											</div>
										</div>
										<div className='text-center group relative'>
											<div
												className={`text-lg font-semibold ${
													daySummary.totalPnl >= 0
														? 'text-green-600'
														: 'text-red-600'
												}`}
											>
												₹{Math.abs(daySummary.totalPnl).toLocaleString()}
												{daySummary.totalPnl >= 0 ? '+' : '-'}
											</div>
											<div className='text-xs text-gray-500'>Net P&L</div>
											<div className='hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10'>
												Gross P&L - Cost
											</div>
										</div>
										<div className='text-center group relative'>
											<div
												className={`text-lg font-semibold ${
													daySummary.totalGrossPnl >= 0
														? 'text-green-600'
														: 'text-red-600'
												}`}
											>
												₹{Math.abs(daySummary.totalGrossPnl).toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>Gross P&L</div>
											<div className='hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10'>
												Σ(m2m)
											</div>
										</div>
										<div className='text-center'>
											<div className='text-lg font-semibold text-gray-900'>
												{daySummary.uniqueUsers}
											</div>
											<div className='text-xs text-gray-500'>Users</div>
										</div>
										<div className='text-center group relative'>
											<div className='text-lg font-semibold text-orange-600'>
												₹{daySummary.totalCost.toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>Total Cost</div>
											<div className='hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10'>
												Σ(turnover) × 0.0011
											</div>
										</div>
									</div>

									{/* Secondary Metrics Row */}
									<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3'>
										<div className='text-center'>
											<div className='text-sm font-medium text-gray-900'>
												₹{Math.abs(daySummary.totalMaxM2M).toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>Max M2M</div>
										</div>
										<div className='text-center'>
											<div className='text-sm font-medium text-red-600'>
												₹{Math.abs(daySummary.totalMinM2M).toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>Min M2M</div>
										</div>
										<div className='text-center'>
											<div className='text-sm font-medium text-gray-900'>
												{daySummary.entryCount > 0
													? (
															daySummary.totalM2M / daySummary.entryCount
													  ).toFixed(0)
													: '0'}
											</div>
											<div className='text-xs text-gray-500'>Avg M2M/Trade</div>
										</div>
										<div className='text-center'>
											<div className='text-sm font-medium text-green-600'>
												{profitableEntries}
											</div>
											<div className='text-xs text-gray-500'>Win Entries</div>
										</div>
										<div className='text-center'>
											<div className='text-sm font-medium text-red-600'>
												{daySummary.entryCount - profitableEntries}
											</div>
											<div className='text-xs text-gray-500'>Loss Entries</div>
										</div>
										<div className='text-center'>
											<div className='text-sm font-medium text-blue-600'>
												{daySummary.entryCount > 0
													? (
															(profitableEntries / daySummary.entryCount) *
															100
													  ).toFixed(1)
													: '0'}
												%
											</div>
											<div className='text-xs text-gray-500'>Win Rate</div>
										</div>
									</div>
								</div>

								{/* Performance Analysis */}
								<div className='space-y-4'>
									<h3 className='text-sm font-semibold text-gray-900 flex items-center gap-2'>
										<BarChart3 className='w-4 h-4' />
										Performance Analysis
									</h3>

									{/* Comprehensive Analysis Grid */}
									<div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
										{/* Top Users */}
										<div className='bg-white border border-gray-200 rounded-lg p-3'>
											<div className='flex items-center gap-2 mb-3'>
												<Users className='w-4 h-4 text-blue-600' />
												<h4 className='font-semibold text-gray-900 text-sm'>
													Top Users
												</h4>
											</div>
											<div className='space-y-1.5'>
												{(() => {
													const userStats = new Map<
														number,
														{
															entries: number;
															m2m: number;
															profitable: number;
														}
													>();
													dayEntries.forEach((entry) => {
														const stats = userStats.get(entry.userno) || {
															entries: 0,
															m2m: 0,
															profitable: 0,
														};
														stats.entries += 1;
														stats.m2m += entry.m2m;
														if (entry.m2m > 0) stats.profitable += 1;
														userStats.set(entry.userno, stats);
													});
													return Array.from(userStats.entries())
														.sort((a, b) => b[1].m2m - a[1].m2m)
														.slice(0, 8)
														.map(([userId, stats], index) => (
															<div
																key={userId}
																className='flex items-center justify-between text-xs'
															>
																<div className='flex items-center gap-2'>
																	<span className='w-4 h-4 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																		{index + 1}
																	</span>
																	<span className='font-medium'>{userId}</span>
																</div>
																<div className='flex items-center gap-2'>
																	<div
																		className={`font-semibold ${
																			stats.m2m >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}`}
																	>
																		₹{Math.abs(stats.m2m).toLocaleString()}
																	</div>
																	<div className='text-[10px] text-gray-500'>
																		{stats.entries} trades
																	</div>
																</div>
															</div>
														));
												})()}
											</div>
										</div>

										{/* Top Strategies */}
										<div className='bg-white border border-gray-200 rounded-lg p-3'>
											<div className='flex items-center gap-2 mb-3'>
												<Target className='w-4 h-4 text-green-600' />
												<h4 className='font-semibold text-gray-900 text-sm'>
													Top Strategies
												</h4>
											</div>
											<div className='space-y-1.5'>
												{(() => {
													const strategyStats = new Map<
														string,
														{
															entries: number;
															m2m: number;
															profitable: number;
														}
													>();
													dayEntries.forEach((entry) => {
														const strategy =
															entry.strategy_name === 'NA'
																? 'No Strategy'
																: entry.strategy_name;
														const stats = strategyStats.get(strategy) || {
															entries: 0,
															m2m: 0,
															profitable: 0,
														};
														stats.entries += 1;
														stats.m2m += entry.m2m;
														if (entry.m2m > 0) stats.profitable += 1;
														strategyStats.set(strategy, stats);
													});
													return Array.from(strategyStats.entries())
														.sort((a, b) => b[1].m2m - a[1].m2m)
														.slice(0, 8)
														.map(([strategy, stats], index) => (
															<div
																key={strategy}
																className='flex items-center justify-between text-xs'
															>
																<div className='flex items-center gap-2'>
																	<span className='w-4 h-4 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																		{index + 1}
																	</span>
																	<span
																		className='font-medium truncate'
																		title={strategy}
																	>
																		{strategy}
																	</span>
																</div>
																<div className='flex items-center gap-2'>
																	<div
																		className={`font-semibold ${
																			stats.m2m >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}`}
																	>
																		₹{Math.abs(stats.m2m).toLocaleString()}
																	</div>
																	<div className='text-[10px] text-gray-500'>
																		{stats.entries} trades
																	</div>
																</div>
															</div>
														));
												})()}
											</div>
										</div>
									</div>
								</div>
							</div>
						);
					})()}

				{loading ? (
					<div className='flex items-center justify-center py-12'>
						<div className='flex items-center gap-3'>
							<RefreshCw className='w-5 h-5 animate-spin text-blue-600' />
							<span className='text-gray-600'>Loading trading journal...</span>
						</div>
					</div>
				) : error ? (
					<div className='flex items-center justify-center py-12'>
						<div className='text-center'>
							<AlertCircle className='w-12 h-12 text-red-500 mx-auto mb-4' />
							<p className='text-red-600 font-medium'>{error}</p>
							<button
								onClick={fetchJournalData}
								className='mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors'
							>
								Try Again
							</button>
						</div>
					</div>
				) : (
					<div className='bg-white rounded shadow-sm border border-gray-200 overflow-hidden'>
						{/* Debug Filter Section */}
						<div className='px-3 py-2 bg-yellow-50 border-b border-yellow-200 flex items-center justify-between'>
							<span className='text-xs text-yellow-800 font-medium'>
								Debug Mode
							</span>
							<button
								onClick={() => setFilterZeroEntries(!filterZeroEntries)}
								className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
									filterZeroEntries
										? 'bg-red-600 text-white hover:bg-red-700'
										: 'bg-gray-200 text-gray-700 hover:bg-gray-300'
								}`}
							>
								{filterZeroEntries
									? 'Show Zero Entries Only'
									: 'Hide Zero Entries'}
							</button>
						</div>

						{/* Table Header */}
						<div className='grid grid-cols-[1fr_1.2fr_1.5fr_1fr_1fr_1fr_0.7fr_1.2fr_0.8fr] gap-3 px-3 py-2 bg-gray-100 border-b border-gray-200 font-semibold text-xs text-gray-700 sticky top-0 z-10'>
							<div>Date</div>
							<div>Server / User</div>
							<div>Strategy / Instrument</div>
							<div className='text-right'>M2M</div>
							<div className='text-right'>Max M2M</div>
							<div className='text-right'>Min M2M</div>
							<div className='text-center'>DTE</div>
							<div className='text-right'>Turnover / Cost</div>
							<div className='text-center'>Actions</div>
						</div>

						{/* Table Body */}
						<div className='divide-y divide-gray-100'>
							{filteredData.map((entry) => (
								<motion.div
									key={entry.id}
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									transition={{ duration: 0.15 }}
									onClick={() => toggleEntryExpansion(entry.id)}
									className='cursor-pointer hover:bg-gray-50 transition-colors'
								>
									<div className='grid grid-cols-[1fr_1.2fr_1.5fr_1fr_1fr_1fr_0.7fr_1.2fr_0.8fr] gap-3 px-3 py-2 items-center text-xs'>
										{/* Date */}
										<div className='text-gray-600 font-medium text-[11px]'>
											{entry.date}
										</div>

										{/* Server / User */}
										<div>
											<div className='font-medium text-gray-900 truncate text-[10px]'>
												{entry.servername}
											</div>
											<div className='flex items-center gap-1 mt-0.5'>
												<span className='w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center'>
													<span className='text-[8px] font-bold text-blue-600'>
														{entry.userno}
													</span>
												</span>
												<span className='text-[9px] text-gray-500'>
													User {entry.userno}
												</span>
											</div>
										</div>

										{/* Strategy / Instrument */}
										<div>
											<div className='font-semibold text-gray-900 truncate text-[11px]'>
												{entry.strategy_name === 'NA'
													? 'No Strategy'
													: entry.strategy_name}
											</div>
											<div className='text-[9px] text-gray-500 truncate'>
												{entry.instrument}
											</div>
										</div>

										{/* M2M */}
										<div
											className={`font-bold text-right ${
												entry.m2m > 0 ? 'text-green-600' : 'text-red-600'
											}`}
										>
											{formatCurrency(entry.m2m)}
										</div>

										{/* Max M2M */}
										<div
											className={`font-bold text-right ${
												entry.max_m2m > 0 ? 'text-green-600' : 'text-red-600'
											}`}
										>
											{formatCurrency(entry.max_m2m)}
										</div>

										{/* Min M2M */}
										<div className='font-bold text-red-600 text-right'>
											{formatCurrency(entry.min_m2m)}
										</div>

										{/* DTE */}
										<div className='text-center bg-gray-100 px-1.5 py-0.5 rounded text-gray-700 font-medium text-[11px]'>
											{entry.dte}
										</div>

										{/* Turnover / Cost */}
										<div className='text-right relative group'>
											<div className='text-gray-900 font-medium text-[11px]'>
												₹{entry.turnover.toLocaleString()}
											</div>
											<div className='text-[9px] text-gray-500'>
												Cost: ₹
												{(entry.turnover * 0.0011).toLocaleString(undefined, {
													minimumFractionDigits: 0,
													maximumFractionDigits: 2,
												})}
											</div>
											{/* Hover tooltip showing calculation */}
											<div className='hidden group-hover:block absolute bottom-full right-0 mb-2 bg-gray-900 text-white text-[9px] px-2 py-1 rounded whitespace-nowrap z-10'>
												₹{entry.turnover.toLocaleString()} × 0.0011
											</div>
										</div>

										{/* Actions */}
										<div className='flex items-center justify-center gap-1'>
											<button
												onClick={(e) => {
													e.stopPropagation();
													openEditModal(entry);
												}}
												className='p-1 hover:bg-green-50 rounded transition-colors'
												title='Edit Entry'
												disabled={isEditSubmitting}
											>
												<Edit2 className='w-4 h-4 text-green-600' />
											</button>
											<button
												onClick={(e) => {
													e.stopPropagation();
													toggleEntryExpansion(entry.id);
												}}
												className='p-1 hover:bg-blue-50 rounded transition-colors'
												title='Expand'
											>
												{expandedEntry === entry.id ? (
													<ChevronUp className='w-4 h-4 text-blue-600' />
												) : (
													<ChevronDown className='w-4 h-4 text-blue-600' />
												)}
											</button>
										</div>
									</div>

									<AnimatePresence>
										{expandedEntry === entry.id && (
											<motion.div
												initial={{ height: 0, opacity: 0 }}
												animate={{ height: 'auto', opacity: 1 }}
												exit={{ height: 0, opacity: 0 }}
												transition={{ duration: 0.2 }}
												className='border-t border-gray-100 bg-gray-50'
											>
												<div className='p-3'>
													<div className='mb-3'>
														<h4 className='text-xs font-semibold text-gray-700 mb-2'>
															All Details
														</h4>
														<div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-[11px]'>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Strategy Name
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.strategy_name}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Strategy Type
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.strategy_type}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Instrument
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.instrument}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Server
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.servername}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Max M2M
																</p>
																<p
																	className={`font-medium ${
																		entry.max_m2m > 0
																			? 'text-green-600'
																			: 'text-red-600'
																	}`}
																>
																	{formatCurrency(entry.max_m2m)}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Min M2M
																</p>
																<p className='text-red-600 font-medium'>
																	{formatCurrency(entry.min_m2m)}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>M2M</p>
																<p
																	className={`font-medium ${
																		entry.m2m > 0
																			? 'text-green-600'
																			: 'text-red-600'
																	}`}
																>
																	{formatCurrency(entry.m2m)}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Binary Num
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.binary_num}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Date
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.date}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Created At
																</p>
																<p className='text-gray-900 font-medium'>
																	{new Date(entry.created_at).toLocaleString(
																		'en-IN',
																		{
																			dateStyle: 'short',
																			timeStyle: 'short',
																		}
																	)}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Entry ID
																</p>
																<p className='text-gray-900 font-medium'>
																	#{entry.id}
																</p>
															</div>
														</div>
													</div>

													{/* Charts */}
													<div>
														<h4 className='text-xs font-semibold text-gray-700 mb-2'>
															Charts
														</h4>
														<div className='grid grid-cols-1 lg:grid-cols-3 gap-2'>
															{/* M2M Chart */}
															<div className='bg-blue-50 rounded border border-blue-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-blue-200'>
																	<h5 className='text-xs font-semibold text-blue-900'>
																		M2M Performance
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-blue-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-blue-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(entry.id, 'm2m');
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-blue-600 hover:bg-blue-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'm2m');
																			}}
																			className='p-0.5 hover:bg-blue-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-blue-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='m2m'
																		height={140}
																	/>
																</div>
															</div>

															{/* Straddle Chart */}
															<div className='bg-green-50 rounded border border-green-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-green-200'>
																	<h5 className='text-xs font-semibold text-green-900'>
																		Spot Straddle
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-green-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-green-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(
																						entry.id,
																						'straddle'
																					);
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-green-600 hover:bg-green-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'straddle');
																			}}
																			className='p-0.5 hover:bg-green-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-green-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='straddle'
																		height={140}
																	/>
																</div>
															</div>

															{/* Delta Chart */}
															<div className='bg-purple-50 rounded border border-purple-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-purple-200'>
																	<h5 className='text-xs font-semibold text-purple-900'>
																		Delta Curve
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-purple-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-purple-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(entry.id, 'delta');
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-purple-600 hover:bg-purple-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'delta');
																			}}
																			className='p-0.5 hover:bg-purple-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-purple-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='delta'
																		height={140}
																	/>
																</div>
															</div>
														</div>
													</div>
												</div>
											</motion.div>
										)}
									</AnimatePresence>
								</motion.div>
							))}
						</div>

						{filteredData.length === 0 && (
							<div className='text-center py-12'>
								<AlertCircle className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<p className='text-gray-500'>
									No trading entries found matching your criteria.
								</p>
							</div>
						)}
					</div>
				)}
			</div>

			<AnimatePresence>
				{expandedChart && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={closeChartModal}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.9, opacity: 0 }}
							className='bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden'
							onClick={(e) => e.stopPropagation()}
						>
							<div className='flex items-center justify-between p-4 border-b border-gray-200'>
								<h3 className='text-lg font-semibold text-gray-900'>
									{getChartTitle(expandedChart.chartType)}
								</h3>
								<button
									onClick={closeChartModal}
									className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>
							<div className='p-4'>
								{(() => {
									const entry = journalData.find(
										(e) => e.id === expandedChart.entryId
									);
									if (!entry) return null;

									return (
										<HybridChart
											entry={entry}
											chartType={expandedChart.chartType}
											height={500}
										/>
									);
								})()}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Dynamic Chart Modal */}
			<AnimatePresence>
				{dynamicModal &&
					(() => {
						const entry = journalData.find(
							(e) => e.id === dynamicModal.entryId
						);
						if (!entry) return null;

						// Map server names
						const serverMapping: { [key: string]: string } = {
							NSE_SERVER: 'NSE_SERVER_1_CNB',
							NSE_DUMMY: 'NSE_DUMMY',
							BSE_SERVER: 'BSE_SERVER_1_CNB',
							BSE_DUMMY: 'BSE_DUMMY',
						};

						const apiServerName =
							serverMapping[entry.servername] || 'NSE_SERVER_1_CNB';
						const apiDate = entry.date; // Already in DD_MM_YYYY format

						return (
							<DynamicChartModal
								metric={dynamicModal.chartType}
								serverName={apiServerName}
								tradeDate={apiDate}
								userNumber={entry.userno}
								onClose={closeDynamicModal}
							/>
						);
					})()}
			</AnimatePresence>

			{showMonthAnalytics &&
				(() => {
					const monthSummary = getMonthSummary();
					if (!monthSummary) return null;

					return (
						<div className='fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
							<div className='bg-white rounded-lg max-w-7xl w-full max-h-[95vh] overflow-y-auto shadow-2xl border border-gray-100'>
								<div className='sticky top-0 bg-white/95 backdrop-blur-sm p-6 border-b border-gray-100 flex items-center justify-between z-10'>
									<div>
										<h2 className='text-xl font-medium text-gray-900'>
											Expiry Cycle -{' '}
											{(() => {
												const { expiryDate } =
													getExpiryCycleDates(currentMonth);
												return expiryDate.toLocaleDateString('en-US', {
													month: 'long',
													day: 'numeric',
													year: 'numeric',
												});
											})()}{' '}
											Expiry
										</h2>
										<p className='text-sm text-gray-500 mt-1'>
											Performance Analysis
										</p>
									</div>
									<button
										onClick={() => setShowMonthAnalytics(false)}
										className='p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors'
									>
										<X className='w-5 h-5' />
									</button>
								</div>

								<div className='p-4 space-y-4'>
									<div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
										<div className='bg-gray-50 rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>Net P&L</div>
											<div
												className={`text-lg font-medium ${
													monthSummary.totalNetPnl >= 0
														? 'text-gray-900'
														: 'text-gray-600'
												}`}
											>
												₹{Math.abs(monthSummary.totalNetPnl).toLocaleString()}
												{monthSummary.totalNetPnl >= 0 ? '+' : '-'}
											</div>
											<div className='text-xs text-gray-500'>
												{monthSummary.totalEntries} trades
											</div>
										</div>

										<div className='bg-gray-50 rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Gross P&L
											</div>
											<div className='text-lg font-medium text-gray-900'>
												₹{Math.abs(monthSummary.totalGrossPnl).toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>Before costs</div>
										</div>

										<div className='bg-gray-50 rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Total Cost
											</div>
											<div className='text-lg font-medium text-gray-900'>
												₹{monthSummary.totalCost.toLocaleString()}
											</div>
											<div className='text-xs text-gray-500'>
												Trading expenses
											</div>
										</div>

										<div className='bg-gray-50 rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Margin Used
											</div>
											<div className='text-lg font-medium text-gray-900'>
												₹{(monthSummary.totalMargin / 10000000).toFixed(2)}Cr
											</div>
											<div className='text-xs text-gray-500'>
												Capital deployed
											</div>
										</div>
									</div>

									<div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
										<div className='bg-white rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Trading Days
											</div>
											<div className='text-lg font-medium text-gray-900'>
												{monthSummary.tradingDays}
											</div>
										</div>
										<div className='bg-white rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Profitable Days
											</div>
											<div className='text-lg font-medium text-green-600'>
												{monthSummary.profitableDays}
											</div>
										</div>
										<div className='bg-white rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Active Users
											</div>
											<div className='text-lg font-medium text-blue-600'>
												{monthSummary.uniqueUsers}
											</div>
										</div>
										<div className='bg-white rounded-lg p-3 border border-gray-100'>
											<div className='text-xs text-gray-600 mb-1'>
												Avg/Trade
											</div>
											<div
												className={`text-lg font-medium ${
													monthSummary.totalNetPnl >= 0
														? 'text-green-600'
														: 'text-red-600'
												}`}
											>
												₹
												{(
													monthSummary.totalNetPnl / monthSummary.totalEntries
												).toLocaleString(undefined, {
													maximumFractionDigits: 0,
												})}
											</div>
										</div>
									</div>

									<div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
										{monthSummary.users.length > 0 && (
											<div className='bg-white rounded-lg border border-gray-100 p-4'>
												<h3 className='text-sm font-medium text-gray-900 mb-4'>
													User Performance Leaderboard
												</h3>
												<div className='overflow-x-auto'>
													<table className='w-full text-xs'>
														<thead className='bg-gray-50 border-b border-gray-200'>
															<tr>
																<th className='text-left py-2 px-2 font-medium text-gray-700'>
																	Rank
																</th>
																<th className='text-left py-2 px-2 font-medium text-gray-700'>
																	User
																</th>
																<th className='text-center py-2 px-2 font-medium text-gray-700'>
																	Trades
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Net P&L
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Avg/Trade
																</th>
																<th className='text-center py-2 px-2 font-medium text-gray-700'>
																	Win %
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Share
																</th>
															</tr>
														</thead>
														<tbody className='divide-y divide-gray-100'>
															{monthSummary.users.map((user, index) => (
																<tr
																	key={user.userId}
																	className={`hover:bg-gray-50 transition-colors ${
																		index === 0
																			? 'bg-yellow-50'
																			: index % 2 === 0
																			? 'bg-gray-50/50'
																			: 'bg-transparent'
																	}`}
																>
																	<td className='py-2 px-2'>
																		<div className='flex items-center gap-1'>
																			{index === 0 && (
																				<span className='text-sm'>👑</span>
																			)}
																			{index === 1 && (
																				<span className='text-sm'>🥈</span>
																			)}
																			{index === 2 && (
																				<span className='text-sm'>🥉</span>
																			)}
																			<span className='font-medium text-gray-700 text-xs'>
																				#{index + 1}
																			</span>
																		</div>
																	</td>
																	<td className='py-2 px-2 font-medium text-gray-900 text-xs'>
																		{user.userId}
																	</td>
																	<td className='py-2 px-2 text-center'>
																		<div className='font-medium text-gray-900 text-xs'>
																			{user.entries}
																		</div>
																		<div className='text-[10px] text-gray-500'>
																			{user.tradingDays}d
																		</div>
																	</td>
																	<td
																		className={`py-2 px-2 text-right font-medium text-xs ${
																			user.netPnl >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}`}
																	>
																		₹{Math.abs(user.netPnl).toLocaleString()}
																		{user.netPnl >= 0 ? '+' : '-'}
																	</td>
																	<td
																		className={`py-2 px-2 text-right font-medium text-xs ${
																			user.avgPnlPerTrade >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}`}
																	>
																		₹
																		{Math.abs(
																			user.avgPnlPerTrade
																		).toLocaleString(undefined, {
																			maximumFractionDigits: 0,
																		})}
																	</td>
																	<td className='py-2 px-2 text-center'>
																		<div
																			className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
																				user.winRate >= 60
																					? 'bg-green-100 text-green-700'
																					: user.winRate >= 40
																					? 'bg-yellow-100 text-yellow-700'
																					: 'bg-red-100 text-red-700'
																			}`}
																		>
																			{user.winRate.toFixed(0)}%
																		</div>
																	</td>
																	<td className='py-2 px-2 text-right'>
																		<div className='flex flex-col items-end gap-1'>
																			<div className='w-16 bg-gray-200 rounded-full h-1.5'>
																				<div
																					className={`h-1.5 rounded-full ${
																						user.contributionPct >= 0
																							? 'bg-green-500'
																							: 'bg-red-500'
																					}`}
																					style={{
																						width: `${Math.min(
																							Math.abs(user.contributionPct),
																							100
																						)}%`,
																					}}
																				></div>
																			</div>
																			<span className='text-gray-900 font-medium text-[10px]'>
																				{Math.abs(user.contributionPct).toFixed(
																					1
																				)}
																				%
																			</span>
																		</div>
																	</td>
																</tr>
															))}
														</tbody>
													</table>
												</div>
											</div>
										)}

										{monthSummary.strategies.length > 0 && (
											<div className='bg-white rounded-lg border border-gray-100 p-4'>
												<h3 className='text-sm font-medium text-gray-900 mb-4 flex items-center gap-2'>
													<BarChart3 className='w-4 h-4 text-gray-600' />
													Strategy Performance Analysis
												</h3>
												<div className='overflow-x-auto'>
													<table className='w-full text-xs'>
														<thead className='bg-gray-50 border-b border-gray-200'>
															<tr>
																<th className='text-left py-2 px-2 font-medium text-gray-700'>
																	Strategy
																</th>
																<th className='text-center py-2 px-2 font-medium text-gray-700'>
																	Trades
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Net P&L
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Gross P&L
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Cost
																</th>
																<th className='text-right py-2 px-2 font-medium text-gray-700'>
																	Margin
																</th>
															</tr>
														</thead>
														<tbody className='divide-y divide-gray-100'>
															{monthSummary.strategies.map(
																(strategy, index) => (
																	<tr
																		key={strategy.strategy}
																		className={`hover:bg-gray-50 transition-colors ${
																			index === 0
																				? 'bg-green-50'
																				: index % 2 === 0
																				? 'bg-gray-50/50'
																				: 'bg-transparent'
																		}`}
																	>
																		<td className='py-2 px-2 font-medium text-gray-900 text-xs flex items-center gap-1'>
																			{index === 0 && (
																				<span className='text-green-600 text-sm'>
																					⭐
																				</span>
																			)}
																			<span
																				className='truncate'
																				title={strategy.strategy}
																			>
																				{strategy.strategy.length > 20
																					? strategy.strategy.substring(0, 20) +
																					  '...'
																					: strategy.strategy}
																			</span>
																		</td>
																		<td className='py-2 px-2 text-center font-medium text-gray-900 text-xs'>
																			{strategy.entries}
																		</td>
																		<td
																			className={`py-2 px-2 text-right font-medium text-xs ${
																				strategy.netPnl >= 0
																					? 'text-green-600'
																					: 'text-red-600'
																			}`}
																		>
																			₹
																			{Math.abs(
																				strategy.netPnl
																			).toLocaleString()}
																			{strategy.netPnl >= 0 ? '+' : '-'}
																		</td>
																		<td className='py-2 px-2 text-right text-gray-700 font-medium text-xs'>
																			₹
																			{Math.abs(
																				strategy.grossPnl
																			).toLocaleString()}
																		</td>
																		<td className='py-2 px-2 text-right text-gray-700 text-xs'>
																			₹{strategy.cost.toLocaleString()}
																		</td>
																		<td className='py-2 px-2 text-right text-blue-600 font-medium text-xs'>
																			₹{(strategy.margin / 10000000).toFixed(2)}
																			Cr
																		</td>
																	</tr>
																)
															)}
														</tbody>
													</table>
												</div>
											</div>
										)}
									</div>

									<div className='bg-gray-50 rounded-lg border border-gray-100 p-4'>
										<h3 className='text-sm font-medium text-gray-900 mb-4 flex items-center gap-2'>
											<TrendingUp className='w-4 h-4 text-gray-600' />
											Key Insights
										</h3>
										<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
											<div className='bg-white rounded-lg p-4 border border-gray-100'>
												<div className='text-xs text-gray-600 mb-2'>
													Best Performing User
												</div>
												{monthSummary.users[0] && (
													<>
														<div className='text-lg font-medium text-gray-900 mb-1'>
															{monthSummary.users[0].userId}
														</div>
														<div className='text-base font-medium text-green-600 mb-1'>
															₹
															{Math.abs(
																monthSummary.users[0].netPnl
															).toLocaleString()}
															+
														</div>
														<div className='text-xs text-gray-500'>
															{monthSummary.users[0].entries} trades •{' '}
															{monthSummary.users[0].winRate.toFixed(0)}% win
															rate
														</div>
													</>
												)}
											</div>

											<div className='bg-white rounded-lg p-4 border border-gray-100'>
												<div className='text-xs text-gray-600 mb-2'>
													Best Strategy
												</div>
												{monthSummary.strategies[0] && (
													<>
														<div
															className='text-lg font-medium text-gray-900 mb-1 truncate'
															title={monthSummary.strategies[0].strategy}
														>
															{monthSummary.strategies[0].strategy.length > 20
																? monthSummary.strategies[0].strategy
																: monthSummary.strategies[0].strategy}
														</div>
														<div className='text-base font-medium text-green-600 mb-1'>
															₹
															{Math.abs(
																monthSummary.strategies[0].netPnl
															).toLocaleString()}
															+
														</div>
														<div className='text-xs text-gray-500'>
															{monthSummary.strategies[0].entries} trades
														</div>
													</>
												)}
											</div>

											<div className='bg-white rounded-lg p-4 border border-gray-100'>
												<div className='text-xs text-gray-600 mb-2'>
													Efficiency Score
												</div>
												<div className='text-lg font-medium text-orange-600 mb-1'>
													{(
														(monthSummary.totalNetPnl /
															monthSummary.totalGrossPnl) *
														100
													).toFixed(1)}
													%
												</div>
												<div className='text-xs text-gray-500 mb-1'>
													Net/Gross P&L ratio
												</div>
												<div className='text-xs text-gray-600'>
													Cost: ₹{monthSummary.totalCost.toLocaleString()}
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					);
				})()}

			{showEquityAnalysis &&
				(() => {
					const { startDate: monthStart, endDate: monthEnd } =
						getExpiryCycleDates(currentMonth);

					const allUsers = Array.from(
						new Set(journalData.map((entry) => String(entry.userno)))
					);

					const userEquityData = (
						selectedUsers.length === 0 ? allUsers : selectedUsers
					).map((userId: string, userIndex: number) => {
						const userEntries = journalData.filter((entry) => {
							const [day, month, year] = entry.date.split('_').map(Number);
							const entryDate = new Date(year, month - 1, day);
							return (
								String(entry.userno) === userId &&
								entryDate >= monthStart &&
								entryDate <= monthEnd
							);
						});

						const equityData: Array<{
							date: string;
							equity: number;
							formattedDate: string;
						}> = [];
						let cumulativePnl = 0;

						const dailyPnlMap = new Map<string, number>();
						userEntries.forEach((entry) => {
							const [day, month, year] = entry.date.split('_').map(Number);
							const entryDate = new Date(year, month - 1, day);
							const dateKey = entryDate.toDateString();
							if (!dailyPnlMap.has(dateKey)) {
								dailyPnlMap.set(dateKey, 0);
							}
							dailyPnlMap.set(dateKey, dailyPnlMap.get(dateKey)! + entry.m2m);
						});

						for (
							let d = new Date(monthStart);
							d <= monthEnd;
							d.setDate(d.getDate() + 1)
						) {
							const dateKey = d.toDateString();
							const dayPnl = dailyPnlMap.get(dateKey) || 0;
							cumulativePnl += dayPnl;

							equityData.push({
								date: d.toISOString().split('T')[0],
								equity: cumulativePnl,
								formattedDate: d.toLocaleDateString(),
							});
						}

						const finalEquity = equityData[equityData.length - 1]?.equity || 0;
						const isProfitable = finalEquity >= 0;

						return {
							userId,
							equityData,
							color: [
								'#3b82f6',
								'#8b5cf6',
								'#f59e0b',
								'#10b981',
								'#ef4444',
								'#f97316',
							][userIndex % 6],
							gradientId: `gradient-${userId}`,
							isProfitable,
						};
					});

					return (
						<div className='fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-2'>
							<div className='bg-white rounded-lg max-w-7xl w-full max-h-[98vh] overflow-y-auto shadow-2xl border border-gray-100'>
								<div className='sticky top-0 bg-white/95 backdrop-blur-sm p-4 border-b border-gray-100 flex items-center justify-between z-10'>
									<div>
										<h2 className='text-lg font-medium text-gray-900'>
											Equity Analysis - Expiry Cycle
										</h2>
										<p className='text-xs text-gray-500 mt-0.5'>
											{(() => {
												const { expiryDate } =
													getExpiryCycleDates(currentMonth);
												return expiryDate.toLocaleDateString('en-US', {
													month: 'long',
													day: 'numeric',
													year: 'numeric',
												});
											})()}{' '}
											Expiry
										</p>
									</div>
									<button
										onClick={() => setShowEquityAnalysis(false)}
										className='p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors'
									>
										<X className='w-4 h-4' />
									</button>
								</div>

								<div className='p-3'>
									<EquityCurves
										data={userEquityData}
										selectedUsers={selectedUsers}
										allUsers={allUsers}
										onUserToggle={(userId) => {
											if (selectedUsers.includes(userId)) {
												setSelectedUsers(
													selectedUsers.filter((id) => id !== userId)
												);
											} else {
												setSelectedUsers([...selectedUsers, userId]);
											}
										}}
										onToggleAll={() => {
											setSelectedUsers([]);
										}}
										monthName={currentMonth.toLocaleDateString('en-US', {
											month: 'long',
											year: 'numeric',
										})}
									/>
								</div>
							</div>
						</div>
					);
				})()}

			{/* Edit Modal */}
			<AnimatePresence>
				{editModalOpen && editModalEntry && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={closeEditModal}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.9, opacity: 0 }}
							className='bg-white rounded-lg shadow-xl max-w-md w-full'
							onClick={(e) => e.stopPropagation()}
						>
							<div className='flex items-center justify-between p-6 border-b border-gray-200'>
								<h2 className='text-lg font-semibold text-gray-900'>
									Edit Entry
								</h2>
								<button
									onClick={closeEditModal}
									className='p-1 hover:bg-gray-100 rounded-lg transition-colors'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>

							<div className='p-6 space-y-4'>
								{/* Display readonly fields */}
								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										Date
									</label>
									<div className='mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-sm text-gray-900'>
										{editModalEntry.date}
									</div>
								</div>

								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										Server *
									</label>
									<select
										value={editFormData.servername}
										onChange={(e) =>
											setEditFormData({
												...editFormData,
												servername: e.target.value,
											})
										}
										className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									>
										<option value=''>Select Server</option>
										{settingsData.serverNumbers.map(
											(server: { value: string; margin: number }) => (
												<option
													key={server.value}
													value={server.value}
												>
													{server.value}
												</option>
											)
										)}
									</select>
								</div>

								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										User Number *
									</label>
									<select
										value={editFormData.userno}
										onChange={(e) =>
											setEditFormData({
												...editFormData,
												userno: e.target.value,
											})
										}
										className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									>
										<option value=''>Select User Number</option>
										{settingsData.userIds.map((userId) => (
											<option
												key={userId}
												value={userId}
											>
												User {userId}
											</option>
										))}
									</select>
								</div>

								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										Instrument
									</label>
									<div className='mt-1 p-2 bg-gray-50 rounded border border-gray-200 text-sm text-gray-900'>
										{editModalEntry.instrument}
									</div>
								</div>

								{/* Editable fields - Dropdowns */}
								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										Strategy Name *
									</label>
									<select
										value={editFormData.strategy_name}
										onChange={(e) =>
											setEditFormData({
												...editFormData,
												strategy_name: e.target.value,
											})
										}
										className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									>
										<option value=''>Select Strategy Name</option>
										{settingsData.strategies.map((strategy) => (
											<option
												key={strategy}
												value={strategy}
											>
												{strategy}
											</option>
										))}
									</select>
								</div>

								<div>
									<label className='text-xs font-semibold text-gray-600 uppercase'>
										Strategy Type *
									</label>
									<select
										value={editFormData.strategy_type}
										onChange={(e) =>
											setEditFormData({
												...editFormData,
												strategy_type: e.target.value,
											})
										}
										className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									>
										<option value=''>Select Strategy Type</option>
										{settingsData.strategyTypes.map((type) => (
											<option
												key={type}
												value={type}
											>
												{type}
											</option>
										))}
									</select>
								</div>
							</div>

							<div className='flex items-center gap-3 p-6 border-t border-gray-200'>
								<button
									onClick={closeEditModal}
									className='flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Cancel
								</button>
								<button
									onClick={() => setShowConfirmation(true)}
									disabled={
										isEditSubmitting ||
										!editFormData.strategy_name ||
										!editFormData.strategy_type ||
										!editFormData.userno ||
										!editFormData.servername
									}
									className='flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
								>
									{isEditSubmitting ? 'Saving...' : 'Review & Save'}
								</button>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Confirmation Modal */}
			<AnimatePresence>
				{showConfirmation && editModalEntry && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={() => setShowConfirmation(false)}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.9, opacity: 0 }}
							className='bg-white rounded-lg shadow-xl max-w-md w-full'
							onClick={(e) => e.stopPropagation()}
						>
							<div className='flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100'>
								<h2 className='text-lg font-semibold text-gray-900'>
									Confirm Changes
								</h2>
								<button
									onClick={() => setShowConfirmation(false)}
									className='p-1 hover:bg-blue-200 rounded-lg transition-colors'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>

							<div className='p-6 space-y-4'>
								<div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
									<p className='text-sm font-medium text-blue-900 mb-4'>
										Please review the changes before confirming:
									</p>

									<div className='space-y-3'>
										{/* Readonly fields */}
										<div>
											<p className='text-xs font-semibold text-gray-600 uppercase'>
												Entry ID
											</p>
											<p className='text-sm text-gray-900 mt-1'>
												#{editModalEntry.id}
											</p>
										</div>

										<div>
											<p className='text-xs font-semibold text-gray-600 uppercase'>
												Date
											</p>
											<p className='text-sm text-gray-900 mt-1'>
												{editModalEntry.date}
											</p>
										</div>

										<div className='border-t border-blue-200 pt-3'>
											<p className='text-xs font-semibold text-gray-600 uppercase mb-3'>
												Changes Being Made
											</p>

											{/* Server Change */}
											<div className='mb-3 pb-3 border-b border-blue-100'>
												<p className='text-xs text-gray-600 mb-1'>Server</p>
												<div className='flex items-center gap-2'>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>Current:</p>
														<p className='text-sm text-gray-900 font-medium truncate'>
															{editModalEntry.servername}
														</p>
													</div>
													<div className='text-lg text-gray-400'>→</div>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>New:</p>
														<p className='text-sm text-blue-600 font-medium truncate'>
															{editFormData.servername}
														</p>
													</div>
												</div>
											</div>

											{/* User Number Change */}
											<div className='mb-3 pb-3 border-b border-blue-100'>
												<p className='text-xs text-gray-600 mb-1'>
													User Number
												</p>
												<div className='flex items-center gap-2'>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>Current:</p>
														<p className='text-sm text-gray-900 font-medium truncate'>
															User {editModalEntry.userno}
														</p>
													</div>
													<div className='text-lg text-gray-400'>→</div>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>New:</p>
														<p className='text-sm text-blue-600 font-medium truncate'>
															User {editFormData.userno}
														</p>
													</div>
												</div>
											</div>

											{/* Strategy Name Change */}
											<div className='mb-3 pb-3 border-b border-blue-100'>
												<p className='text-xs text-gray-600 mb-1'>
													Strategy Name
												</p>
												<div className='flex items-center gap-2'>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>Current:</p>
														<p className='text-sm text-gray-900 font-medium truncate'>
															{editModalEntry.strategy_name === 'NA'
																? 'No Strategy'
																: editModalEntry.strategy_name}
														</p>
													</div>
													<div className='text-lg text-gray-400'>→</div>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>New:</p>
														<p className='text-sm text-blue-600 font-medium truncate'>
															{editFormData.strategy_name}
														</p>
													</div>
												</div>
											</div>

											{/* Strategy Type Change */}
											<div>
												<p className='text-xs text-gray-600 mb-1'>
													Strategy Type
												</p>
												<div className='flex items-center gap-2'>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>Current:</p>
														<p className='text-sm text-gray-900 font-medium truncate'>
															{editModalEntry.strategy_type}
														</p>
													</div>
													<div className='text-lg text-gray-400'>→</div>
													<div className='flex-1'>
														<p className='text-xs text-gray-500'>New:</p>
														<p className='text-sm text-blue-600 font-medium truncate'>
															{editFormData.strategy_type}
														</p>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>

							<div className='flex items-center gap-3 p-6 border-t border-gray-200 bg-gray-50'>
								<button
									onClick={() => setShowConfirmation(false)}
									className='flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors'
								>
									Go Back
								</button>
								<button
									onClick={handleSaveEditEntry}
									disabled={isEditSubmitting}
									className='flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2'
								>
									{isEditSubmitting ? (
										<>
											<RefreshCw className='w-4 h-4 animate-spin' />
											Updating...
										</>
									) : (
										'Confirm & Update'
									)}
								</button>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export default TradingNewImplementation;
