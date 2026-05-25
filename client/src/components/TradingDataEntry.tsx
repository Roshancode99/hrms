import { useState, useEffect } from 'react';
import {
	Save,
	User,
	Calendar,
	Clock,
	BarChart,
	Loader2,
	Plus,
	Edit,
	Trash2,
	Activity,
	ArrowUpDown,
	X,
	DollarSign,
	ChevronLeft,
	ChevronRight,
	PieChart,
	BarChart3,
	TrendingUp,
	Users,
	Server,
	Target,
	Upload,
	FileText,
	Image as ImageIcon,
} from 'lucide-react';
import api, { BACKEND_URL } from '../services/api';
import { useToast } from '../hooks/useToast';
import EquityCurves from './EquityCurves';
import EquityWaterfallChart from './EquityWaterfallChart';

interface DataEntryForm {
	broker: string;
	market: string;
	serverNo: string;
	userId: string;
	strategy: string;
	strategyType: string;
	marginAllocated: string;
	instrument: string;
	tag: string;
	date: string;
	high: string;
	low: string;
	dte: string;
	turnover: string;
	grossPnl: string;
	cost: string;
	netPnl: string;
	backtestPnl: string;
	comments: string;
}

interface SettingsData {
	brokers: Array<{
		id: string;
		value: string;
		margin: number;
		interest?: number;
		costPerCr?: number;
		rackCharge?: number;
		lineCharge?: number;
		serverCost?: number;
		cardCost?: number;
		otherCost?: number;
		comment?: string;
	}>;
	serverNumbers: Array<{ value: string; margin: number }>;
	userIds: string[];
	strategies: string[];
	strategyTypes: string[];
	instruments: string[];
	tags: Array<{ value: string; color: string }>;
}

interface TradingEntry {
	id: string;
	broker: string;
	market: string;
	serverNo: string;
	userId: string;
	strategy: string;
	strategyType: string;
	marginAllocated: number;
	instrument: string;
	tag?: string;
	date: string;
	high?: number;
	low?: number;
	dte?: number;
	turnover?: number;
	grossPnl: number;
	cost: number;
	netPnl: number;
	backtestPnl?: number;
	comments?: string;
	screenshot?: string;
	csvFile?: string;
	createdAt: string;
}

interface EquityDataPoint {
	date: Date;
	equity: number;
}

interface Pagination {
	page: number;
	limit: number;
	total: number;
	pages: number;
}

const TradingDataEntry = () => {
	const { toast } = useToast();
	const [dataEntryForm, setDataEntryForm] = useState<DataEntryForm>({
		broker: '',
		market: '',
		serverNo: '',
		userId: '',
		strategy: '',
		strategyType: '',
		marginAllocated: '10000000', // Default 10 million
		instrument: 'Nifty', // Default to Nifty
		tag: '',
		date: new Date().toISOString().split('T')[0],
		high: '0',
		low: '0',
		dte: '',
		turnover: '',
		grossPnl: '',
		cost: '',
		netPnl: '',
		backtestPnl: '',
		comments: '',
	});

	const [settingsData, setSettingsData] = useState<SettingsData>({
		brokers: [],
		serverNumbers: [],
		userIds: [],
		strategies: [],
		strategyTypes: [],
		instruments: [],
		tags: [],
	});

	// Form state
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [selectedServerMargin, setSelectedServerMargin] = useState<
		number | null
	>(null);
	const [showCreateModal, setShowCreateModal] = useState(false);
	const [showEditModal, setShowEditModal] = useState(false);
	const [editingEntry, setEditingEntry] = useState<TradingEntry | null>(null);
	const [viewingEntry, setViewingEntry] = useState<TradingEntry | null>(null);
	const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
	const [csvFileState, setCsvFileState] = useState<File | null>(null);
	const [showMonthAnalytics, setShowMonthAnalytics] = useState(false);

	// Calendar state
	const [selectedDate, setSelectedDate] = useState<Date | null>(new Date()); // Default to today
	const [currentMonth, setCurrentMonth] = useState(new Date());

	// Entries management
	const [entries, setEntries] = useState<TradingEntry[]>([]);
	const [loading, setLoading] = useState(false);
	const [searchQuery] = useState('');
	const [pagination, setPagination] = useState<Pagination>({
		page: 1,
		limit: 50,
		total: 0,
		pages: 0,
	});
	const [sortBy, setSortBy] = useState<keyof TradingEntry>('date');
	const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

	// Equity plot states
	const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
	const [showEquityAnalysis, setShowEquityAnalysis] = useState(false);
	const [chartView, setChartView] = useState<'line' | 'waterfall'>('line');

	// Trading type toggle (Dummy/Live) - currently for UI only
	const [tradingType, setTradingType] = useState<'dummy' | 'live'>('live');

	// Calculate Net PNL automatically
	useEffect(() => {
		const gross = parseFloat(dataEntryForm.grossPnl) || 0;
		const cost = parseFloat(dataEntryForm.cost) || 0;
		const net = gross - cost;

		setDataEntryForm((prev) => ({
			...prev,
			netPnl: isNaN(net) ? '' : net.toFixed(2),
		}));
	}, [dataEntryForm.grossPnl, dataEntryForm.cost]);

	// Update selected server margin when server number changes
	useEffect(() => {
		if (dataEntryForm.serverNo && settingsData.serverNumbers.length > 0) {
			const selectedServer = settingsData.serverNumbers.find(
				(server) => server.value === dataEntryForm.serverNo
			);
			setSelectedServerMargin(selectedServer ? selectedServer.margin : null);
		} else {
			setSelectedServerMargin(null);
		}
	}, [dataEntryForm.serverNo, settingsData.serverNumbers]);

	const fetchSettings = async () => {
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			const response = await api.get('/trading/settings', {
				headers: { Authorization: `Bearer ${token}` },
			});

			setSettingsData(response.data);
		} catch (error) {
			console.error('Failed to fetch settings:', error);
			toast({
				title: 'Failed to fetch settings',
				variant: 'destructive',
			});
		}
	};

	// Helper function to get the last Tuesday of a given month/year
	const getLastTuesday = (year: number, month: number): Date => {
		// Start from the last day of the month
		const lastDay = new Date(year, month + 1, 0);
		const day = lastDay.getDay();

		// Tuesday is 2 in JavaScript (0=Sunday, 1=Monday, 2=Tuesday...)
		const daysToSubtract = day >= 2 ? day - 2 : 7 - (2 - day);

		const lastTuesday = new Date(year, month + 1, 0);
		lastTuesday.setDate(lastDay.getDate() - daysToSubtract);

		return lastTuesday;
	};

	// Helper function to get the expiry cycle dates (from one expiry to next)
	const getExpiryCycleDates = (referenceDate: Date) => {
		const year = referenceDate.getFullYear();
		const month = referenceDate.getMonth();

		// Get last Tuesday of current month
		const currentExpiry = getLastTuesday(year, month);

		// Get last Tuesday of previous month
		const prevMonth = month === 0 ? 11 : month - 1;
		const prevYear = month === 0 ? year - 1 : year;
		const previousExpiry = getLastTuesday(prevYear, prevMonth);

		// Cycle is from previous expiry + 1 day to current expiry
		const startDate = new Date(previousExpiry);
		startDate.setDate(startDate.getDate() + 1);
		startDate.setHours(0, 0, 0, 0);

		const endDate = new Date(currentExpiry);
		endDate.setHours(23, 59, 59, 999);

		return { startDate, endDate, expiryDate: currentExpiry };
	};

	const fetchEntries = async () => {
		setLoading(true);
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			// Calculate start and end dates based on monthly expiry cycle
			const { startDate, endDate } = getExpiryCycleDates(currentMonth);

			const params = new URLSearchParams({
				page: '1',
				limit: '10000', // Large number to get all entries for the expiry cycle
				sortBy,
				sortOrder,
				startDate: startDate.toISOString().split('T')[0],
				endDate: endDate.toISOString().split('T')[0],
			});

			if (searchQuery) {
				params.append('search', searchQuery);
			}

			const response = await api.get(`/trading/data-entries?${params}`, {
				headers: { Authorization: `Bearer ${token}` },
			});

			setEntries(response.data.entries);
			setPagination(response.data.pagination);
		} catch (error) {
			console.error('Failed to fetch trading entries:', error);
			toast({
				title: 'Failed to fetch trading entries',
				variant: 'destructive',
			});
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchSettings();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		fetchEntries();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentMonth, sortBy, sortOrder]);

	const validateForm = () => {
		const errors: Record<string, string> = {};

		if (!dataEntryForm.broker) errors.broker = 'Broker is required';
		if (!dataEntryForm.market) errors.market = 'Market is required';
		if (!dataEntryForm.serverNo) errors.serverNo = 'Server No is required';
		if (!dataEntryForm.userId) errors.userId = 'User ID is required';
		if (!dataEntryForm.strategy) errors.strategy = 'Strategy is required';
		if (!dataEntryForm.strategyType)
			errors.strategyType = 'Strategy Type is required';
		if (!dataEntryForm.marginAllocated) {
			errors.marginAllocated = 'Margin Allocated is required';
		} else if (!/^\d*\.?\d+$/.test(dataEntryForm.marginAllocated)) {
			errors.marginAllocated = 'Margin must be a positive number';
		}
		if (!dataEntryForm.instrument)
			errors.instrument = 'Instrument/Script is required';
		if (!dataEntryForm.date) errors.date = 'Date is required';

		if (dataEntryForm.dte && !/^\d+$/.test(dataEntryForm.dte)) {
			errors.dte = 'DTE must be a valid number';
		} else if (
			dataEntryForm.dte &&
			(parseInt(dataEntryForm.dte) < 0 || parseInt(dataEntryForm.dte) > 50)
		) {
			errors.dte = 'DTE must be between 0 and 50';
		}
		if (dataEntryForm.turnover && !/^\d*\.?\d+$/.test(dataEntryForm.turnover)) {
			errors.turnover = 'Turnover must be a positive number';
		}
		if (
			dataEntryForm.backtestPnl &&
			!/^-?\d*\.?\d+$/.test(dataEntryForm.backtestPnl)
		) {
			errors.backtestPnl = 'Backtest PNL must be a valid number';
		}
		if (!dataEntryForm.grossPnl) {
			errors.grossPnl = 'Gross PNL is required';
		} else if (!/^-?\d*\.?\d+$/.test(dataEntryForm.grossPnl)) {
			errors.grossPnl = 'Gross PNL must be a valid number';
		}
		if (!dataEntryForm.cost) {
			errors.cost = 'Cost is required';
		} else if (!/^\d*\.?\d+$/.test(dataEntryForm.cost)) {
			errors.cost = 'Cost must be a positive number';
		}

		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	const handleFormSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!validateForm()) return;

		setIsSubmitting(true);
		try {
			const token = localStorage.getItem('token');

			// Create FormData for file uploads
			const formData = new FormData();
			formData.append('broker', dataEntryForm.broker);
			formData.append('market', dataEntryForm.market);
			formData.append('serverNo', dataEntryForm.serverNo);
			formData.append('userId', dataEntryForm.userId);
			formData.append('strategy', dataEntryForm.strategy);
			formData.append('strategyType', dataEntryForm.strategyType);
			formData.append('marginAllocated', dataEntryForm.marginAllocated);
			formData.append('instrument', dataEntryForm.instrument);
			if (dataEntryForm.tag) formData.append('tag', dataEntryForm.tag);
			formData.append('date', dataEntryForm.date);
			formData.append('high', dataEntryForm.high);
			formData.append('low', dataEntryForm.low);
			if (dataEntryForm.dte) formData.append('dte', dataEntryForm.dte);
			if (dataEntryForm.turnover)
				formData.append('turnover', dataEntryForm.turnover);
			formData.append('grossPnl', dataEntryForm.grossPnl);
			formData.append('cost', dataEntryForm.cost);
			formData.append('netPnl', dataEntryForm.netPnl);
			if (dataEntryForm.backtestPnl)
				formData.append('backtestPnl', dataEntryForm.backtestPnl);
			if (dataEntryForm.comments)
				formData.append('comments', dataEntryForm.comments);

			if (screenshotFile) formData.append('screenshot', screenshotFile);
			if (csvFileState) formData.append('csvFile', csvFileState);

			if (editingEntry) {
				await api.put(`/trading/data-entries/${editingEntry.id}`, formData, {
					headers: {
						Authorization: `Bearer ${token}`,
						'Content-Type': 'multipart/form-data',
					},
				});
			} else {
				// Create new entry
				await api.post('/trading/data-entries', formData, {
					headers: {
						Authorization: `Bearer ${token}`,
						'Content-Type': 'multipart/form-data',
					},
				});
			}

			// Reset form
			setDataEntryForm({
				broker: '',
				market: '',
				serverNo: '',
				userId: '',
				strategy: '',
				strategyType: '',
				marginAllocated: '10000000', // Default 1
				instrument: 'Nifty', // Default to Nifty
				tag: '',
				date: new Date().toISOString().split('T')[0],
				high: '0',
				low: '0',
				dte: '',
				turnover: '',
				grossPnl: '',
				cost: '',
				netPnl: '',
				backtestPnl: '',
				comments: '',
			});
			setFormErrors({});
			setShowCreateModal(false);
			setShowEditModal(false);
			setEditingEntry(null);
			setScreenshotFile(null);
			setCsvFileState(null);

			// Refresh entries list
			await fetchEntries();

			toast({
				title: editingEntry
					? 'Entry updated successfully!'
					: 'Data entry submitted successfully!',
				variant: 'success',
			});
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to submit data entry',
				variant: 'destructive',
			});
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleEditEntry = (entry: TradingEntry) => {
		setEditingEntry(entry);
		setDataEntryForm({
			broker: entry.broker || '',
			market: entry.market || '',
			serverNo: entry.serverNo,
			userId: entry.userId,
			strategy: entry.strategy,
			strategyType: entry.strategyType,
			marginAllocated: entry.marginAllocated.toString(),
			instrument: entry.instrument,
			tag: entry.tag || '',
			date: new Date(entry.date).toISOString().split('T')[0],
			high: entry.high?.toString() || '0',
			low: entry.low?.toString() || '0',
			dte: entry.dte?.toString() || '',
			turnover: entry.turnover?.toString() || '',
			grossPnl: entry.grossPnl.toString(),
			cost: entry.cost.toString(),
			netPnl: entry.netPnl.toString(),
			backtestPnl: entry.backtestPnl?.toString() || '',
			comments: entry.comments || '',
		});
		setShowEditModal(true);
	};

	const handleDeleteEntry = async (entryId: string) => {
		if (!confirm('Are you sure you want to delete this entry?')) return;

		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			await api.delete(`/trading/data-entries/${entryId}`, {
				headers: { Authorization: `Bearer ${token}` },
			});

			await fetchEntries();
			toast({
				title: 'Entry deleted successfully',
				variant: 'success',
			});
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to delete entry',
				variant: 'destructive',
			});
		}
	};

	const handleSort = (column: keyof TradingEntry) => {
		if (sortBy === column) {
			setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
		} else {
			setSortBy(column);
			setSortOrder('desc');
		}
	};

	// Calendar functions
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

	const getDaysInMonth = (date: Date) => {
		// Get expiry cycle dates instead of calendar month
		const { startDate, endDate } = getExpiryCycleDates(date);

		const days = [];

		// Get the starting day of week for the cycle start date
		const startingDayOfWeek = startDate.getDay();

		// Add empty cells for alignment (so calendar week structure is maintained)
		for (let i = 0; i < startingDayOfWeek; i++) {
			days.push(null);
		}

		// Add all days from startDate to endDate (inclusive) - ONLY expiry cycle dates
		const currentDate = new Date(startDate);
		while (currentDate <= endDate) {
			days.push(new Date(currentDate));
			currentDate.setDate(currentDate.getDate() + 1);
		}

		return days;
	};

	const getEntriesForDate = (date: Date) => {
		const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD format
		const dayEntries = entries.filter((entry) => {
			// Try multiple date format comparisons
			const entryDate = new Date(entry.date);
			const isSameDate = entryDate.toDateString() === date.toDateString();
			const isSameDateStr = entry.date === dateStr;
			return isSameDate || isSameDateStr;
		});
		return dayEntries;
	};

	const getDaySummary = (date: Date) => {
		const dayEntries = getEntriesForDate(date);
		if (dayEntries.length === 0) return null;

		const totalPnl = dayEntries.reduce((sum, entry) => sum + entry.netPnl, 0);
		const totalGrossPnl = dayEntries.reduce(
			(sum, entry) => sum + entry.grossPnl,
			0
		);
		const totalCost = dayEntries.reduce((sum, entry) => sum + entry.cost, 0);

		// Margin calculation: Sum unique margin per server/user combination (not aggregating duplicate margin)
		const marginMap = new Map<string, number>();
		dayEntries.forEach((entry) => {
			const key = `${entry.serverNo}-${entry.userId}`;
			if (!marginMap.has(key)) {
				marginMap.set(key, entry.marginAllocated);
			}
		});
		const totalMargin = Array.from(marginMap.values()).reduce(
			(sum, margin) => sum + margin,
			0
		);

		const uniqueUsers = new Set(dayEntries.map((entry) => entry.userId)).size;

		return {
			entryCount: dayEntries.length,
			totalPnl,
			totalGrossPnl,
			totalCost,
			totalMargin,
			uniqueUsers,
			entries: dayEntries,
		};
	};

	const getMonthSummary = () => {
		const { startDate: monthStart, endDate: monthEnd } =
			getExpiryCycleDates(currentMonth);

		const monthEntries = entries.filter((entry) => {
			const entryDate = new Date(entry.date);
			return entryDate >= monthStart && entryDate <= monthEnd;
		});

		if (monthEntries.length === 0) return null;

		const totalNetPnl = monthEntries.reduce(
			(sum, entry) => sum + entry.netPnl,
			0
		);
		const totalGrossPnl = monthEntries.reduce(
			(sum, entry) => sum + entry.grossPnl,
			0
		);
		const totalCost = monthEntries.reduce((sum, entry) => sum + entry.cost, 0);

		// Margin calculation: Calculate peak margin (maximum margin used on any single day)
		// Group entries by date, then for each date calculate unique margin per server/user
		const dailyMargins: number[] = [];
		const dateGroups = new Map<string, typeof monthEntries>();

		monthEntries.forEach((entry) => {
			const dateKey = new Date(entry.date).toDateString();
			if (!dateGroups.has(dateKey)) {
				dateGroups.set(dateKey, []);
			}
			dateGroups.get(dateKey)!.push(entry);
		});

		dateGroups.forEach((dayEntries) => {
			// Sum unique margin per server/user combination for this day
			const marginMap = new Map<string, number>();
			dayEntries.forEach((entry) => {
				const key = `${entry.serverNo}-${entry.userId}`;
				if (!marginMap.has(key)) {
					marginMap.set(key, entry.marginAllocated);
				}
			});
			const dayMargin = Array.from(marginMap.values()).reduce(
				(sum, margin) => sum + margin,
				0
			);
			dailyMargins.push(dayMargin);
		});

		// Total margin = peak margin (maximum margin used on any single day)
		const totalMargin = dailyMargins.length > 0 ? Math.max(...dailyMargins) : 0;
		const uniqueUsers = new Set(monthEntries.map((entry) => entry.userId)).size;
		const uniqueDates = new Set(
			monthEntries?.map((entry) => new Date(entry.date).toDateString())
		).size;
		const profitableDays = Array.from(
			new Set(monthEntries.map((entry) => new Date(entry.date).toDateString()))
		).filter((dateStr) => {
			const dayTotal = monthEntries
				.filter((entry) => new Date(entry.date).toDateString() === dateStr)
				.reduce((sum, entry) => sum + entry.netPnl, 0);
			return dayTotal > 0;
		}).length;

		// Strategy-wise breakdown
		const strategyPerformance = monthEntries.reduce((acc, entry) => {
			const strategy = entry.strategy;
			if (!acc[strategy]) {
				acc[strategy] = {
					strategy,
					entries: 0,
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					marginMap: new Map<string, number>(),
				};
			}
			acc[strategy].entries += 1;
			acc[strategy].netPnl += entry.netPnl;
			acc[strategy].grossPnl += entry.grossPnl;
			acc[strategy].cost += entry.cost;
			// Track unique margin per server/user combination
			const key = `${entry.serverNo}-${entry.userId}`;
			if (!acc[strategy].marginMap.has(key)) {
				acc[strategy].marginMap.set(key, entry.marginAllocated);
			}
			return acc;
		}, {} as Record<string, { strategy: string; entries: number; netPnl: number; grossPnl: number; cost: number; marginMap: Map<string, number> }>);

		const strategies = Object.values(strategyPerformance)
			.map((strategy) => ({
				strategy: strategy.strategy,
				entries: strategy.entries,
				netPnl: strategy.netPnl,
				grossPnl: strategy.grossPnl,
				cost: strategy.cost,
				margin: Array.from(strategy.marginMap.values()).reduce(
					(sum, margin) => sum + margin,
					0
				),
			}))
			.sort((a, b) => b.netPnl - a.netPnl);

		// User-wise breakdown
		const userPerformance = monthEntries.reduce((acc, entry) => {
			const userId = entry.userId;
			if (!acc[userId]) {
				acc[userId] = {
					userId,
					entries: 0,
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					marginMap: new Map<string, number>(),
					profitableTrades: 0,
					tradingDays: new Set<string>(),
				};
			}
			acc[userId].entries += 1;
			acc[userId].netPnl += entry.netPnl;
			acc[userId].grossPnl += entry.grossPnl;
			acc[userId].cost += entry.cost;
			// Track unique margin per server for this user
			const key = entry.serverNo;
			if (!acc[userId].marginMap.has(key)) {
				acc[userId].marginMap.set(key, entry.marginAllocated);
			}
			if (entry.netPnl > 0) acc[userId].profitableTrades += 1;
			acc[userId].tradingDays.add(new Date(entry.date).toDateString());
			return acc;
		}, {} as Record<string, { userId: string; entries: number; netPnl: number; grossPnl: number; cost: number; marginMap: Map<string, number>; profitableTrades: number; tradingDays: Set<string> }>);

		const users = Object.values(userPerformance)
			.map((user) => ({
				userId: user.userId,
				entries: user.entries,
				netPnl: user.netPnl,
				grossPnl: user.grossPnl,
				cost: user.cost,
				margin: Array.from(user.marginMap.values()).reduce(
					(sum, margin) => sum + margin,
					0
				),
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
			winRate: uniqueDates > 0 ? (profitableDays / uniqueDates) * 100 : 0,
			strategies,
			users,
		};
	};

	// Analysis functions for selected date
	interface UserAnalysis {
		userId: string;
		entries: number;
		totalPnl: number;
		totalGrossPnl: number;
		strategies: string[];
		servers: string[];
	}

	interface StrategyAnalysis {
		strategy: string;
		entries: number;
		totalPnl: number;
		totalGrossPnl: number;
		users: string[];
		servers: string[];
	}

	interface ServerAnalysis {
		server: string;
		entries: number;
		totalPnl: number;
		totalGrossPnl: number;
		users: string[];
		strategies: string[];
	}

	interface TagAnalysis {
		tag: string;
		entries: number;
		totalPnl: number;
		totalGrossPnl: number;
		users: string[];
		strategies: string[];
		servers: string[];
	}

	const getAnalysisData = (entries: TradingEntry[]) => {
		// User analysis
		const userAnalysis = entries.reduce((acc, entry) => {
			const userId = entry.userId;
			if (!acc[userId]) {
				acc[userId] = {
					userId,
					entries: 0,
					totalPnl: 0,
					totalGrossPnl: 0,
					strategies: new Set<string>(),
					servers: new Set<string>(),
				};
			}
			acc[userId].entries += 1;
			acc[userId].totalPnl += entry.netPnl;
			acc[userId].totalGrossPnl += entry.grossPnl;
			acc[userId].strategies.add(entry.strategy);
			acc[userId].servers.add(entry.serverNo);
			return acc;
		}, {} as Record<string, { userId: string; entries: number; totalPnl: number; totalGrossPnl: number; strategies: Set<string>; servers: Set<string> }>);

		// Strategy analysis
		const strategyAnalysis = entries.reduce((acc, entry) => {
			const strategy = entry.strategy;
			if (!acc[strategy]) {
				acc[strategy] = {
					strategy,
					entries: 0,
					totalPnl: 0,
					totalGrossPnl: 0,
					users: new Set<string>(),
					servers: new Set<string>(),
				};
			}
			acc[strategy].entries += 1;
			acc[strategy].totalPnl += entry.netPnl;
			acc[strategy].totalGrossPnl += entry.grossPnl;
			acc[strategy].users.add(entry.userId);
			acc[strategy].servers.add(entry.serverNo);
			return acc;
		}, {} as Record<string, { strategy: string; entries: number; totalPnl: number; totalGrossPnl: number; users: Set<string>; servers: Set<string> }>);

		// Server analysis
		const serverAnalysis = entries.reduce((acc, entry) => {
			const server = entry.serverNo;
			if (!acc[server]) {
				acc[server] = {
					server,
					entries: 0,
					totalPnl: 0,
					totalGrossPnl: 0,
					users: new Set<string>(),
					strategies: new Set<string>(),
				};
			}
			acc[server].entries += 1;
			acc[server].totalPnl += entry.netPnl;
			acc[server].totalGrossPnl += entry.grossPnl;
			acc[server].users.add(entry.userId);
			acc[server].strategies.add(entry.strategy);
			return acc;
		}, {} as Record<string, { server: string; entries: number; totalPnl: number; totalGrossPnl: number; users: Set<string>; strategies: Set<string> }>);

		// Tag analysis
		const tagAnalysis = entries.reduce((acc, entry) => {
			if (!entry.tag) return acc; // Skip entries without tags
			const tag = entry.tag;
			if (!acc[tag]) {
				acc[tag] = {
					tag,
					entries: 0,
					totalPnl: 0,
					totalGrossPnl: 0,
					users: new Set<string>(),
					strategies: new Set<string>(),
					servers: new Set<string>(),
				};
			}
			acc[tag].entries += 1;
			acc[tag].totalPnl += entry.netPnl;
			acc[tag].totalGrossPnl += entry.grossPnl;
			acc[tag].users.add(entry.userId);
			acc[tag].strategies.add(entry.strategy);
			acc[tag].servers.add(entry.serverNo);
			return acc;
		}, {} as Record<string, { tag: string; entries: number; totalPnl: number; totalGrossPnl: number; users: Set<string>; strategies: Set<string>; servers: Set<string> }>);

		// Convert sets to arrays and sort by P&L
		const processUserAnalysis = (
			analysis: Record<
				string,
				{
					userId: string;
					entries: number;
					totalPnl: number;
					totalGrossPnl: number;
					strategies: Set<string>;
					servers: Set<string>;
				}
			>
		): UserAnalysis[] => {
			return Object.values(analysis)
				.map((item) => ({
					userId: item.userId,
					entries: item.entries,
					totalPnl: item.totalPnl,
					totalGrossPnl: item.totalGrossPnl,
					strategies: Array.from(item.strategies),
					servers: Array.from(item.servers),
				}))
				.sort((a, b) => b.totalPnl - a.totalPnl);
		};

		const processStrategyAnalysis = (
			analysis: Record<
				string,
				{
					strategy: string;
					entries: number;
					totalPnl: number;
					totalGrossPnl: number;
					users: Set<string>;
					servers: Set<string>;
				}
			>
		): StrategyAnalysis[] => {
			return Object.values(analysis)
				.map((item) => ({
					strategy: item.strategy,
					entries: item.entries,
					totalPnl: item.totalPnl,
					totalGrossPnl: item.totalGrossPnl,
					users: Array.from(item.users),
					servers: Array.from(item.servers),
				}))
				.sort((a, b) => b.totalPnl - a.totalPnl);
		};

		const processServerAnalysis = (
			analysis: Record<
				string,
				{
					server: string;
					entries: number;
					totalPnl: number;
					totalGrossPnl: number;
					users: Set<string>;
					strategies: Set<string>;
				}
			>
		): ServerAnalysis[] => {
			return Object.values(analysis)
				.map((item) => ({
					server: item.server,
					entries: item.entries,
					totalPnl: item.totalPnl,
					totalGrossPnl: item.totalGrossPnl,
					users: Array.from(item.users),
					strategies: Array.from(item.strategies),
				}))
				.sort((a, b) => b.totalPnl - a.totalPnl);
		};

		const processTagAnalysis = (
			analysis: Record<
				string,
				{
					tag: string;
					entries: number;
					totalPnl: number;
					totalGrossPnl: number;
					users: Set<string>;
					strategies: Set<string>;
					servers: Set<string>;
				}
			>
		): TagAnalysis[] => {
			return Object.values(analysis)
				.map((item) => ({
					tag: item.tag,
					entries: item.entries,
					totalPnl: item.totalPnl,
					totalGrossPnl: item.totalGrossPnl,
					users: Array.from(item.users),
					strategies: Array.from(item.strategies),
					servers: Array.from(item.servers),
				}))
				.sort((a, b) => b.totalPnl - a.totalPnl);
		};

		return {
			users: processUserAnalysis(userAnalysis),
			strategies: processStrategyAnalysis(strategyAnalysis),
			servers: processServerAnalysis(serverAnalysis),
			tags: processTagAnalysis(tagAnalysis),
		};
	};

	// Calculate stats
	const totalEntries = pagination.total;

	const filteredEntries = entries.filter((entry) => {
		// Date filter
		if (selectedDate) {
			const entryDate = new Date(entry.date);
			const isSameDate =
				entryDate.toDateString() === selectedDate.toDateString();
			if (!isSameDate) {
				return false;
			}
		}

		// Search filter
		return (
			entry.strategy.toLowerCase().includes(searchQuery.toLowerCase()) ||
			entry.serverNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
			entry.instrument.toLowerCase().includes(searchQuery.toLowerCase()) ||
			entry.userId.toLowerCase().includes(searchQuery.toLowerCase())
		);
	});

	// Group entries by date
	const groupedEntries = filteredEntries.reduce((groups, entry) => {
		const date = new Date(entry.date).toDateString();
		if (!groups[date]) {
			groups[date] = [];
		}
		groups[date].push(entry);
		return groups;
	}, {} as Record<string, TradingEntry[]>);

	// Sort entries within each date group by User ID
	Object.keys(groupedEntries).forEach((date) => {
		groupedEntries[date].sort((a, b) => {
			// Extract numeric part from User ID (e.g., "USER01" -> 1, "USER19" -> 19)
			const getUserIdNumber = (userId: string) => {
				const match = userId.match(/\d+/);
				return match ? parseInt(match[0], 10) : 0;
			};

			const aNum = getUserIdNumber(a.userId);
			const bNum = getUserIdNumber(b.userId);

			return aNum - bNum;
		});
	});

	// Sort dates in descending order
	const sortedDates = Object.keys(groupedEntries).sort(
		(a, b) => new Date(b).getTime() - new Date(a).getTime()
	);

	const SortButton = ({
		column,
		children,
	}: {
		column: keyof TradingEntry;
		children: React.ReactNode;
	}) => (
		<button
			onClick={() => handleSort(column)}
			className='flex items-center gap-1 hover:text-gray-900 transition-colors'
		>
			{children}
			<ArrowUpDown className='w-3 h-3' />
		</button>
	);

	return (
		<div className='max-w-7xl mx-auto'>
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
					<button
						onClick={() => setShowCreateModal(true)}
						className='bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gray-800 transition-colors flex items-center gap-1.5 shadow-sm'
					>
						<Plus className='w-3 h-3' />
						Add Entry
					</button>
				</div>
			</div>

			<div className='mb-4'>
				<div className='inline-flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg text-xs text-gray-600'>
					<Activity className='w-4 h-4' />
					<span className='font-medium'>{totalEntries}</span>
					<span>entries</span>
				</div>
			</div>

			{/* Calendar */}
			<div className='bg-white rounded-lg shadow-sm border border-gray-100 mb-4 p-4'>
				<div className='flex items-center justify-between mb-4'>
					<div>
						<h2 className='text-sm font-semibold text-gray-900'>Select Date</h2>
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

								// If same month
								if (startDate.getMonth() === endDate.getMonth()) {
									return `${endDate.toLocaleDateString('en-US', {
										month: 'long',
										year: 'numeric',
									})} Cycle`;
								}
								// If spanning two months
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

				{/* Month Summary Card */}
				{(() => {
					const monthSummary = getMonthSummary();
					if (!monthSummary) return null;

					return (
						<div className='mb-4 bg-gradient-to-r from-blue-50 to-green-50 border border-gray-200 rounded-lg p-3'>
							<div className='flex items-center justify-between mb-2'>
								<h3 className='text-sm font-semibold text-gray-900 flex items-center gap-2'>
									<BarChart3 className='w-4 h-4 text-blue-600' />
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
									<button
										onClick={() => setShowMonthAnalytics(true)}
										className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 text-white text-xs font-medium rounded-lg hover:bg-gray-900 transition-colors shadow-sm'
									>
										<PieChart className='w-3.5 h-3.5' />
										View Detailed Analysis
									</button>
								</div>
							</div>

							<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2'>
								{/* Net PNL */}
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

								{/* Gross PNL */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Gross P&L
									</div>
									<div className='text-base font-bold text-gray-900'>
										₹{Math.abs(monthSummary.totalGrossPnl).toLocaleString()}
									</div>
								</div>

								{/* Cost */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Total Cost
									</div>
									<div className='text-base font-bold text-gray-900'>
										₹{monthSummary.totalCost.toLocaleString()}
									</div>
								</div>

								{/* Margin */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Margin Used
									</div>
									<div className='text-base font-bold text-blue-600'>
										₹{(monthSummary.totalMargin / 10000000).toFixed(2)}Cr
									</div>
								</div>

								{/* Trading Days */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Trading Days
									</div>
									<div className='text-base font-bold text-purple-600'>
										{monthSummary.tradingDays}
									</div>
								</div>

								{/* Win Rate */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Win Rate
									</div>
									<div className='text-base font-bold text-green-600'>
										{monthSummary.winRate.toFixed(1)}%
									</div>
								</div>
							</div>

							{/* Second row of metrics */}
							<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 mt-2'>
								{/* Win Days */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Win Days
									</div>
									<div className='text-base font-bold text-green-600'>
										{monthSummary.profitableDays}
									</div>
								</div>

								{/* Lose Days */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Lose Days
									</div>
									<div className='text-base font-bold text-red-600'>
										{monthSummary.tradingDays - monthSummary.profitableDays}
									</div>
								</div>

								{/* Lose Percentage */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Lose Rate
									</div>
									<div className='text-base font-bold text-red-600'>
										{(100 - monthSummary.winRate).toFixed(1)}%
									</div>
								</div>

								{/* Total Entries */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Total Entries
									</div>
									<div className='text-base font-bold text-gray-900'>
										{monthSummary.totalEntries}
									</div>
								</div>

								{/* Active Users */}
								<div className='bg-white rounded-lg p-2 shadow-sm'>
									<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
										Active Users
									</div>
									<div className='text-base font-bold text-blue-600'>
										{monthSummary.uniqueUsers}
									</div>
								</div>

								{/* Avg P&L per Day */}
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
					{/* Day headers */}
					{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
						<div
							key={day}
							className='text-center text-xs font-medium text-gray-500 py-2'
						>
							{day}
						</div>
					))}

					{/* Calendar days */}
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

						// Check if this is the expiry date (last Tuesday)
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
								{/* Cycle Start Badge */}
								{isCycleStart && (
									<span className='absolute top-0 left-0 text-[7px] bg-gradient-to-r from-green-500 to-green-600 text-white px-1.5 py-0.5 rounded-br font-bold shadow-sm'>
										START
									</span>
								)}

								{/* Cycle End Badge (only if it's also expiry) */}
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
										{/* Compact view - default */}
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

										{/*popup card */}
										<div className='hidden group-hover:block absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full mb-2 z-50'>
											<div className='bg-white border-2 border-gray-900 rounded-lg shadow-2xl p-3 min-w-[160px]'>
												<div className='text-xs font-semibold text-gray-900 mb-2 pb-2 border-b border-gray-200'>
													{day.toLocaleDateString('en-US', {
														month: 'short',
														day: 'numeric',
													})}
												</div>

												<div className='space-y-1.5 text-[10px]'>
													{/* Net PNL */}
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
															₹{Math.abs(daySummary.totalPnl).toLocaleString()}
															{daySummary.totalPnl >= 0 ? '+' : '-'}
														</span>
													</div>

													{/* Gross PNL */}
													<div className='flex justify-between items-center'>
														<span className='text-gray-600'>Gross P&L:</span>
														<span className='text-gray-900 font-medium'>
															₹
															{Math.abs(
																daySummary.totalGrossPnl
															).toLocaleString()}
														</span>
													</div>

													{/* Cost */}
													<div className='flex justify-between items-center'>
														<span className='text-gray-600'>Cost:</span>
														<span className='text-gray-900 font-medium'>
															₹{daySummary.totalCost.toLocaleString()}
														</span>
													</div>

													{/* Margin */}
													<div className='flex justify-between items-center'>
														<span className='text-gray-600'>Margin:</span>
														<span className='text-blue-600 font-medium'>
															₹{(daySummary.totalMargin / 10000000).toFixed(2)}
															Cr
														</span>
													</div>

													{/* Divider */}
													<div className='border-t border-gray-200 my-1.5'></div>

													{/* Users */}
													<div className='flex justify-between items-center'>
														<span className='text-gray-600'>Users:</span>
														<span className='text-gray-900 font-medium'>
															{daySummary.uniqueUsers}
														</span>
													</div>

													{/* Entries */}
													<div className='flex justify-between items-center'>
														<span className='text-gray-600'>Entries:</span>
														<span className='text-gray-900 font-medium'>
															{daySummary.entryCount}
														</span>
													</div>
												</div>

												{/* Arrow pointing down */}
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
						{(() => {
							const daySummary = getDaySummary(selectedDate);
							const dayEntries = getEntriesForDate(selectedDate);

							return (
								<div>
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
												{dayEntries.length} entries
											</p>
										</div>
										<button
											onClick={() => setSelectedDate(null)}
											className='text-xs text-gray-500 hover:text-gray-700 px-2 py-1 hover:bg-gray-100 rounded'
										>
											Clear filter
										</button>
									</div>

									{daySummary && (
										<div className='bg-gray-50 rounded-lg p-4'>
											{/* Primary Metrics Row */}
											<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-4'>
												<div className='text-center'>
													<div className='text-lg font-semibold text-gray-900'>
														{daySummary.entryCount}
													</div>
													<div className='text-xs text-gray-500'>Entries</div>
												</div>
												<div className='text-center'>
													<div
														className={`text-lg font-semibold ${
															daySummary.totalPnl >= 0
																? 'text-green-600'
																: 'text-red-600'
														}`}
													>
														₹{daySummary.totalPnl.toLocaleString()}
													</div>
													<div className='text-xs text-gray-500'>Net P&L</div>
												</div>
												<div className='text-center'>
													<div
														className={`text-lg font-semibold ${
															daySummary.totalGrossPnl >= 0
																? 'text-green-600'
																: 'text-red-600'
														}`}
													>
														₹{daySummary.totalGrossPnl.toLocaleString()}
													</div>
													<div className='text-xs text-gray-500'>Gross P&L</div>
												</div>
												<div className='text-center'>
													<div className='text-lg font-semibold text-gray-900'>
														{daySummary.uniqueUsers}
													</div>
													<div className='text-xs text-gray-500'>Users</div>
												</div>
												<div className='text-center'>
													<div className='text-lg font-semibold text-blue-600'>
														₹{(daySummary.totalMargin / 10000000).toFixed(2)}Cr
													</div>
													<div className='text-xs text-gray-500'>
														Margin Used
													</div>
												</div>
												<div className='text-center'>
													<div className='text-lg font-semibold text-orange-600'>
														₹{daySummary.totalCost.toLocaleString()}
													</div>
													<div className='text-xs text-gray-500'>
														Total Cost
													</div>
												</div>
											</div>

											{/* Secondary Metrics Row */}
											<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3'>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.entryCount > 0
															? (
																	daySummary.totalPnl / daySummary.entryCount
															  ).toFixed(0)
															: '0'}
													</div>
													<div className='text-xs text-gray-500'>
														Avg P&L/Trade
													</div>
												</div>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.entryCount > 0
															? (
																	daySummary.totalGrossPnl /
																	daySummary.entryCount
															  ).toFixed(0)
															: '0'}
													</div>
													<div className='text-xs text-gray-500'>
														Avg Gross/Trade
													</div>
												</div>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.entryCount > 0
															? (
																	daySummary.totalCost / daySummary.entryCount
															  ).toFixed(0)
															: '0'}
													</div>
													<div className='text-xs text-gray-500'>
														Avg Cost/Trade
													</div>
												</div>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.uniqueUsers > 0
															? (
																	daySummary.entryCount / daySummary.uniqueUsers
															  ).toFixed(1)
															: '0'}
													</div>
													<div className='text-xs text-gray-500'>
														Trades/User
													</div>
												</div>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.totalMargin > 0
															? (
																	(daySummary.totalPnl /
																		daySummary.totalMargin) *
																	100
															  ).toFixed(2)
															: '0'}
														%
													</div>
													<div className='text-xs text-gray-500'>ROI %</div>
												</div>
												<div className='text-center'>
													<div className='text-sm font-medium text-gray-900'>
														{daySummary.totalGrossPnl > 0
															? (
																	(daySummary.totalCost /
																		daySummary.totalGrossPnl) *
																	100
															  ).toFixed(1)
															: '0'}
														%
													</div>
													<div className='text-xs text-gray-500'>
														Cost Ratio
													</div>
												</div>
											</div>
										</div>
									)}

									{/* Analysis Dashboard */}
									{(() => {
										const analysisData = getAnalysisData(dayEntries);
										return (
											<div className='mt-4 space-y-4'>
												<h3 className='text-sm font-semibold text-gray-900 flex items-center gap-2'>
													<BarChart3 className='w-4 h-4' />
													Performance Analysis
												</h3>

												{/* Comprehensive Analysis Grid */}
												<div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
													{/* Top Users - Enhanced */}
													<div className='bg-white border border-gray-200 rounded-lg p-3'>
														<div className='flex items-center gap-2 mb-3'>
															<Users className='w-4 h-4 text-blue-600' />
															<h4 className='font-semibold text-gray-900 text-sm'>
																Top Users
															</h4>
														</div>
														<div className='space-y-1.5'>
															{analysisData.users
																.slice(0, 8)
																.map((user, index) => (
																	<div
																		key={user.userId}
																		className='flex items-center justify-between text-xs'
																	>
																		<div className='flex items-center gap-2'>
																			<span className='w-4 h-4 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																				{index + 1}
																			</span>
																			<span className='font-medium'>
																				{user.userId}
																			</span>
																		</div>
																		<div className='flex items-center gap-2'>
																			<div
																				className={`font-semibold ${
																					user.totalPnl >= 0
																						? 'text-green-600'
																						: 'text-red-600'
																				}`}
																			>
																				₹{user.totalPnl.toLocaleString()}
																			</div>
																			<div className='text-[10px] text-gray-500'>
																				{user.entries} trades
																			</div>
																		</div>
																	</div>
																))}
														</div>
													</div>

													{/* Top Strategies - Enhanced */}
													<div className='bg-white border border-gray-200 rounded-lg p-3'>
														<div className='flex items-center gap-2 mb-3'>
															<Target className='w-4 h-4 text-green-600' />
															<h4 className='font-semibold text-gray-900 text-sm'>
																Top Strategies
															</h4>
														</div>
														<div className='space-y-1.5'>
															{analysisData.strategies
																.slice(0, 8)
																.map((strategy, index) => (
																	<div
																		key={strategy.strategy}
																		className='flex items-center justify-between text-xs'
																	>
																		<div className='flex items-center gap-2'>
																			<span className='w-4 h-4 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																				{index + 1}
																			</span>
																			<span
																				className='font-medium truncate'
																				title={strategy.strategy}
																			>
																				{strategy.strategy}
																			</span>
																		</div>
																		<div className='flex items-center gap-2'>
																			<div
																				className={`font-semibold ${
																					strategy.totalPnl >= 0
																						? 'text-green-600'
																						: 'text-red-600'
																				}`}
																			>
																				₹{strategy.totalPnl.toLocaleString()}
																			</div>
																			<div className='text-[10px] text-gray-500'>
																				{strategy.entries} trades
																			</div>
																		</div>
																	</div>
																))}
														</div>
													</div>

													{/* Server Performance - Enhanced */}
													<div className='bg-white border border-gray-200 rounded-lg p-3'>
														<div className='flex items-center gap-2 mb-3'>
															<Server className='w-4 h-4 text-purple-600' />
															<h4 className='font-semibold text-gray-900 text-sm'>
																Server Performance
															</h4>
														</div>
														<div className='space-y-1.5'>
															{analysisData.servers
																.slice(0, 8)
																.map((server, index) => (
																	<div
																		key={server.server}
																		className='flex items-center justify-between text-xs'
																	>
																		<div className='flex items-center gap-2'>
																			<span className='w-4 h-4 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																				{index + 1}
																			</span>
																			<span
																				className='font-medium truncate'
																				title={server.server}
																			>
																				{server.server}
																			</span>
																		</div>
																		<div className='flex items-center gap-2'>
																			<div
																				className={`font-semibold ${
																					server.totalPnl >= 0
																						? 'text-green-600'
																						: 'text-red-600'
																				}`}
																			>
																				₹{server.totalPnl.toLocaleString()}
																			</div>
																			<div className='text-[10px] text-gray-500'>
																				{server.entries} trades
																			</div>
																		</div>
																	</div>
																))}
														</div>
													</div>

													{/* Tag Performance - Enhanced */}
													{analysisData.tags &&
														analysisData.tags.length > 0 && (
															<div className='bg-white border border-gray-200 rounded-lg p-3'>
																<div className='flex items-center gap-2 mb-3'>
																	<Target className='w-4 h-4 text-orange-600' />
																	<h4 className='font-semibold text-gray-900 text-sm'>
																		Tag Performance
																	</h4>
																</div>
																<div className='space-y-1.5'>
																	{analysisData.tags
																		.slice(0, 8)
																		.map((tag, index) => (
																			<div
																				key={tag.tag}
																				className='flex items-center justify-between text-xs'
																			>
																				<div className='flex items-center gap-2'>
																					<span className='w-4 h-4 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																						{index + 1}
																					</span>
																					<span
																						className='font-medium truncate'
																						title={tag.tag}
																					>
																						{tag.tag}
																					</span>
																				</div>
																				<div className='flex items-center gap-2'>
																					<div
																						className={`font-semibold ${
																							tag.totalPnl >= 0
																								? 'text-green-600'
																								: 'text-red-600'
																						}`}
																					>
																						₹{tag.totalPnl.toLocaleString()}
																					</div>
																					<div className='text-[10px] text-gray-500'>
																						{tag.entries} trades
																					</div>
																				</div>
																			</div>
																		))}
																</div>
															</div>
														)}
												</div>

												{/* P&L Distribution Tables - Side by Side */}
												<div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
													{/* NSE P&L Distribution */}
													<div className='bg-white border border-gray-200 rounded-lg p-3'>
														<div className='flex items-center gap-2 mb-3'>
															<BarChart3 className='w-4 h-4 text-blue-600' />
															<h4 className='font-semibold text-gray-900 text-sm'>
																NSE P&L Distribution
															</h4>
														</div>
														<div className='overflow-x-auto'>
															<table className='w-full text-xs'>
																<thead>
																	<tr className='border-b border-gray-200'>
																		<th className='text-left py-1.5 px-2 font-semibold text-gray-700'>
																			User
																		</th>
																		<th className='text-right py-1.5 px-2 font-semibold text-gray-700'>
																			P&L
																		</th>
																		<th className='text-right py-1.5 px-2 font-semibold text-gray-700'>
																			Trades
																		</th>
																	</tr>
																</thead>
																<tbody>
																	{analysisData.users
																		.map((user) => {
																			// Calculate NSE P&L for this user based on server names
																			const userEntries = dayEntries.filter(
																				(entry) => entry.userId === user.userId
																			);
																			const nseEntries = userEntries.filter(
																				(entry) =>
																					entry.serverNo.includes('NSE') ||
																					entry.serverNo.includes('nse')
																			);

																			const nsePnl = nseEntries.reduce(
																				(sum, entry) => sum + entry.netPnl,
																				0
																			);

																			return {
																				...user,
																				nsePnl,
																				nseEntries: nseEntries.length,
																			};
																		})
																		.filter((user) => user.nseEntries > 0)
																		.sort((a, b) => b.nsePnl - a.nsePnl)
																		.map((user, index) => (
																			<tr
																				key={user.userId}
																				className='border-b border-gray-100 hover:bg-gray-50'
																			>
																				<td className='py-1.5 px-2'>
																					<div className='flex items-center gap-1.5'>
																						<span className='w-3 h-3 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[9px] font-semibold'>
																							{index + 1}
																						</span>
																						<span className='font-medium text-xs'>
																							{user.userId}
																						</span>
																					</div>
																				</td>
																				<td className='py-1.5 px-2 text-right'>
																					<span
																						className={`font-semibold text-xs ${
																							user.nsePnl >= 0
																								? 'text-green-600'
																								: 'text-red-600'
																						}`}
																					>
																						₹{user.nsePnl.toLocaleString()}
																					</span>
																				</td>
																				<td className='py-1.5 px-2 text-right text-gray-600 text-xs'>
																					{user.nseEntries}
																				</td>
																			</tr>
																		))}
																</tbody>
															</table>
														</div>
													</div>

													{/* BSE P&L Distribution */}
													<div className='bg-white border border-gray-200 rounded-lg p-3'>
														<div className='flex items-center gap-2 mb-3'>
															<BarChart3 className='w-4 h-4 text-orange-600' />
															<h4 className='font-semibold text-gray-900 text-sm'>
																BSE P&L Distribution
															</h4>
														</div>
														<div className='overflow-x-auto'>
															<table className='w-full text-xs'>
																<thead>
																	<tr className='border-b border-gray-200'>
																		<th className='text-left py-1.5 px-2 font-semibold text-gray-700'>
																			User
																		</th>
																		<th className='text-right py-1.5 px-2 font-semibold text-gray-700'>
																			P&L
																		</th>
																		<th className='text-right py-1.5 px-2 font-semibold text-gray-700'>
																			Trades
																		</th>
																	</tr>
																</thead>
																<tbody>
																	{analysisData.users
																		.map((user) => {
																			// Calculate BSE P&L for this user based on server names
																			const userEntries = dayEntries.filter(
																				(entry) => entry.userId === user.userId
																			);
																			const bseEntries = userEntries.filter(
																				(entry) =>
																					entry.serverNo.includes('BSE') ||
																					entry.serverNo.includes('bse')
																			);

																			const bsePnl = bseEntries.reduce(
																				(sum, entry) => sum + entry.netPnl,
																				0
																			);

																			return {
																				...user,
																				bsePnl,
																				bseEntries: bseEntries.length,
																			};
																		})
																		.filter((user) => user.bseEntries > 0)
																		.sort((a, b) => b.bsePnl - a.bsePnl)
																		.map((user, index) => (
																			<tr
																				key={user.userId}
																				className='border-b border-gray-100 hover:bg-gray-50'
																			>
																				<td className='py-1.5 px-2'>
																					<div className='flex items-center gap-1.5'>
																						<span className='w-3 h-3 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-[9px] font-semibold'>
																							{index + 1}
																						</span>
																						<span className='font-medium text-xs'>
																							{user.userId}
																						</span>
																					</div>
																				</td>
																				<td className='py-1.5 px-2 text-right'>
																					<span
																						className={`font-semibold text-xs ${
																							user.bsePnl >= 0
																								? 'text-green-600'
																								: 'text-red-600'
																						}`}
																					>
																						₹{user.bsePnl.toLocaleString()}
																					</span>
																				</td>
																				<td className='py-1.5 px-2 text-right text-gray-600 text-xs'>
																					{user.bseEntries}
																				</td>
																			</tr>
																		))}
																</tbody>
															</table>
														</div>
													</div>
												</div>

												{/* Strategy Performance Table */}
												<div className='bg-white border border-gray-200 rounded-lg p-4'>
													<div className='flex items-center gap-2 mb-4'>
														<Target className='w-4 h-4 text-green-600' />
														<h4 className='font-semibold text-gray-900 text-sm'>
															Strategy Performance Analysis
														</h4>
													</div>
													<div className='overflow-x-auto'>
														<table className='w-full text-xs'>
															<thead>
																<tr className='border-b border-gray-200'>
																	<th className='text-left py-2 px-2 font-semibold text-gray-700'>
																		Strategy
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		P&L
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		Gross P&L
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		Trades
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		Users
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		Avg P&L
																	</th>
																	<th className='text-right py-2 px-2 font-semibold text-gray-700'>
																		Win Rate
																	</th>
																</tr>
															</thead>
															<tbody>
																{analysisData.strategies.map(
																	(strategy, index) => {
																		// Calculate win rate for this strategy
																		const strategyEntries = dayEntries.filter(
																			(entry) =>
																				entry.strategy === strategy.strategy
																		);
																		const winningTrades =
																			strategyEntries.filter(
																				(entry) => entry.netPnl > 0
																			).length;
																		const winRate =
																			strategyEntries.length > 0
																				? (winningTrades /
																						strategyEntries.length) *
																				  100
																				: 0;

																		return (
																			<tr
																				key={strategy.strategy}
																				className='border-b border-gray-100 hover:bg-gray-50'
																			>
																				<td className='py-2 px-2'>
																					<div className='flex items-center gap-2'>
																						<span className='w-4 h-4 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-[10px] font-semibold'>
																							{index + 1}
																						</span>
																						<span
																							className='font-medium'
																							title={strategy.strategy}
																						>
																							{strategy.strategy}
																						</span>
																					</div>
																				</td>
																				<td className='py-2 px-2 text-right'>
																					<span
																						className={`font-semibold ${
																							strategy.totalPnl >= 0
																								? 'text-green-600'
																								: 'text-red-600'
																						}`}
																					>
																						₹
																						{strategy.totalPnl.toLocaleString()}
																					</span>
																				</td>
																				<td className='py-2 px-2 text-right'>
																					<span
																						className={`font-semibold ${
																							strategy.totalGrossPnl >= 0
																								? 'text-green-600'
																								: 'text-red-600'
																						}`}
																					>
																						₹
																						{strategy.totalGrossPnl.toLocaleString()}
																					</span>
																				</td>
																				<td className='py-2 px-2 text-right text-gray-600'>
																					{strategy.entries}
																				</td>
																				<td className='py-2 px-2 text-right text-gray-600'>
																					{strategy.users.length}
																				</td>
																				<td className='py-2 px-2 text-right text-gray-600'>
																					₹
																					{strategy.entries > 0
																						? (
																								strategy.totalPnl /
																								strategy.entries
																						  ).toFixed(0)
																						: '0'}
																				</td>
																				<td className='py-2 px-2 text-right'>
																					<span
																						className={`font-semibold ${
																							winRate >= 60
																								? 'text-green-600'
																								: winRate >= 40
																								? 'text-yellow-600'
																								: 'text-red-600'
																						}`}
																					>
																						{winRate.toFixed(1)}%
																					</span>
																				</td>
																			</tr>
																		);
																	}
																)}
															</tbody>
														</table>
													</div>
												</div>

												{/* Performance Distribution Charts */}
												<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
													{/* P&L Distribution by User */}
													<div className='bg-white border border-gray-200 rounded-lg p-4'>
														<h4 className='font-semibold text-gray-900 mb-3 flex items-center gap-2'>
															<PieChart className='w-4 h-4 text-blue-600' />
															P&L Distribution by User
														</h4>
														<div className='space-y-2'>
															{analysisData.users.slice(0, 8).map((user) => {
																const percentage =
																	daySummary && daySummary.totalPnl !== 0
																		? Math.abs(
																				(user.totalPnl / daySummary.totalPnl) *
																					100
																		  )
																		: 0;
																return (
																	<div
																		key={user.userId}
																		className='flex items-center gap-2'
																	>
																		<div className='w-20 text-xs text-gray-600 truncate'>
																			{user.userId}
																		</div>
																		<div className='flex-1 bg-gray-200 rounded-full h-2'>
																			<div
																				className={`h-2 rounded-full ${
																					user.totalPnl >= 0
																						? 'bg-green-500'
																						: 'bg-red-500'
																				}`}
																				style={{
																					width: `${Math.min(
																						percentage,
																						100
																					)}%`,
																				}}
																			/>
																		</div>
																		<div
																			className={`text-xs font-semibold w-16 text-right ${
																				user.totalPnl >= 0
																					? 'text-green-600'
																					: 'text-red-600'
																			}`}
																		>
																			₹{user.totalPnl.toLocaleString()}
																		</div>
																	</div>
																);
															})}
														</div>
													</div>

													{/* Strategy Performance */}
													<div className='bg-white border border-gray-200 rounded-lg p-4'>
														<h4 className='font-semibold text-gray-900 mb-3 flex items-center gap-2'>
															<TrendingUp className='w-4 h-4 text-green-600' />
															Strategy Performance
														</h4>
														<div className='space-y-2'>
															{analysisData.strategies.map((strategy) => {
																const percentage =
																	daySummary && daySummary.totalPnl !== 0
																		? Math.abs(
																				(strategy.totalPnl /
																					daySummary.totalPnl) *
																					100
																		  )
																		: 0;
																return (
																	<div
																		key={strategy.strategy}
																		className='flex items-center gap-2'
																	>
																		<div
																			className='w-20 text-xs text-gray-600 truncate'
																			title={strategy.strategy}
																		>
																			{strategy.strategy.length > 50
																				? strategy.strategy + '...'
																				: strategy.strategy}
																		</div>
																		<div className='flex-1 bg-gray-200 rounded-full h-2'>
																			<div
																				className={`h-2 rounded-full ${
																					strategy.totalPnl >= 0
																						? 'bg-green-500'
																						: 'bg-red-500'
																				}`}
																				style={{
																					width: `${Math.min(
																						percentage,
																						100
																					)}%`,
																				}}
																			/>
																		</div>
																		<div
																			className={`text-xs font-semibold w-16 text-right ${
																				strategy.totalPnl >= 0
																					? 'text-green-600'
																					: 'text-red-600'
																			}`}
																		>
																			₹{strategy.totalPnl.toLocaleString()}
																		</div>
																	</div>
																);
															})}
														</div>
													</div>
												</div>

												{/* Key Metrics Summary */}
												<div className='bg-gradient-to-r from-blue-50 to-green-50 border border-gray-200 rounded-lg p-4'>
													<h4 className='font-semibold text-gray-900 mb-3'>
														Key Insights
													</h4>
													<div className='grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
														<div>
															<div className='text-gray-600'>
																Most Profitable User
															</div>
															<div className='font-semibold text-green-600'>
																{analysisData.users[0]?.userId} (₹
																{analysisData.users[0]?.totalPnl.toLocaleString()}
																)
															</div>
														</div>
														<div>
															<div className='text-gray-600'>Best Strategy</div>
															<div className='font-semibold text-green-600'>
																{analysisData.strategies[0]?.strategy.length >
																20
																	? analysisData.strategies[0]?.strategy.substring(
																			0,
																			20
																	  ) + '...'
																	: analysisData.strategies[0]?.strategy}{' '}
																(₹
																{analysisData.strategies[0]?.totalPnl.toLocaleString()}
																)
															</div>
														</div>
														<div>
															<div className='text-gray-600'>Top Server</div>
															<div className='font-semibold text-green-600'>
																{analysisData.servers[0]?.server.length > 20
																	? analysisData.servers[0]?.server.substring(
																			0,
																			20
																	  ) + '...'
																	: analysisData.servers[0]?.server}{' '}
																(₹
																{analysisData.servers[0]?.totalPnl.toLocaleString()}
																)
															</div>
														</div>
													</div>
												</div>
											</div>
										);
									})()}
								</div>
							);
						})()}
					</div>
				)}
			</div>

			{/* Search */}
			{/* <div className='bg-white p-4 rounded-lg shadow-sm border border-gray-100 mb-4'>
				<div className='flex items-center gap-2'>
					<div className='relative flex-1'>
						<Search className='absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
						<input
							type='text'
							placeholder='Search by strategy, server, instrument, or user ID...'
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className='w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-900 focus:border-transparent text-xs'
						/>
					</div>
					<button
						onClick={fetchEntries}
						className='px-3 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-1.5 text-xs'
					>
						<RefreshCw className='w-3.5 h-3.5' />
						Refresh
					</button>
					<button
						onClick={fetchEntries}
						disabled={loading}
						className='px-3 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1.5 text-xs'
					>
						<RefreshCw
							className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
						/>
						Refresh
					</button>
				</div>
			</div> */}

			{/* Selected Date Filter Indicator */}
			{selectedDate && (
				<div className='mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg'>
					<div className='flex items-center justify-between'>
						<div className='flex items-center gap-2'>
							<Calendar className='w-4 h-4 text-blue-600' />
							<span className='text-sm font-medium text-blue-900'>
								Showing entries for{' '}
								{selectedDate.toLocaleDateString('en-US', {
									weekday: 'long',
									month: 'short',
									day: 'numeric',
									year: 'numeric',
								})}
							</span>
						</div>
						<button
							onClick={() => setSelectedDate(null)}
							className='text-xs text-blue-600 hover:text-blue-800 px-2 py-1 hover:bg-blue-100 rounded'
						>
							Show all entries
						</button>
					</div>
				</div>
			)}

			{/* Trading Entries Table - Date Wise */}
			{loading ? (
				<div className='flex justify-center py-12'>
					<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900'></div>
				</div>
			) : (
				<div className='bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden'>
					<div className='overflow-x-auto'>
						{sortedDates.length === 0 ? (
							<div className='text-center py-12'>
								<TrendingUp className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									No entries found
								</h3>
								<p className='text-gray-500'>
									{selectedDate
										? `No trading entries found for ${selectedDate.toLocaleDateString(
												'en-US',
												{
													weekday: 'long',
													month: 'short',
													day: 'numeric',
													year: 'numeric',
												}
										  )}`
										: searchQuery
										? 'No trading entries match your search'
										: 'Start by adding your first trading entry'}
								</p>
								{selectedDate && (
									<button
										onClick={() => setSelectedDate(null)}
										className='mt-4 text-sm text-blue-600 hover:text-blue-800 px-4 py-2 hover:bg-blue-50 rounded-lg transition-colors'
									>
										View all entries
									</button>
								)}
							</div>
						) : (
							<div className='space-y-4'>
								{sortedDates.map((date) => {
									const dayEntries = groupedEntries[date];
									const dayTotalPnl = dayEntries.reduce(
										(sum, entry) => sum + entry.netPnl,
										0
									);
									const dayGrossPnl = dayEntries.reduce(
										(sum, entry) => sum + entry.grossPnl,
										0
									);
									const dayTotalCost = dayEntries.reduce(
										(sum, entry) => sum + entry.cost,
										0
									);
									const dayTotalMargin = dayEntries.reduce(
										(sum, entry) => sum + entry.marginAllocated,
										0
									);
									const uniqueUsers = new Set(
										dayEntries.map((entry) => entry.userId)
									).size;
									const dayTotalTrades = dayEntries.length;

									return (
										<div
											key={date}
											className='bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden'
										>
											{/* Date Summary Row - Above Table */}
											<div className='bg-blue-50 border-b-2 border-blue-200 p-3'>
												<div className='flex items-center justify-between'>
													<div className='flex items-center gap-2'>
														<Calendar className='w-4 h-4 text-blue-600' />
														<h3 className='font-semibold text-blue-900'>
															{new Date(date).toLocaleDateString('en-US', {
																weekday: 'long',
																year: 'numeric',
																month: 'long',
																day: 'numeric',
															})}
														</h3>
													</div>
													<div className='flex items-center gap-4 text-xs'>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Entries:</span>
															<span className='font-medium text-blue-900'>
																{dayTotalTrades}
															</span>
														</div>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Users:</span>
															<span className='font-medium text-blue-900'>
																{uniqueUsers}
															</span>
														</div>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Gross P&L:</span>
															<span
																className={`font-bold ${
																	dayGrossPnl >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹{dayGrossPnl.toLocaleString()}
															</span>
														</div>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Net P&L:</span>
															<span
																className={`font-bold ${
																	dayTotalPnl >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹{dayTotalPnl.toLocaleString()}
															</span>
														</div>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Margin:</span>
															<span className='font-medium text-blue-900'>
																₹{dayTotalMargin.toLocaleString()}
															</span>
														</div>
														<div className='flex items-center gap-2'>
															<span className='text-blue-700'>Cost:</span>
															<span className='font-medium text-blue-900'>
																₹{dayTotalCost.toLocaleString()}
															</span>
														</div>
													</div>
												</div>
											</div>

											{/* Table for this date */}
											<div className='overflow-x-auto'>
												<table className='w-full'>
													<thead className='bg-gray-50 border-b border-gray-200'>
														<tr>
															<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='date'>Date</SortButton>
															</th>
															<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='broker'>Broker</SortButton>
															</th>
															<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='market'>Market</SortButton>
															</th>
															<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='serverNo'>
																	Server / User
																</SortButton>
															</th>
															<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='strategy'>
																	Strategy / Instrument
																</SortButton>
															</th>
															<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='marginAllocated'>
																	Margin
																</SortButton>
															</th>
															<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='grossPnl'>
																	Gross P&L
																</SortButton>
															</th>
															<th className='text-center py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='dte'>DTE</SortButton>
															</th>
															<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='turnover'>
																	Turnover / Cost
																</SortButton>
															</th>
															<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='netPnl'>Net P&L</SortButton>
															</th>
															<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																<SortButton column='backtestPnl'>
																	Backtest P&L
																</SortButton>
															</th>
															<th className='text-center py-1.5 px-2 font-semibold text-gray-900 text-xs'>
																Actions
															</th>
														</tr>
													</thead>
													<tbody className='divide-y divide-gray-100'>
														{/* All entries for this date */}
														{dayEntries.map((entry) => (
															<tr
																key={entry.id}
																className='hover:bg-gray-50 transition-colors'
															>
																<td className='py-2 px-2 text-xs'>
																	<div className='flex items-center gap-2'>
																		<Calendar className='w-4 h-4 text-gray-400' />
																		<div>
																			{new Date(
																				entry.date
																			).toLocaleDateString()}
																			<div className='flex items-center gap-1 mt-0.5'>
																				{entry.screenshot && (
																					<span className='inline-flex items-center gap-0.5 text-[10px] text-blue-600 bg-blue-50 px-1 py-0.5 rounded'>
																						<ImageIcon className='w-2.5 h-2.5' />
																						IMG
																					</span>
																				)}
																				{entry.csvFile && (
																					<span className='inline-flex items-center gap-0.5 text-[10px] text-green-600 bg-green-50 px-1 py-0.5 rounded'>
																						<FileText className='w-2.5 h-2.5' />
																						CSV
																					</span>
																				)}
																			</div>
																		</div>
																	</div>
																</td>
																<td className='py-2 px-2 text-xs'>
																	<div className='font-medium text-gray-900'>
																		{entry.broker || '-'}
																	</div>
																</td>
																<td className='py-2 px-2 text-xs'>
																	<div className='font-medium text-gray-900'>
																		{entry.market || '-'}
																	</div>
																</td>
																<td className='py-2 px-2 text-xs'>
																	<div>
																		<div className='font-medium text-gray-900'>
																			{entry.serverNo}
																		</div>
																		<div className='text-xs text-gray-500'>
																			{entry.userId}
																		</div>
																	</div>
																</td>
																<td className='py-2 px-2 text-xs'>
																	<div>
																		<div className='font-medium text-gray-900'>
																			{entry.strategy}
																		</div>
																		<div className='text-xs text-gray-500'>
																			{entry.strategyType} • {entry.instrument}
																		</div>
																	</div>
																</td>
																<td className='py-2 px-2 text-xs text-right font-medium'>
																	₹{entry.marginAllocated?.toLocaleString()}
																</td>
																<td className='py-2 px-2 text-xs text-right font-semibold'>
																	<span
																		className={
																			entry.grossPnl >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}
																	>
																		₹{entry.grossPnl?.toLocaleString()}
																	</span>
																</td>
																<td className='py-2 px-2 text-xs text-center font-medium'>
																	{entry.dte !== null ? entry.dte : '-'}
																</td>
																<td className='py-2 px-2 text-xs text-right font-medium'>
																	<div>
																		{entry.turnover
																			? `₹${entry.turnover.toLocaleString()}`
																			: '-'}
																	</div>
																	<div className='text-xs text-gray-500 mt-0.5'>
																		Cost: ₹{entry.cost?.toLocaleString()}
																	</div>
																</td>
																<td className='py-2 px-2 text-xs text-right font-bold'>
																	<span
																		className={
																			entry.netPnl >= 0
																				? 'text-green-600'
																				: 'text-red-600'
																		}
																	>
																		₹{entry.netPnl?.toLocaleString()}
																	</span>
																</td>
																<td className='py-2 px-2 text-xs text-right font-medium'>
																	{entry.backtestPnl !== null &&
																	entry.backtestPnl !== undefined
																		? `₹${entry.backtestPnl.toLocaleString()}`
																		: '-'}
																</td>
																<td className='py-2 px-2 text-xs'>
																	<div className='flex justify-center gap-1'>
																		<button
																			onClick={() => setViewingEntry(entry)}
																			className='p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors'
																			title='View Details'
																		>
																			<Activity className='w-3.5 h-3.5' />
																		</button>
																		<button
																			onClick={() => handleEditEntry(entry)}
																			className='p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors'
																			title='Edit Entry'
																		>
																			<Edit className='w-3.5 h-3.5' />
																		</button>
																		<button
																			onClick={() =>
																				handleDeleteEntry(entry.id)
																			}
																			className='p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors'
																			title='Delete Entry'
																		>
																			<Trash2 className='w-3.5 h-3.5' />
																		</button>
																	</div>
																</td>
															</tr>
														))}
													</tbody>
												</table>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>

					{/* Expiry Cycle Summary Info */}
					{pagination.total > 0 && (
						<div className='p-4 border-t border-gray-100'>
							<div className='flex justify-center items-center'>
								<div className='text-xs text-gray-600 bg-gray-50 px-4 py-2 rounded-lg'>
									Showing {pagination.total}{' '}
									{pagination.total === 1 ? 'entry' : 'entries'} for{' '}
									{(() => {
										const { expiryDate } = getExpiryCycleDates(currentMonth);
										return expiryDate.toLocaleDateString('en-US', {
											month: 'long',
											year: 'numeric',
										});
									})()}{' '}
									Expiry Cycle
								</div>
							</div>
						</div>
					)}
				</div>
			)}

			{/* Create/Edit Entry Modal */}
			{(showCreateModal || showEditModal) && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
						<div className='p-4 border-b border-gray-100'>
							<div className='flex items-center justify-between'>
								<h2 className='text-lg font-semibold text-gray-900'>
									{editingEntry ? 'Edit Trading Entry' : 'New Trading Entry'}
								</h2>
								<button
									onClick={() => {
										setShowCreateModal(false);
										setShowEditModal(false);
										setEditingEntry(null);
										setDataEntryForm({
											broker: '',
											market: '',
											serverNo: '',
											userId: '',
											strategy: '',
											strategyType: '',
											marginAllocated: '10000000', // Default 10 million
											instrument: 'Nifty', // Default to Nifty
											tag: '',
											date: new Date().toISOString().split('T')[0],
											high: '0',
											low: '0',
											dte: '',
											turnover: '',
											grossPnl: '',
											cost: '',
											netPnl: '',
											backtestPnl: '',
											comments: '',
										});
										setFormErrors({});
										setScreenshotFile(null);
										setCsvFileState(null);
									}}
									className='p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors'
								>
									<X className='w-5 h-5' />
								</button>
							</div>
							<p className='text-gray-600 mt-1'>
								{editingEntry
									? 'Update the details for this trading entry'
									: ''}
							</p>
						</div>

						<form
							onSubmit={handleFormSubmit}
							className='p-4 space-y-4'
						>
							{/* Trading Information Grid */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								{/* Broker Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<DollarSign className='w-4 h-4 inline mr-2' />
										Broker *
									</label>
									<select
										value={dataEntryForm.broker}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												broker: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.broker ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select Broker</option>
										{settingsData.brokers.map((broker, index) => (
											<option
												key={index}
												value={broker.value}
											>
												{broker.value}
											</option>
										))}
									</select>
									{formErrors.broker && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.broker}
										</p>
									)}
								</div>

								{/* Market Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<BarChart className='w-4 h-4 inline mr-2' />
										Exchange *
									</label>
									<select
										value={dataEntryForm.market}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												market: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.market ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select Exchange</option>
										<option value='NSE'>NSE</option>
										<option value='BSE'>BSE</option>
										<option value='MCX'>MCX</option>
									</select>
									{formErrors.market && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.market}
										</p>
									)}
								</div>

								{/* Server No Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Server className='w-4 h-4 inline mr-2' />
										Server No *
									</label>
									<select
										value={dataEntryForm.serverNo}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												serverNo: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.serverNo ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select Server No</option>
										{settingsData.serverNumbers.map((server, index) => (
											<option
												key={index}
												value={server.value}
											>
												{server.value} (Margin: ₹
												{server.margin?.toLocaleString()})
											</option>
										))}
									</select>
									{formErrors.serverNo && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.serverNo}
										</p>
									)}
									{selectedServerMargin && (
										<p className='text-xs text-green-600 mt-1'>
											Allocated Margin: ₹{selectedServerMargin.toLocaleString()}
										</p>
									)}
								</div>

								{/* User ID Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<User className='w-4 h-4 inline mr-2' />
										User ID *
									</label>
									<select
										value={dataEntryForm.userId}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												userId: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.userId ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select User ID</option>
										{settingsData.userIds.map((userId, index) => (
											<option
												key={index}
												value={userId}
											>
												{userId}
											</option>
										))}
									</select>
									{formErrors.userId && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.userId}
										</p>
									)}
								</div>

								{/* Strategy Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Target className='w-4 h-4 inline mr-2' />
										Strategy *
									</label>
									<select
										value={dataEntryForm.strategy}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												strategy: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.strategy ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select Strategy</option>
										{settingsData.strategies.map((strategy, index) => (
											<option
												key={index}
												value={strategy}
											>
												{strategy}
											</option>
										))}
									</select>
									{formErrors.strategy && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.strategy}
										</p>
									)}
								</div>

								{/* Strategy Type Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Target className='w-4 h-4 inline mr-2' />
										Strategy Type *
									</label>
									<select
										value={dataEntryForm.strategyType}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												strategyType: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.strategyType
												? 'border-red-500'
												: 'border-gray-300'
										}`}
									>
										<option value=''>Select Strategy Type</option>
										{settingsData.strategyTypes.map((type, index) => (
											<option
												key={index}
												value={type}
											>
												{type}
											</option>
										))}
									</select>
									{formErrors.strategyType && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.strategyType}
										</p>
									)}
								</div>

								{/* Margin Allocated */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<DollarSign className='w-4 h-4 inline mr-2' />
										Margin Allocated *
									</label>
									<input
										type='text'
										value={dataEntryForm.marginAllocated}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												marginAllocated: e.target.value,
											}))
										}
										placeholder='Enter margin amount (e.g., 50000)'
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.marginAllocated
												? 'border-red-500'
												: 'border-gray-300'
										}`}
									/>
									{formErrors.marginAllocated && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.marginAllocated}
										</p>
									)}
								</div>

								{/* Instrument/Script Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<BarChart className='w-4 h-4 inline mr-2' />
										Instrument/Script *
									</label>
									<select
										value={dataEntryForm.instrument}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												instrument: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.instrument
												? 'border-red-500'
												: 'border-gray-300'
										}`}
									>
										<option value=''>Select Instrument</option>
										{settingsData.instruments.map((instrument, index) => (
											<option
												key={index}
												value={instrument}
											>
												{instrument}
											</option>
										))}
									</select>
									{formErrors.instrument && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.instrument}
										</p>
									)}
								</div>

								{/* Tag Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Target className='w-4 h-4 inline mr-2' />
										Tag
									</label>
									<div className='relative'>
										<select
											value={dataEntryForm.tag}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													tag: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
										>
											<option value=''>Select Tag (Optional)</option>
											{settingsData.tags?.map((tag, index) => (
												<option
													key={index}
													value={typeof tag === 'string' ? tag : tag.value}
												>
													{typeof tag === 'string' ? tag : tag.value}
												</option>
											))}
										</select>
										{/* Color indicator for selected tag */}
										{dataEntryForm.tag && (
											<div className='absolute right-8 top-1/2 transform -translate-y-1/2 pointer-events-none'>
												{(() => {
													const selectedTag = settingsData.tags?.find(
														(tag) =>
															(typeof tag === 'string' ? tag : tag.value) ===
															dataEntryForm.tag
													);
													if (selectedTag && typeof selectedTag === 'object') {
														return (
															<div
																className='w-3 h-3 rounded-full border border-gray-300'
																style={{ backgroundColor: selectedTag.color }}
															></div>
														);
													}
													return null;
												})()}
											</div>
										)}
									</div>
								</div>
							</div>

							{/* DTE and Turnover Row */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								{/* DTE Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Clock className='w-4 h-4 inline mr-2' />
										DTE (Days to Expiry)
									</label>
									<select
										value={dataEntryForm.dte}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												dte: e.target.value,
											}))
										}
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.dte ? 'border-red-500' : 'border-gray-300'
										}`}
									>
										<option value=''>Select DTE</option>
										{Array.from({ length: 51 }, (_, i) => (
											<option
												key={i}
												value={i.toString()}
											>
												{i} {i === 1 ? 'day' : 'days'}
											</option>
										))}
									</select>
									{formErrors.dte && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.dte}
										</p>
									)}
								</div>

								{/* Turnover Input */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<TrendingUp className='w-4 h-4 inline mr-2' />
										Turnover
									</label>
									<input
										type='text'
										value={dataEntryForm.turnover}
										onChange={(e) =>
											setDataEntryForm((prev) => ({
												...prev,
												turnover: e.target.value,
											}))
										}
										placeholder='Enter turnover amount'
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.turnover ? 'border-red-500' : 'border-gray-300'
										}`}
									/>
									{formErrors.turnover && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.turnover}
										</p>
									)}
								</div>
							</div>

							{/* Date Picker */}
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-2'>
									<Calendar className='w-4 h-4 inline mr-2' />
									Date *
								</label>
								<input
									type='date'
									value={dataEntryForm.date}
									onChange={(e) =>
										setDataEntryForm((prev) => ({
											...prev,
											date: e.target.value,
										}))
									}
									className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
										formErrors.date ? 'border-red-500' : 'border-gray-300'
									}`}
								/>
								{formErrors.date && (
									<p className='text-red-500 text-xs mt-1'>{formErrors.date}</p>
								)}
							</div>

							{/* Price Section */}
							<div className='border-t pt-6'>
								<h3 className='text-lg font-medium text-gray-900 mb-4'>
									Price Data
								</h3>
								{/* High and Low are set to 0 by default, no UI needed */}
							</div>

							{/* PNL Section */}
							<div className='border-t pt-6'>
								<h3 className='text-lg font-medium text-gray-900 mb-4'>
									PNL Breakdown
								</h3>
								<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4'>
									{/* Gross PNL */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Gross PNL *
										</label>
										<input
											type='text'
											value={dataEntryForm.grossPnl}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													grossPnl: e.target.value,
												}))
											}
											placeholder='Enter gross PNL'
											className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
												formErrors.grossPnl
													? 'border-red-500'
													: 'border-gray-300'
											}`}
										/>
										{formErrors.grossPnl && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.grossPnl}
											</p>
										)}
									</div>

									{/* Cost */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Cost *
										</label>
										<input
											type='text'
											value={dataEntryForm.cost}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													cost: e.target.value,
												}))
											}
											placeholder='Enter cost'
											className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
												formErrors.cost ? 'border-red-500' : 'border-gray-300'
											}`}
										/>
										{formErrors.cost && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.cost}
											</p>
										)}
									</div>

									{/* Net PNL (Auto-calculated) */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Net PNL (Auto-calculated)
										</label>
										<input
											type='text'
											value={dataEntryForm.netPnl}
											readOnly
											placeholder='Gross - Cost'
											className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed'
										/>
									</div>

									{/* Backtest PNL */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Backtest PNL
										</label>
										<input
											type='text'
											value={dataEntryForm.backtestPnl}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													backtestPnl: e.target.value,
												}))
											}
											placeholder='Enter backtest PNL'
											className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
												formErrors.backtestPnl
													? 'border-red-500'
													: 'border-gray-300'
											}`}
										/>
										{formErrors.backtestPnl && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.backtestPnl}
											</p>
										)}
									</div>

									{/* Comments */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Comments
										</label>
										<textarea
											value={dataEntryForm.comments}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													comments: e.target.value,
												}))
											}
											placeholder='Enter any comments or notes'
											rows={3}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none'
										/>
									</div>
								</div>
							</div>

							{/* File Uploads Section */}
							<div className='border-t pt-6'>
								<h3 className='text-lg font-medium text-gray-900 mb-4 flex items-center gap-2'>
									<Upload className='w-5 h-5' />
									File Attachments
								</h3>
								<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
									{/* Screenshot Upload */}
									<div>
										<label className='flex items-center gap-2 text-xs font-medium text-gray-700 mb-2'>
											<ImageIcon className='w-4 h-4' />
											Upload Screenshot
										</label>
										<input
											type='file'
											accept='image/*'
											onChange={(e) => {
												const file = e.target.files?.[0];
												if (file) {
													setScreenshotFile(file);
												}
											}}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100'
										/>
										{screenshotFile && (
											<p className='text-green-600 text-xs mt-1'>
												Selected: {screenshotFile.name}
											</p>
										)}
									</div>

									{/* CSV Upload (Optional) */}
									<div>
										<label className='flex items-center gap-2 text-xs font-medium text-gray-700 mb-2'>
											<FileText className='w-4 h-4' />
											Upload CSV (Optional)
										</label>
										<input
											type='file'
											accept='.csv,application/vnd.ms-excel'
											onChange={(e) => {
												const file = e.target.files?.[0];
												if (file) {
													setCsvFileState(file);
												}
											}}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-green-50 file:text-green-700 hover:file:bg-green-100'
										/>
										{csvFileState && (
											<p className='text-green-600 text-xs mt-1'>
												Selected: {csvFileState.name}
											</p>
										)}
									</div>
								</div>
							</div>

							{/* Submit Button */}
							<div className='pt-4'>
								<button
									type='submit'
									disabled={isSubmitting}
									className='w-full md:w-auto px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2 font-medium text-sm'
								>
									{isSubmitting ? (
										<Loader2 className='w-4 h-4 animate-spin' />
									) : (
										<Save className='w-4 h-4' />
									)}
									{isSubmitting
										? editingEntry
											? 'Updating...'
											: 'Submitting...'
										: editingEntry
										? 'Update Entry'
										: 'Submit Entry'}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* View Details Modal */}
			{viewingEntry && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
						<div className='p-4 border-b border-gray-200 flex items-center justify-between'>
							<h2 className='text-lg font-semibold text-gray-900'>
								Trading Entry Details
							</h2>
							<button
								onClick={() => setViewingEntry(null)}
								className='p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors'
							>
								<X className='w-5 h-5' />
							</button>
						</div>
						<div className='p-4 space-y-4'>
							{/* Basic Info */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Broker
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.broker}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Exchange
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.market || '-'}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Server Number
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.serverNo}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										User ID
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.userId}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Strategy
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.strategy}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Strategy Type
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.strategyType}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Instrument
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.instrument}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Date
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{new Date(viewingEntry.date).toLocaleDateString()}
									</p>
								</div>
							</div>

							{/* Trading Details */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										High
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										₹{viewingEntry.high?.toLocaleString() || '0'}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Low
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										₹{viewingEntry.low?.toLocaleString() || '0'}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										DTE
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.dte || '-'}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Turnover
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										{viewingEntry.turnover
											? `₹${viewingEntry.turnover.toLocaleString()}`
											: '-'}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Margin Allocated
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										₹{viewingEntry.marginAllocated?.toLocaleString() || '0'}
									</p>
								</div>
							</div>

							{/* PNL Details */}
							<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Gross P&L
									</label>
									<p
										className={`text-sm font-medium p-2 rounded ${
											viewingEntry.grossPnl >= 0
												? 'text-green-600 bg-green-50'
												: 'text-red-600 bg-red-50'
										}`}
									>
										₹{viewingEntry.grossPnl?.toLocaleString()}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Cost
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded'>
										₹{viewingEntry.cost?.toLocaleString()}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Net P&L
									</label>
									<p
										className={`text-sm font-medium p-2 rounded ${
											viewingEntry.netPnl >= 0
												? 'text-green-600 bg-green-50'
												: 'text-red-600 bg-red-50'
										}`}
									>
										₹{viewingEntry.netPnl?.toLocaleString()}
									</p>
								</div>
							</div>

							{/* Backtest PNL */}
							{viewingEntry.backtestPnl && (
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Backtest P&L
									</label>
									<p
										className={`text-sm font-medium p-2 rounded ${
											viewingEntry.backtestPnl >= 0
												? 'text-green-600 bg-green-50'
												: 'text-red-600 bg-red-50'
										}`}
									>
										₹{viewingEntry.backtestPnl.toLocaleString()}
									</p>
								</div>
							)}

							{/* Comments */}
							{viewingEntry.comments && (
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Comments
									</label>
									<p className='text-sm text-gray-900 bg-gray-50 p-2 rounded whitespace-pre-wrap'>
										{viewingEntry.comments}
									</p>
								</div>
							)}

							{/* File Attachments */}
							{(viewingEntry.screenshot || viewingEntry.csvFile) && (
								<div className='border-t pt-4'>
									<h4 className='text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2'>
										<Upload className='w-4 h-4' />
										File Attachments
									</h4>
									<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
										{/* Screenshot */}
										{viewingEntry.screenshot && (
											<div>
												<label className='flex items-center gap-2 text-sm font-medium text-gray-700 mb-2'>
													<ImageIcon className='w-4 h-4' />
													Screenshot
												</label>
												<a
													href={`${BACKEND_URL}/api/trading/uploads/${viewingEntry.screenshot}`}
													target='_blank'
													rel='noopener noreferrer'
													className='block'
												>
													<img
														src={`${BACKEND_URL}/api/trading/uploads/${viewingEntry.screenshot}`}
														alt='Trading Screenshot'
														className='w-full h-48 object-cover rounded-lg border border-gray-200 hover:border-blue-500 transition-colors cursor-pointer hover:shadow-lg'
													/>
												</a>
												<a
													href={`${BACKEND_URL}/api/trading/uploads/${viewingEntry.screenshot}`}
													target='_blank'
													rel='noopener noreferrer'
													className='text-xs text-blue-600 hover:text-blue-800 mt-2 inline-flex items-center gap-1'
												>
													<ImageIcon className='w-3 h-3' />
													View Full Size
												</a>
											</div>
										)}

										{/* CSV File */}
										{viewingEntry.csvFile && (
											<div>
												<label className='flex items-center gap-2 text-sm font-medium text-gray-700 mb-2'>
													<FileText className='w-4 h-4' />
													CSV File
												</label>
												<div className='bg-green-50 border border-green-200 rounded-lg p-4'>
													<div className='flex items-center gap-3'>
														<FileText className='w-8 h-8 text-green-600' />
														<div className='flex-1'>
															<p className='text-sm font-medium text-gray-900'>
																{viewingEntry.csvFile.split('/').pop()}
															</p>
															<p className='text-xs text-gray-500'>CSV File</p>
														</div>
													</div>
													<a
														href={`${BACKEND_URL}/api/trading/uploads/${viewingEntry.csvFile}`}
														download
														className='mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 transition-colors'
													>
														<Upload className='w-3 h-3' />
														Download CSV
													</a>
												</div>
											</div>
										)}
									</div>
								</div>
							)}

							{/* Timestamps */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200'>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Created At
									</label>
									<p className='text-sm text-gray-500'>
										{new Date(viewingEntry.createdAt).toLocaleString()}
									</p>
								</div>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Last Updated
									</label>
									<p className='text-sm text-gray-500'>
										{new Date(viewingEntry.createdAt).toLocaleString()}
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Detailed Month Analytics Modal */}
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
									{/* Summary Cards */}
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

									{/* Performance Metrics */}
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

									{/* Detailed Analytics Tables */}
									<div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
										{/* User Performance */}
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

										{/* Strategy Performance */}
										{monthSummary.strategies.length > 0 && (
											<div className='bg-white rounded-lg border border-gray-100 p-4'>
												<h3 className='text-sm font-medium text-gray-900 mb-4 flex items-center gap-2'>
													<Target className='w-4 h-4 text-gray-600' />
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

			{/* Equity Analysis Modal */}
			{showEquityAnalysis &&
				(() => {
					const { startDate: monthStart, endDate: monthEnd } =
						getExpiryCycleDates(currentMonth);

					// Get all available users
					const allUsers = Array.from(
						new Set(entries.map((entry) => entry.userId))
					);

					// Calculate equity data
					const userEquityData = (
						selectedUsers.length === 0 ? allUsers : selectedUsers
					).map((userId: string, userIndex: number) => {
						const userEntries = entries.filter(
							(entry) =>
								entry.userId === userId &&
								new Date(entry.date) >= monthStart &&
								new Date(entry.date) <= monthEnd
						);

						const equityData: EquityDataPoint[] = [];
						let cumulativePnl = 0;

						const dailyPnlMap = new Map<string, number>();
						userEntries.forEach((entry) => {
							const dateKey = new Date(entry.date).toDateString();
							if (!dailyPnlMap.has(dateKey)) {
								dailyPnlMap.set(dateKey, 0);
							}
							dailyPnlMap.set(
								dateKey,
								dailyPnlMap.get(dateKey)! + entry.netPnl
							);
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
								date: new Date(d),
								equity: cumulativePnl,
							});
						}

						const finalEquity = equityData[equityData.length - 1]?.equity || 0;
						const isProfitable = finalEquity >= 0;

						return {
							userId,
							equityData: equityData.map((point) => ({
								date: point.date.toISOString().split('T')[0],
								equity: point.equity,
								formattedDate: point.date.toLocaleDateString(),
							})),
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
								<div className='sticky top-0 bg-white/95 backdrop-blur-sm p-4 border-b border-gray-100 z-10'>
									<div className='flex items-center justify-between mb-3'>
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

									{/* Chart Type Toggle */}
									<div className='flex gap-2'>
										<button
											onClick={() => setChartView('line')}
											className={`flex-1 px-4 py-2 text-sm font-medium transition-colors border ${
												chartView === 'line'
													? 'bg-gray-900 text-white border-gray-900'
													: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
											}`}
										>
											Line Chart
										</button>
										<button
											onClick={() => setChartView('waterfall')}
											className={`flex-1 px-4 py-2 text-sm font-medium transition-colors border ${
												chartView === 'waterfall'
													? 'bg-gray-900 text-white border-gray-900'
													: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
											}`}
										>
											Waterfall Chart
										</button>
									</div>
								</div>

								<div className='p-3'>
									{chartView === 'line' ? (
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
									) : (
										<EquityWaterfallChart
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
									)}
								</div>
							</div>
						</div>
					);
				})()}
		</div>
	);
};

export default TradingDataEntry;
