/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
	Plus,
	CalendarDays,
	X,
	Edit2,
	Trash2,
	Eye,
	ChevronLeft,
	ChevronRight,
	Camera,
	ChevronDown,
	ChevronUp,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import {
	LineChart,
	Line,
	BarChart,
	Bar,
	Cell,
	CartesianGrid,
	ReferenceLine,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
} from 'recharts';
import TradingAnalyticsModal from './TradingAnalyticsModal';

type HierarchyUserNode = {
	entries: any[];
	entryCount: number;
	uniqueUsers: number;
	totalGrossPnl: number;
	totalNetPnl: number;
	totalCost: number;
	totalMargin: number;
};

type Hierarchy = Record<
	string,
	Record<string, Record<string, Record<string, HierarchyUserNode>>>
>;

const API_BASE_URL =
	'https://microservice.bullscatch.com/api/data/broker_hierarchy';
const DATA_ENTRY_API =
	'https://microservice.bullscatch.com/api/data/broker/dataentry';

const dateKeyLocal = (d: Date) => {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
};

type MultiSelectOption = { value: string; label: string };

const MultiSelectDropdown = ({
	label,
	allLabel,
	options,
	selected,
	setSelected,
	minWidthClass,
}: {
	label: string;
	allLabel: string;
	options: MultiSelectOption[];
	selected: string[];
	setSelected: (next: string[]) => void;
	minWidthClass: string;
}) => {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState('');
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const onDown = (e: MouseEvent) => {
			const el = rootRef.current;
			if (!el) return;
			if (!el.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('mousedown', onDown);
		return () => document.removeEventListener('mousedown', onDown);
	}, [open]);

	const normalizedSelected = useMemo(
		() => selected.filter((v) => v && v.trim().length > 0),
		[selected]
	);

	const filteredOptions = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return options;
		return options.filter((o) => o.label.toLowerCase().includes(q));
	}, [options, query]);

	const toggle = (value: string) => {
		const v = value.trim();
		if (!v) return;
		if (normalizedSelected.includes(v)) {
			setSelected(normalizedSelected.filter((x) => x !== v));
		} else {
			setSelected([...normalizedSelected, v]);
		}
	};

	const clear = () => setSelected([]);

	const selectAllFiltered = () => {
		const set = new Set(normalizedSelected);
		for (const o of filteredOptions) set.add(o.value);
		setSelected(Array.from(set));
	};

	const displayText =
		normalizedSelected.length === 0
			? allLabel
			: normalizedSelected.length === 1
				? normalizedSelected[0]
				: `${label} (${normalizedSelected.length})`;

	return (
		<div ref={rootRef} className='relative'>
			<button
				type='button'
				onClick={() => setOpen((v) => !v)}
				className={`pl-2.5 pr-8 py-1.5 text-xs border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-all cursor-pointer ${minWidthClass} ${
					normalizedSelected.length > 0
						? 'border-blue-400 bg-blue-50 text-gray-900 font-medium shadow-sm'
						: 'border-gray-300 text-gray-700 hover:border-gray-400'
				}`}
				title={
					normalizedSelected.length > 0
						? `Filtered by: ${normalizedSelected.join(', ')}`
						: allLabel
				}
			>
				<span className='truncate block sm:max-w-[160px]'>{displayText}</span>
				{normalizedSelected.length > 0 && (
					<span
						className='absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors'
						onClick={(e) => {
							e.stopPropagation();
							clear();
						}}
						title={`Clear ${label} filter`}
					>
						<X className='w-3 h-3' />
					</span>
				)}
				<span className='absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none'>
					{open ? (
						<ChevronUp className='w-3 h-3' />
					) : (
						<ChevronDown className='w-3 h-3' />
					)}
				</span>
			</button>

			{open && (
				<div className='absolute right-0 mt-1 w-[calc(100vw-2rem)] max-w-64 sm:w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 overflow-hidden'>
					<div className='p-2 border-b border-gray-100'>
						<div className='flex items-center justify-between gap-2 mb-2'>
							<div className='text-[10px] font-semibold text-gray-600 uppercase'>
								{label}
							</div>
							<div className='flex items-center gap-1'>
								<button
									type='button'
									onClick={selectAllFiltered}
									className='px-2 py-1 text-[10px] font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 border border-gray-200 rounded-md transition-colors'
								>
									Select all
								</button>
								<button
									type='button'
									onClick={clear}
									className='px-2 py-1 text-[10px] font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 border border-gray-200 rounded-md transition-colors'
								>
									Clear
								</button>
							</div>
						</div>
						<input
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder='Search...'
							className='w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
						/>
					</div>

					<div className='max-h-60 overflow-auto p-1'>
						{filteredOptions.length === 0 ? (
							<div className='px-2 py-2 text-xs text-gray-500'>No results</div>
						) : (
							filteredOptions.map((o) => {
								const checked = normalizedSelected.includes(o.value);
								return (
									<label
										key={o.value}
										className='flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-gray-50 cursor-pointer'
									>
										<input
											type='checkbox'
											checked={checked}
											onChange={() => toggle(o.value)}
											className='h-3.5 w-3.5 accent-blue-600'
										/>
										<span className='text-gray-800 truncate'>{o.label}</span>
									</label>
								);
							})
						)}
					</div>
				</div>
			)}
		</div>
	);
};

const TradingDataEntryDev = () => {
	const [showModal, setShowModal] = useState(false);
	const [netPnlPlotOpen, setNetPnlPlotOpen] = useState(false);
	const [chartView, setChartView] = useState<'line' | 'waterfall' | 'column'>('waterfall');
	const [analyticsOpen, setAnalyticsOpen] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
	const [viewingEntry, setViewingEntry] = useState<any | null>(null);
	const [dataEntries, setDataEntries] = useState<any[]>([]);
	const [loadingEntries, setLoadingEntries] = useState(false);
	const [responseSummary, setResponseSummary] = useState<any>(null);
	// Percentage analytics data
	const [dailyPnlPercentage, setDailyPnlPercentage] = useState<any[]>([]);
	// const [brokerWisePercentage, setBrokerWisePercentage] = useState<any[]>([]);
	// const [strategyWisePercentage, setStrategyWisePercentage] = useState<any[]>(
	// 	[]
	// );
	// const [weeklyPnlPercentage, setWeeklyPnlPercentage] = useState<any[]>([]);
	// const [monthlyPnlPercentage, setMonthlyPnlPercentage] = useState<any[]>([]);
	const [hierarchicalApiData, setHierarchicalApiData] = useState<any>(null);
	const [loadingHierarchicalData, setLoadingHierarchicalData] = useState(false);
	// const [activeEfficiencyTab, setActiveEfficiencyTab] = useState<
	// 	'Daily' | 'Broker-wise' | 'Strategy-wise' | 'Weekly' | 'Monthly'
	// >('Daily');
	// const [isDailyExpanded, setIsDailyExpanded] = useState(false);
	const [dayEntriesModalOpen, setDayEntriesModalOpen] = useState(false);
	const [dayEntriesBrokerFilter, setDayEntriesBrokerFilter] = useState('');
	const [calendarBrokerFilter, setCalendarBrokerFilter] = useState<string[]>([]);
	const [calendarStrategyTypeFilter, setCalendarStrategyTypeFilter] = useState<string[]>([]);
	const [calendarStrategyFilter, setCalendarStrategyFilter] = useState<string[]>([]);
	const [calendarExchangeFilter, setCalendarExchangeFilter] = useState<string[]>([]);
	const [dayEntriesStrategyFilter, setDayEntriesStrategyFilter] = useState('');
	const [dayEntriesExchangeFilter, setDayEntriesExchangeFilter] = useState('');
	const [capturingScreenshot, setCapturingScreenshot] = useState(false);
	const [hoveredPopup, setHoveredPopup] = useState<{
		key: string;
		position: { top: number; left: number };
		summary: any;
		day: Date;
	} | null>(null);
	const popupTimeoutRef = useRef<number | null>(null);
	const calendarRef = useRef<HTMLDivElement>(null);
	const calendarGridRef = useRef<HTMLDivElement>(null);
	const entriesSectionRef = useRef<HTMLDivElement>(null);
	const isInitialMount = useRef(true);
	const isDateSelected = useRef(false);

	// Calendar - styled to match main Data Entry calendar
	const [selectedDateKey, setSelectedDateKey] = useState<string>(
		dateKeyLocal(new Date())
	);
	const [currentMonth, setCurrentMonth] = useState(new Date());

	// Hierarchy breakdown date range (also controls strategy analysis)
	const [hierarchyStartDate, setHierarchyStartDate] = useState<string>('');
	const [hierarchyEndDate, setHierarchyEndDate] = useState<string>('');
	// const [selectedStrategyType, setSelectedStrategyType] = useState<string>('');
	// const [selectedStrategyTypeServer, setSelectedStrategyTypeServer] = useState<
	// 	string | null
	// >(null);
	// const [selectedStrategyTypeClientCode, setSelectedStrategyTypeClientCode] =
	// 	useState<string | null>(null);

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

	// Calculate expiry cycle dates dynamically (memoized to prevent unnecessary API calls)
	const { cycleStart, cycleEnd } = useMemo(() => {
		const { startDate, endDate } = getExpiryCycleDates(currentMonth);
		return {
			cycleStart: startDate,
			cycleEnd: endDate,
		};
	}, [currentMonth.getFullYear(), currentMonth.getMonth()]);

	const toDateKey = (d: Date) => dateKeyLocal(d);
	const sameDay = (a: Date, b: Date) => toDateKey(a) === toDateKey(b);

	const buildCycleWeeks = (): (Date | null)[][] => {
		const weeks: (Date | null)[][] = [];
		const start = new Date(cycleStart);
		const end = new Date(cycleEnd);

		const current = new Date(start);
		let week: (Date | null)[] = [];

		// pad before START day-of-week
		for (let i = 0; i < start.getDay(); i++) week.push(null);

		while (current <= end) {
			week.push(new Date(current));
			if (week.length === 7) {
				weeks.push(week);
				week = [];
			}
			current.setDate(current.getDate() + 1);
		}

		if (week.length) {
			while (week.length < 7) week.push(null);
			weeks.push(week);
		}
		return weeks;
	};

	const entryDateKey = (entry: any) => {
		const raw =
			entry?.date ??
			entry?.trade_date ??
			entry?.tradeDate ??
			entry?.entry_date ??
			entry?.entryDate ??
			entry?.created_at ??
			entry?.createdAt;
		if (!raw) return '';
		// Handles 'YYYY-MM-DD', ISO timestamps, and common dd-mm-yyyy formats
		if (typeof raw === 'string') {
			const s = raw.trim();
			if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
			if (/^\d{4}\/\d{2}\/\d{2}$/.test(s)) {
				const [yyyy, mm, dd] = s.split('/');
				return `${yyyy}-${mm}-${dd}`;
			}
			if (/^\d{4}\.\d{2}\.\d{2}$/.test(s)) {
				const [yyyy, mm, dd] = s.split('.');
				return `${yyyy}-${mm}-${dd}`;
			}
			if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
				const [dd, mm, yyyy] = s.split('-');
				return `${yyyy}-${mm}-${dd}`;
			}
			if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
				const [dd, mm, yyyy] = s.split('/');
				return `${yyyy}-${mm}-${dd}`;
			}
			// "18 Dec 2025" / "18 December 2025" / "18-Dec-2025"
			const monthNames: Record<string, string> = {
				jan: '01',
				january: '01',
				feb: '02',
				february: '02',
				mar: '03',
				march: '03',
				apr: '04',
				april: '04',
				may: '05',
				jun: '06',
				june: '06',
				jul: '07',
				july: '07',
				aug: '08',
				august: '08',
				sep: '09',
				september: '09',
				oct: '10',
				october: '10',
				nov: '11',
				november: '11',
				dec: '12',
				december: '12',
			};
			const m = /^(\d{1,2})[\s\-/]([A-Za-z]+)[\s\-/](\d{4})$/.exec(s);
			if (m) {
				const dd = String(m[1]).padStart(2, '0');
				const mm = monthNames[m[2].toLowerCase()];
				const yyyy = m[3];
				if (mm) return `${yyyy}-${mm}-${dd}`;
			}
			const ts = Date.parse(s);
			if (!Number.isNaN(ts)) return dateKeyLocal(new Date(ts));
			return '';
		}
		try {
			return dateKeyLocal(new Date(raw));
		} catch {
			return '';
		}
	};

	const entryNetPnl = (entry: any) => {
		const raw = entry?.netpnl ?? entry?.net_pnl ?? entry?.netPnl ?? '0';
		const n = parseFloat(raw);
		return isNaN(n) ? 0 : n;
	};

	const entryGrossPnl = (entry: any) => {
		const raw = entry?.grosspnl ?? entry?.gross_pnl ?? entry?.grossPnl ?? '0';
		const n = parseFloat(raw);
		return isNaN(n) ? 0 : n;
	};

	const entryCost = (entry: any) => {
		const raw = entry?.cost ?? '0';
		const n = parseFloat(raw);
		return isNaN(n) ? 0 : n;
	};

	const entryMarginAllocated = (entry: any) => {
		const raw =
			entry?.marginallocated ??
			entry?.marginAllocated ??
			entry?.margin_allocated ??
			'0';
		const n = parseFloat(raw);
		return isNaN(n) ? 0 : n;
	};

	const entryUserKey = (entry: any) => {
		// API returns 'userid' (lowercase), form sends 'userId' (camelCase)
		const raw =
			entry?.userid ??
			entry?.user_id ??
			entry?.userId ??
			entry?.user ??
			entry?.username ??
			entry?.dealerid ??
			entry?.dealer_id ??
			entry?.dealerId;
		if (raw === null || raw === undefined) return '';
		const s = String(raw).trim();
		return s;
	};

	const viewingEntryExtraFields = useMemo(() => {
		if (!viewingEntry || typeof viewingEntry !== 'object')
			return [] as Array<{ key: string; value: any }>;

		const excluded = new Set<string>([
			'netpnl',
			'net_pnl',
			'netPnl',
			'grosspnl',
			'gross_pnl',
			'grossPnl',
			'cost',
			'marginallocated',
			'marginAllocated',
			'margin_allocated',
			'date',
			'dateKey',
			'broker',
			'brokerName',
			'broker_name',
			'market',
			'marketName',
			'market_name',
			'exchange',
			'exch',
			'exchangeName',
			'exchange_name',
			'serverno',
			'serverNo',
			'server_no',
			'userid',
			'user_id',
			'userId',
			'user',
			'username',
			'dealerid',
			'dealer_id',
			'dealerId',
			'strategy',
			'strategyName',
			'strategy_name',
			'strategyType',
			'strategy_type',
			'strategyTypeName',
			'instrument',
			'instrumentName',
			'instrument_name',
			'comments',
			'comment',
		]);

		return Object.keys(viewingEntry)
			.filter((k) => !excluded.has(k))
			.sort((a, b) => a.localeCompare(b))
			.map((k) => ({ key: k, value: (viewingEntry as any)[k] }));
	}, [viewingEntry]);

	const formatViewingEntryValue = (value: any) => {
		if (value === null || value === undefined) return '-';
		if (typeof value === 'string') {
			const s = value.trim();
			return s.length ? s : '-';
		}
		if (typeof value === 'number') return value;
		if (typeof value === 'boolean') return value ? 'Yes' : 'No';
		return value;
	};

	// Filter dataEntries by calendar broker, strategy type, strategy and exchange filters for calendar calculations
	const filteredDataEntriesForCalendar = useMemo(() => {
		return dataEntries.filter((entry) => {
			// Broker filter
			if (calendarBrokerFilter.length > 0) {
				const entryBroker =
					entry.broker || entry.brokerName || entry.broker_name || '';
				if (
					!calendarBrokerFilter.includes(entryBroker.trims())
				)
					return false;
			}
			// Strategy type filter
			if (calendarStrategyTypeFilter.length > 0) {
				const entryStrategyType =
					entry.strategyType ||
					entry.strategy_type ||
					entry.strategyTypeName ||
					entry.strategytype ||
					'';
				if (
					!calendarStrategyTypeFilter.includes(entryStrategyType.trim())
				)
					return false;
			}
			// Strategy filter
			if (calendarStrategyFilter.length > 0) {
				const entryStrategy =
					entry.strategy ||
					entry.strategyName ||
					entry.strategy_name ||
					'';
				if (
					!calendarStrategyFilter.includes(entryStrategy.trim())
				)
					return false;
			}
			// Exchange filter (market is the primary field for exchange in entries)
			if (calendarExchangeFilter.length > 0) {
				const entryExchange =
					entry.market ||
					entry.exchange ||
					entry.exchangeName ||
					entry.exchange_name ||
					'';
				const entryExchangeTrimmed = entryExchange.trim();
				if (
					!entryExchangeTrimmed ||
					!calendarExchangeFilter.some(
						(filterVal) => filterVal.trim() === entryExchangeTrimmed
					)
				)
					return false;
			}
			return true;
		});
	}, [
		dataEntries,
		calendarBrokerFilter,
		calendarStrategyTypeFilter,
		calendarStrategyFilter,
		calendarExchangeFilter,
	]);

	const summariesFromEntries = useMemo(() => {
		const map: Record<
			string,
			{
				netPnl: number;
				grossPnl: number;
				cost: number;
				margin: number;
				users: number;
				_count: number;
			}
		> = {};
		const userSets: Record<string, Set<string>> = {};

		for (const entry of filteredDataEntriesForCalendar) {
			const key = entryDateKey(entry);
			if (!key) continue;
			if (!map[key]) {
				map[key] = {
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					margin: 0,
					users: 0,
					_count: 0,
				};
			}
			map[key].netPnl += entryNetPnl(entry);
			map[key].grossPnl +=
				parseFloat(
					entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0'
				) || 0;
			map[key].cost += parseFloat(entry.cost || '0') || 0;
			map[key].margin += parseFloat(entry.marginAllocated || entry.marginallocated || entry.margin_allocated || '0') || 0;
			map[key]._count += 1;

			const u = entryUserKey(entry);
			if (u) {
				if (!userSets[key]) userSets[key] = new Set();
				userSets[key].add(u);
			}
		}

		const result: Record<
			string,
			{
				netPnl: number;
				grossPnl: number;
				cost: number;
				margin: number;
				users: number;
			}
		> = {};

		for (const key of Object.keys(map)) {
			const users = userSets[key]?.size ?? 0;
			result[key] = {
				netPnl: map[key].netPnl,
				grossPnl: map[key].grossPnl,
				cost: map[key].cost,
				margin: map[key].margin,
				users: users > 0 ? users : map[key]._count,
			};
		}
		return result;
	}, [filteredDataEntriesForCalendar, entryDateKey, entryNetPnl, entryUserKey]);

	// Filter dailyPnlPercentage by broker, strategy type, strategy and exchange for calendar efficiency percentages
	const filteredDailyPnlPercentage = useMemo(() => {
		// If any filter is active, calculate from filtered entries
		if (
			calendarBrokerFilter.length > 0 ||
			calendarStrategyTypeFilter.length > 0 ||
			calendarStrategyFilter.length > 0 ||
			calendarExchangeFilter.length > 0
		) {
			// Calculate efficiency percentage from filtered entries
			const dateMap = new Map<string, any>();

			filteredDataEntriesForCalendar.forEach((entry) => {
				const date = entryDateKey(entry);
				if (!date) return;

				if (!dateMap.has(date)) {
					dateMap.set(date, {
						date: date,
						total_entries: 0,
						total_margin_allocated: 0,
						total_net_pnl: 0,
						pnl_percentage: 0,
					});
				}

				const existing = dateMap.get(date)!;
				existing.total_entries += 1;
				existing.total_margin_allocated +=
					parseFloat(entry.marginAllocated || '0') || 0;
				existing.total_net_pnl += entryNetPnl(entry);

				// Recalculate percentage based on aggregated margin and P&L
				if (existing.total_margin_allocated > 0) {
					existing.pnl_percentage =
						(existing.total_net_pnl / existing.total_margin_allocated) * 100;
				}
			});

			return Array.from(dateMap.values());
		}

		// No filters active, return original dailyPnlPercentage
		return dailyPnlPercentage;
	}, [
		dailyPnlPercentage,
		calendarBrokerFilter,
		calendarStrategyTypeFilter,
		calendarStrategyFilter,
		calendarExchangeFilter,
		filteredDataEntriesForCalendar,
		entryDateKey,
		entryNetPnl,
	]);

	const formatInr = useCallback((value: number, digits: number = 2) => {
		const v = Number(value) || 0;
		return `₹${Math.abs(v).toLocaleString('en-IN', {
			maximumFractionDigits: digits,
			minimumFractionDigits: digits,
		})}${v >= 0 ? '+' : '-'}`;
	}, []);

	const netPnlPlotData = useMemo(() => {
		const points: { date: string; netPnl: number; equityCurve: number }[] = [];
		const current = new Date(cycleStart);
		const end = new Date(cycleEnd);
		current.setHours(0, 0, 0, 0);
		end.setHours(0, 0, 0, 0);
		
		let cumulativePnl = 0;
		
		while (current <= end) {
			const key = toDateKey(current);
			const s = summariesFromEntries[key];
			// Only include dates where trading actually happened
			if (s) {
				const dailyPnl = s.netPnl;
				cumulativePnl += dailyPnl;
				
				points.push({
					date: key,
					netPnl: dailyPnl,
					equityCurve: cumulativePnl,
				});
			}
			current.setDate(current.getDate() + 1);
		}
		return points;
	}, [cycleStart, cycleEnd, summariesFromEntries]);

	const waterfallData = useMemo(() => {
		return netPnlPlotData.map((point, index) => {
			const dailyPnL = point.netPnl;
			const prevEquity = index > 0 ? netPnlPlotData[index - 1].equityCurve : 0;
			return {
				date: point.date,
				value: Math.abs(dailyPnL),
				start: dailyPnL >= 0 ? prevEquity : point.equityCurve,
				end: point.equityCurve,
				cumulative: point.equityCurve,
				isPositive: dailyPnL >= 0,
				dailyPnL: dailyPnL,
			};
		});
	}, [netPnlPlotData]);

	const netPnlPlotStats = useMemo(() => {
		if (!netPnlPlotData.length) {
			return {
				total: 0,
				avg: 0,
				max: 0,
				min: 0,
				posDays: 0,
				negDays: 0,
				zeroDays: 0,
				bestDayDate: '',
				worstDayDate: '',
				maxWinStreak: 0,
				maxLossStreak: 0,
				winPercentage: 0,
				lossPercentage: 0,
				maxDrawdown: 0,
				avgProfit: 0,
				avgLoss: 0,
				profitFactor: 0,
				winLossRatio: 0,
				expectancy: 0,
				totalProfit: 0,
				totalLoss: 0,
			};
		}

		let total = 0;
		let max = -Infinity;
		let min = Infinity;
		let posDays = 0;
		let negDays = 0;
		let zeroDays = 0;
		let bestDayDate = '';
		let worstDayDate = '';
		
		// Calculate streaks
		let currentWinStreak = 0;
		let currentLossStreak = 0;
		let maxWinStreak = 0;
		let maxLossStreak = 0;

		// For drawdown calculation
		let peak = 0;
		let maxDrawdown = 0;
		let runningTotal = 0;

		// For avg profit/loss
		let totalProfit = 0;
		let totalLoss = 0;

		netPnlPlotData.forEach((p) => {
			total += p.netPnl;
			runningTotal += p.netPnl;
			
			// Track peak and drawdown
			if (runningTotal > peak) {
				peak = runningTotal;
			}
			const drawdown = peak - runningTotal;
			if (drawdown > maxDrawdown) {
				maxDrawdown = drawdown;
			}

			if (p.netPnl > max) {
				max = p.netPnl;
				bestDayDate = p.date;
			}
			if (p.netPnl < min) {
				min = p.netPnl;
				worstDayDate = p.date;
			}
			if (p.netPnl > 0) {
				posDays += 1;
				totalProfit += p.netPnl;
				currentWinStreak += 1;
				currentLossStreak = 0;
				if (currentWinStreak > maxWinStreak) {
					maxWinStreak = currentWinStreak;
				}
			} else if (p.netPnl < 0) {
				negDays += 1;
				totalLoss += Math.abs(p.netPnl);
				currentLossStreak += 1;
				currentWinStreak = 0;
				if (currentLossStreak > maxLossStreak) {
					maxLossStreak = currentLossStreak;
				}
			} else {
				zeroDays += 1;
				currentWinStreak = 0;
				currentLossStreak = 0;
			}
		});

		const totalDays = netPnlPlotData.length;
		const winPercentage = totalDays > 0 ? (posDays / totalDays) * 100 : 0;
		const lossPercentage = totalDays > 0 ? (negDays / totalDays) * 100 : 0;
		const avgProfit = posDays > 0 ? totalProfit / posDays : 0;
		const avgLoss = negDays > 0 ? totalLoss / negDays : 0;
		const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : (totalProfit > 0 ? Infinity : 0);
		const winLossRatio = avgLoss > 0 ? avgProfit / avgLoss : (avgProfit > 0 ? Infinity : 0);
		const expectancy = (winPercentage / 100 * avgProfit) - (lossPercentage / 100 * avgLoss);

		return {
			total,
			avg: total / netPnlPlotData.length,
			max: Number.isFinite(max) ? max : 0,
			min: Number.isFinite(min) ? min : 0,
			posDays,
			negDays,
			zeroDays,
			bestDayDate,
			worstDayDate,
			maxWinStreak,
			maxLossStreak,
			winPercentage,
			lossPercentage,
			maxDrawdown: Number.isFinite(maxDrawdown) ? maxDrawdown : 0,
			avgProfit: Number.isFinite(avgProfit) ? avgProfit : 0,
			avgLoss: Number.isFinite(avgLoss) ? avgLoss : 0,
			profitFactor: Number.isFinite(profitFactor) ? profitFactor : 0,
			winLossRatio: Number.isFinite(winLossRatio) ? winLossRatio : 0,
			expectancy: Number.isFinite(expectancy) ? expectancy : 0,
			totalProfit: Number.isFinite(totalProfit) ? totalProfit : 0,
			totalLoss: Number.isFinite(totalLoss) ? totalLoss : 0,
		};
	}, [netPnlPlotData]);

	useEffect(() => {
		if (!netPnlPlotOpen) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setNetPnlPlotOpen(false);
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [netPnlPlotOpen]);

	useEffect(() => {
		if (!analyticsOpen) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setAnalyticsOpen(false);
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [analyticsOpen]);

	// Helper function to get ISO week number (e.g., "2026-W01")
	// Helper function to get ISO week (commented out as we now calculate weekly avg from daily data)
	// const getISOWeek = (date: Date): string => {
	// 	const d = new Date(date);
	// 	d.setHours(0, 0, 0, 0);
	// 	d.setDate(d.getDate() + 4 - (d.getDay() || 7));
	// 	const yearStart = new Date(d.getFullYear(), 0, 1);
	// 	const weekNo = Math.ceil(
	// 		((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
	// 	);
	// 	const year = d.getFullYear();
	// 	return `${year}-W${String(weekNo).padStart(2, '0')}`;
	// };

	const cycleWeeks = buildCycleWeeks();
	const weekSummary = (week: (Date | null)[]) => {
		let net = 0;
		let usersCount = 0;
		week.forEach((d) => {
			if (!d) return;
			const s = summariesFromEntries[toDateKey(d)];
			if (!s) return;
			net += s.netPnl;
			usersCount += s.users;
		});
		return { net, usersCount };
	};

	// Filter entries for selected date
	const filteredEntries = dataEntries.filter(
		(e) => entryDateKey(e) === selectedDateKey
	);

	const dayEntriesModalFiltered = useMemo(() => {
		return filteredEntries.filter((e) => {
			const broker = e?.broker ?? e?.brokerName ?? e?.broker_name ?? '';
			const strategy = e?.strategy ?? e?.strategyName ?? e?.strategy_name ?? '';
			const exchange =
				e?.exchange ??
				e?.exch ??
				e?.market ??
				e?.marketName ??
				e?.market_name ??
				'';

			if (dayEntriesBrokerFilter && broker !== dayEntriesBrokerFilter)
				return false;
			if (dayEntriesStrategyFilter && strategy !== dayEntriesStrategyFilter)
				return false;
			if (dayEntriesExchangeFilter && exchange !== dayEntriesExchangeFilter)
				return false;
			return true;
		});
	}, [
		filteredEntries,
		dayEntriesBrokerFilter,
		dayEntriesStrategyFilter,
		dayEntriesExchangeFilter,
	]);

	// Sorting state
	const [sortField, setSortField] = useState<string | null>(null);
	const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

	const dayEntriesModalSorted = useMemo(() => {
		if (!sortField) return dayEntriesModalFiltered;
		const sorted = [...dayEntriesModalFiltered].sort((a, b) => {
			let aValue: any;
			let bValue: any;

			switch (sortField) {
				case 'date':
					aValue = entryDateKey(a) || '';
					bValue = entryDateKey(b) || '';
					break;
				case 'broker':
					aValue = (
						a.broker ||
						a.brokerName ||
						a.broker_name ||
						''
					).toLowerCase();
					bValue = (
						b.broker ||
						b.brokerName ||
						b.broker_name ||
						''
					).toLowerCase();
					break;
				case 'market':
					aValue = (
						a.market ||
						a.marketName ||
						a.market_name ||
						a.exchange ||
						''
					).toLowerCase();
					bValue = (
						b.market ||
						b.marketName ||
						b.market_name ||
						b.exchange ||
						''
					).toLowerCase();
					break;
				case 'server':
					aValue = (
						a.serverno ||
						a.serverNo ||
						a.server_no ||
						''
					).toLowerCase();
					bValue = (
						b.serverno ||
						b.serverNo ||
						b.server_no ||
						''
					).toLowerCase();
					break;
				case 'user':
					aValue = entryUserKey(a) || '';
					bValue = entryUserKey(b) || '';
					break;
				case 'strategy':
					aValue = (
						a.strategy ||
						a.strategyName ||
						a.strategy_name ||
						''
					).toLowerCase();
					bValue = (
						b.strategy ||
						b.strategyName ||
						b.strategy_name ||
						''
					).toLowerCase();
					break;
				case 'strategyType':
					aValue = (
						a.strategyType ||
						a.strategy_type ||
						a.strategyTypeName ||
						''
					).toLowerCase();
					bValue = (
						b.strategyType ||
						b.strategy_type ||
						b.strategyTypeName ||
						''
					).toLowerCase();
					break;
				case 'instrument':
					aValue = (
						a.instrument ||
						a.instrumentName ||
						a.instrument_name ||
						''
					).toLowerCase();
					bValue = (
						b.instrument ||
						b.instrumentName ||
						b.instrument_name ||
						''
					).toLowerCase();
					break;
				case 'grossPnl':
					aValue = entryGrossPnl(a);
					bValue = entryGrossPnl(b);
					break;
				case 'cost':
					aValue = entryCost(a);
					bValue = entryCost(b);
					break;
				case 'netPnl':
					aValue = entryNetPnl(a);
					bValue = entryNetPnl(b);
					break;
				case 'turnover':
					aValue = parseFloat(a.turnover || '0') || 0;
					bValue = parseFloat(b.turnover || '0') || 0;
					break;
				case 'margin':
					aValue = entryMarginAllocated(a);
					bValue = entryMarginAllocated(b);
					break;
				case 'tag':
					aValue = (
						Array.isArray(a.tags)
							? a.tags.join(' ')
							: a.tag || a.tags || ''
					).toLowerCase();
					bValue = (
						Array.isArray(b.tags)
							? b.tags.join(' ')
							: b.tag || b.tags || ''
					).toLowerCase();
					break;
				default:
					aValue = a[sortField] ?? '';
					bValue = b[sortField] ?? '';
			}

			if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
			if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
			return 0;
		});
		return sorted;
	}, [dayEntriesModalFiltered, sortField, sortDirection]);

	const handleSort = (field: string) => {
		if (sortField === field) {
			setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
		} else {
			setSortField(field);
			setSortDirection('asc');
		}
	};

	// Filter entries for entire cycle (for cycle-wide hierarchical summary)
	const cycleEntries = useMemo(() => {
		return filteredDataEntriesForCalendar.filter((entry) => {
			const entryDateStr = entryDateKey(entry);
			if (!entryDateStr) return false;
			const entryDate = new Date(entryDateStr);
			return entryDate >= cycleStart && entryDate <= cycleEnd;
		});
	}, [filteredDataEntriesForCalendar, cycleStart, cycleEnd, entryDateKey]);

	// Day-wise aggregation: sum Net P&L by weekday (0=Sunday, 6=Saturday)
	const dayWiseSummary = useMemo(() => {
		const weekdaySums: number[] = [0, 0, 0, 0, 0, 0, 0]; // Sun, Mon, Tue, Wed, Thu, Fri, Sat

		// Iterate through all entries in the current cycle
		for (const entry of cycleEntries) {
			const dateKey = entryDateKey(entry);
			if (!dateKey) continue;

			// Parse the date key (format: YYYY-MM-DD)
			const date = new Date(dateKey + 'T00:00:00');
			if (isNaN(date.getTime())) continue;

			// Get weekday (0=Sunday, 6=Saturday)
			const weekday = date.getDay();

			// Add Net P&L to the corresponding weekday
			weekdaySums[weekday] += entryNetPnl(entry);
		}

		return weekdaySums;
	}, [cycleEntries, entryDateKey, entryNetPnl]);

	// Initialize hierarchy date range to cycle dates (only on initial mount)
	// Strategy analysis now uses the same dates as hierarchy, so we only need to initialize hierarchy dates
	useEffect(() => {
		if (isInitialMount.current && !hierarchyStartDate && !hierarchyEndDate) {
			setHierarchyStartDate(dateKeyLocal(cycleStart));
			setHierarchyEndDate(dateKeyLocal(cycleEnd));
		} else if (
			!isDateSelected.current &&
			hierarchyStartDate &&
			hierarchyEndDate
		) {
			// If month changed but no specific date was selected, update to the new cycle dates
			setHierarchyStartDate(dateKeyLocal(cycleStart));
			setHierarchyEndDate(dateKeyLocal(cycleEnd));
		}
	}, [cycleStart, cycleEnd, hierarchyStartDate, hierarchyEndDate]);

	// Track previous selectedDateKey to detect user clicks (not initial load)
	const prevSelectedDateKeyRef = useRef<string | null>(null);

	// Update both date ranges when a date is selected in calendar
	useEffect(() => {
		// On initial mount, just store the current selectedDateKey and show whole cycle
		if (isInitialMount.current) {
			prevSelectedDateKeyRef.current = selectedDateKey;
			isInitialMount.current = false;
			return;
		}

		// Only update if selectedDateKey actually changed (user clicked a date)
		if (prevSelectedDateKeyRef.current !== selectedDateKey && selectedDateKey) {
			setHierarchyStartDate(selectedDateKey);
			setHierarchyEndDate(selectedDateKey);
			isDateSelected.current = true;
			prevSelectedDateKeyRef.current = selectedDateKey;
		}
	}, [selectedDateKey]);

	// Filter entries for hierarchy breakdown based on date range
	const hierarchyFilteredEntries = useMemo(() => {
		if (!hierarchyStartDate || !hierarchyEndDate) {
			return cycleEntries;
		}
		return cycleEntries.filter((entry) => {
			const entryDateStr = entryDateKey(entry);
			if (!entryDateStr) return false;
			return (
				entryDateStr >= hierarchyStartDate && entryDateStr <= hierarchyEndDate
			);
		});
	}, [cycleEntries, hierarchyStartDate, hierarchyEndDate, entryDateKey]);

	// Filter entries for strategy analysis based on date range (unused - commented out analysis)
	// const strategyAnalysisEntries = useMemo(() => { ... }, [cycleEntries, hierarchyStartDate, hierarchyEndDate, entryDateKey]);

	// Calculate cycle summary
	const getCycleSummary = useMemo(() => {
		// If API response summary is available, use it directly
		if (responseSummary && responseSummary.total_records > 0) {
			return {
				totalEntries: responseSummary.total_records,
				totalNetPnl: responseSummary.net_pnl,
				totalGrossPnl: responseSummary.total_grosspnl,
				total_grosspnl: responseSummary.total_grosspnl,
				totalCost: responseSummary.total_cost,
				totalMargin: responseSummary.margin_used,
				uniqueUsers: responseSummary.active_users,
				tradingDays: responseSummary.trading_days,
				profitableDays: responseSummary.win_days,
				loseDays: responseSummary.lose_days,
				winRate: responseSummary.win_rate,
				loseRate: responseSummary.lose_rate,
				avgPnlPerDay: responseSummary.avg_pnl_per_day,
				max_margin: responseSummary.max_margin,
			};
		}

		// Fallback: Calculate from entries if API data not available
		const cycleEntries = dataEntries.filter((entry) => {
			const entryDate = new Date(entry.date);
			return entryDate >= cycleStart && entryDate <= cycleEnd;
		});

		if (cycleEntries.length === 0) return null;

		const totalNetPnl = cycleEntries.reduce(
			(sum, entry) => sum + entryNetPnl(entry),
			0
		);
		const totalGrossPnl = cycleEntries.reduce((sum, entry) => {
			const gross = parseFloat(entry.grossPnl || entry.gross_pnl || '0') || 0;
			return sum + gross;
		}, 0);
		const totalCost = cycleEntries.reduce((sum, entry) => {
			const cost = parseFloat(entry.cost || '0') || 0;
			return sum + cost;
		}, 0);

		// Margin calculation: Calculate max allocated margin per day
		const dailyAllocatedMargins: number[] = [];
		const dateGroups = new Map<string, typeof cycleEntries>();

		cycleEntries.forEach((entry) => {
			const key = entryDateKey(entry);
			if (!key) return;
			if (!dateGroups.has(key)) {
				dateGroups.set(key, []);
			}
			dateGroups.get(key)!.push(entry);
		});

		dateGroups.forEach((dayEntries) => {
			// For each day, sum ALL allocated margins (matching calendar logic)
			const dayTotalMargin = dayEntries.reduce((sum, entry) => {
				const margin = parseFloat(
					entry.marginAllocated || 
					entry.margin_allocated || 
					entry.marginallocated || 
					'0'
				) || 0;
				return sum + margin;
			}, 0);
			if (dayTotalMargin > 0) {
				dailyAllocatedMargins.push(dayTotalMargin);
			}
		});

		const totalMargin = dailyAllocatedMargins.length > 0 ? Math.max(...dailyAllocatedMargins) : 0;
		const uniqueUsers = new Set(
			cycleEntries.map((entry) => entryUserKey(entry)).filter(Boolean)
		).size;
		const uniqueDates = new Set(
			cycleEntries.map((entry) => entryDateKey(entry)).filter(Boolean)
		).size;
		const profitableDays = Array.from(
			new Set(cycleEntries.map((entry) => entryDateKey(entry)).filter(Boolean))
		).filter((dateKey) => {
			const dayTotal = cycleEntries
				.filter((entry) => entryDateKey(entry) === dateKey)
				.reduce((sum, entry) => sum + entryNetPnl(entry), 0);
			return dayTotal > 0;
		}).length;

		const winRate = uniqueDates > 0 ? (profitableDays / uniqueDates) * 100 : 0;
		const loseRate = 100 - winRate;
		const avgPnlPerDay = uniqueDates > 0 ? totalNetPnl / uniqueDates : 0;
		
		// Use lose_days from response if available, otherwise calculate
		const loseDays = responseSummary?.lose_days !== null && responseSummary?.lose_days !== undefined
			? responseSummary.lose_days
			: uniqueDates - profitableDays;

		return {
			totalEntries: cycleEntries.length,
			totalNetPnl,
			totalGrossPnl,
			total_grosspnl: totalGrossPnl,
			totalCost,
			totalMargin,
			uniqueUsers,
			tradingDays: uniqueDates,
			profitableDays,
			loseDays,
			winRate,
			loseRate,
			avgPnlPerDay,
		};
	}, [dataEntries, cycleStart, cycleEnd, responseSummary]);

	// Dropdown data
	const [brokers, setBrokers] = useState<any[]>([]);
	const [exchanges, setExchanges] = useState<any[]>([]);
	const [servers, setServers] = useState<any[]>([]);
	const [serverIps, setServerIps] = useState<any[]>([]);
	const [users, setUsers] = useState<any[]>([]);
	const [entityMappings, setEntityMappings] = useState<any[]>([]);
	const [strategies, setStrategies] = useState<any[]>([]);
	const [strategyTypes, setStrategyTypes] = useState<any[]>([]);
	const [instruments, setInstruments] = useState<any[]>([]);
	const [tags, setTags] = useState<any[]>([]);

	// Multi-select options for calendar filters
	const brokerOptions: MultiSelectOption[] = useMemo(
		() =>
			brokers
				.map((b) => {
					const name =
						b?.name || b?.broker_name || b?.brokerName || '' || String(b ?? '');
					return name
						? {
								value: String(name).trim(),
								label: String(name).trim(),
						  }
						: null;
				})
				.filter((o): o is MultiSelectOption => !!o),
		[brokers]
	);

	const strategyTypeOptions: MultiSelectOption[] = useMemo(
		() =>
			strategyTypes
				.map((st) => {
					const name =
						st?.strategytype_name || st?.name || '' || String(st ?? '');
					return name
						? {
								value: String(name).trim(),
								label: String(name).trim(),
						  }
						: null;
				})
				.filter((o): o is MultiSelectOption => !!o),
		[strategyTypes]
	);

	const strategyOptions: MultiSelectOption[] = useMemo(
		() =>
			strategies
				.map((s) => {
					const name = s?.strategy_name || s?.name || '' || String(s ?? '');
					return name
						? {
								value: String(name).trim(),
								label: String(name).trim(),
						  }
						: null;
				})
				.filter((o): o is MultiSelectOption => !!o),
		[strategies]
	);

	const exchangeOptions: MultiSelectOption[] = useMemo(
		() =>
			exchanges
				.map((e) => {
					// Match the form's usage: exchange_name || name (this matches entry.market)
					const name = e?.exchange_name || e?.name || '';
					const trimmed = String(name).trim();
					return trimmed
						? {
								value: trimmed,
								label: trimmed,
						  }
						: null;
				})
				.filter((o): o is MultiSelectOption => !!o),
		[exchanges]
	);

	const tagOptions: MultiSelectOption[] = useMemo(
		() =>
			tags
				.map((t) => {
					const name = t?.tag_name ?? t?.name ?? '';
					const trimmed = String(name).trim();
					return trimmed
						? { value: trimmed, label: trimmed }
						: null;
				})
				.filter((o): o is MultiSelectOption => !!o),
		[tags]
	);

	// Form state
	const [formData, setFormData] = useState({
		broker: '',
		serverNo: '',
		market: '',
		serverIp: '',
		userId: '',
		strategy: '',
		strategyType: '',
		marginAllocated: '10000000',
		counter: '',
		instrument: '',
		tags: [] as string[],
		date: new Date().toISOString().split('T')[0],
		high: '',
		low: '',
		dte: '',
		turnover: '',
		grossPnl: '',
		cost: '',
		netPnl: '',
		backtestPnl: '',
		comments: '',
		screenshot: null as File | null,
		csvFile: null as File | null,
		// Entity mapping IDs for analytics
		brokerId: '',
		serverId: '',
		serverIpId: '',
		dealerId: '',
		entityMappingId: '',
	});

	// Filtered options based on selections
	const [filteredServers, setFilteredServers] = useState<any[]>([]);
	const [filteredServerIps, setFilteredServerIps] = useState<any[]>([]);
	const [filteredUsers, setFilteredUsers] = useState<any[]>([]);

	// Fetch dropdown data
	useEffect(() => {
		const fetchData = async () => {
			try {
				const [
					brokersRes,
					exchangesRes,
					serversRes,
					serverIpsRes,
					usersRes,
					mappingsRes,
					strategiesRes,
					strategyTypesRes,
					instrumentsRes,
					tagsRes,
				] = await Promise.all([
					fetch(`${API_BASE_URL}/brokers`),
					fetch(`${API_BASE_URL}/exchanges`),
					fetch(`${API_BASE_URL}/servers`),
					fetch(`${API_BASE_URL}/server-ips`),
					fetch(`${API_BASE_URL}/users`),
					fetch(`${API_BASE_URL}/entity-mappings`),
					fetch(`${API_BASE_URL}/strategies`),
					fetch(`${API_BASE_URL}/strategy-types`),
					fetch(`${API_BASE_URL}/instruments`),
					fetch(`${API_BASE_URL}/tags?skip=0&limit=100`),
				]);

				const brokersData = await brokersRes.json();
				const exchangesData = await exchangesRes.json();
				const serversData = await serversRes.json();
				const serverIpsData = await serverIpsRes.json();
				const usersData = await usersRes.json();
				const mappingsData = await mappingsRes.json();
				const strategiesData = await strategiesRes.json();
				const strategyTypesData = await strategyTypesRes.json();
				const instrumentsData = await instrumentsRes.json();
				const tagsData = await tagsRes.json();

				setBrokers(
					Array.isArray(brokersData) ? brokersData : brokersData.data || []
				);
				setExchanges(
					Array.isArray(exchangesData)
						? exchangesData
						: exchangesData.data || []
				);
				setServers(
					Array.isArray(serversData) ? serversData : serversData.data || []
				);
				const serverIpsArray = Array.isArray(serverIpsData)
					? serverIpsData
					: serverIpsData.data || [];
				// Normalize server IP data similar to EntityMappingsTable
				const normalizedServerIps = serverIpsArray.map((ip: any) => ({
					...ip,
					id: ip.server_ip_id?.toString() || ip.id?.toString(),
					server_ip_id: ip.server_ip_id || ip.id,
					server_id: ip.server_id, // Keep server_id to link to server
					ipAddress:
						ip.ip_address ||
						ip.ipAddress ||
						ip.client_code ||
						ip.ip ||
						ip.server_ip_id ||
						ip.id,
					client_name: ip.client_name || ip.name,
					client_code: ip.client_code || ip.ipAddress || ip.ip_address,
					name: ip.client_name || ip.name,
					code: ip.client_code || ip.ipAddress || ip.ip_address,
					nismCertNumber: ip.nismCertNumber || ip.nism_cert_number,
					nismCertFileName: ip.nismCertFileName || ip.nism_cert_file_name,
				}));
				setServerIps(normalizedServerIps);
				const usersArray = Array.isArray(usersData)
					? usersData
					: usersData.data || [];
				// Normalize user data similar to EntityMappingsTable - map username/user_id to name/code for compatibility
				const normalizedUsers = usersArray.map((user: any) => ({
					...user,
					id: user.id?.toString() || user.user_id?.toString(),
					dealer_id: user.id || user.user_id, // Keep dealer_id for backward compatibility
					user_id: user.user_id || user.id,
					server_ip_id: user.server_ip_id, // Keep server_ip_id for reference
					// Map username/user_id to name/code for UI compatibility
					name: user.username || user.name,
					code: user.user_id || user.code,
					username: user.username,
					employee: user.employee,
				}));
				setUsers(normalizedUsers);
				const mappingsArray = Array.isArray(mappingsData)
					? mappingsData
					: mappingsData.data || [];
				// Normalize mapping data for consistency
				const normalizedMappings = mappingsArray.map((mapping: any) => ({
					...mapping,
					id: mapping.id?.toString() || mapping.mapping_id?.toString(),
					dealerId:
						mapping.user_id ||
						mapping.userId ||
						mapping.dealerId ||
						mapping.dealer_id,
					dealer_id:
						mapping.user_id ||
						mapping.userId ||
						mapping.dealer_id ||
						mapping.dealerId,
					serverIpId: mapping.serverIpId || mapping.server_ip_id,
					server_ip_id: mapping.server_ip_id || mapping.serverIpId,
					brokerId: mapping.brokerId || mapping.broker_id,
					serverId: mapping.serverId || mapping.server_id,
					exchangeId: mapping.exchangeId || mapping.exchange_id,
				}));
				setEntityMappings(normalizedMappings);
				setStrategies(
					Array.isArray(strategiesData)
						? strategiesData
						: strategiesData.data || []
				);
				setStrategyTypes(
					Array.isArray(strategyTypesData)
						? strategyTypesData
						: strategyTypesData.data || []
				);
				setInstruments(
					Array.isArray(instrumentsData)
						? instrumentsData
						: instrumentsData.data || []
				);
				const processedTags = Array.isArray(tagsData)
					? tagsData
					: tagsData.data || [];
				setTags(processedTags);
			} catch (error) {
				console.error('Error fetching data:', error);
			}
		};
		fetchData();
	}, []);

	// Build hierarchical summary structure (for selected date - currently unused but kept for future use)
	const _hierarchicalSummary = useMemo<Hierarchy | null>(() => {
		if (filteredEntries.length === 0) return null;

		// Helper function to get server-IP for an entry from entity mappings
		const getServerIpForEntry = (entry: any): string | null => {
			// FIRST: Check if entry has serverIpId directly (new entries will have this)
			// API returns 'serveripid' (lowercase), form sends 'serverIpId' (camelCase)
			const directServerIpId =
				entry.serveripid || entry.serverIpId || entry.server_ip_id;
			if (directServerIpId) {
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() ===
						directServerIpId?.toString()
				);
				if (serverIp) {
					return (
						serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					);
				}
			}

			// FALLBACK: Text matching for legacy entries without IDs
			const brokerName = entry.broker || '';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || '';
			const userId = entryUserKey(entry);

			if (!brokerName || !serverNo || !userId) return null;

			// Find matching entity mapping
			const mapping = entityMappings.find((m) => {
				const mappingBroker = brokers.find(
					(b) => (b.id || b.broker_id) === (m.brokerId || m.broker_id)
				);
				const mappingServer = servers.find(
					(s) => (s.id || s.server_id) === (m.serverId || m.server_id)
				);
				const mappingUser = users.find((u) => {
					const uId = u.user_id || u.code || u.id;
					const mUserId = m.userId || m.user_id || m.dealerId || m.dealer_id;
					return uId?.toString() === mUserId?.toString();
				});

				const brokerMatch =
					mappingBroker &&
					(mappingBroker.name || mappingBroker.broker_name) === brokerName;
				const serverMatch =
					mappingServer &&
					(mappingServer.server_name ||
						mappingServer.name ||
						mappingServer.code) === serverNo;
				const userMatch =
					mappingUser && entryUserKey(entry) === entryUserKey(mappingUser);

				return brokerMatch && serverMatch && userMatch;
			});

			if (mapping) {
				const serverIpId = mapping.serverIpId || mapping.server_ip_id;
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() === serverIpId?.toString()
				);
				return serverIp
					? serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					: null;
			}

			return null;
		};

		// Structure: Broker -> Server -> Server-IP -> User
		const hierarchy: Record<
			string,
			Record<
				string,
				Record<
					string,
					Record<
						string,
						{
							entries: any[];
							entryCount: number;
							uniqueUsers: number;
							totalGrossPnl: number;
							totalNetPnl: number;
							totalCost: number;
							totalMargin: number;
						}
					>
				>
			>
		> = {};

		filteredEntries.forEach((entry) => {
			const brokerName = entry.broker || 'Unknown';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || 'Unknown';
			const serverIp = getServerIpForEntry(entry) || 'Unknown';
			const userId = entryUserKey(entry) || 'Unknown';

			// Initialize hierarchy levels
			if (!hierarchy[brokerName]) hierarchy[brokerName] = {};
			if (!hierarchy[brokerName][serverNo])
				hierarchy[brokerName][serverNo] = {};
			if (!hierarchy[brokerName][serverNo][serverIp])
				hierarchy[brokerName][serverNo][serverIp] = {};
			if (!hierarchy[brokerName][serverNo][serverIp][userId]) {
				hierarchy[brokerName][serverNo][serverIp][userId] = {
					entries: [],
					entryCount: 0,
					uniqueUsers: 0,
					totalGrossPnl: 0,
					totalNetPnl: 0,
					totalCost: 0,
					totalMargin: 0,
				};
			}

			// Add entry to user level
			hierarchy[brokerName][serverNo][serverIp][userId].entries.push(entry);
		});

		// Calculate metrics for each level (bottom-up)
		Object.keys(hierarchy).forEach((brokerName) => {
			Object.keys(hierarchy[brokerName]).forEach((serverNo) => {
				Object.keys(hierarchy[brokerName][serverNo]).forEach((serverIp) => {
					Object.keys(hierarchy[brokerName][serverNo][serverIp]).forEach(
						(userId) => {
							const userData =
								hierarchy[brokerName][serverNo][serverIp][userId];
							userData.entryCount = userData.entries.length;
							userData.uniqueUsers = 1;

							userData.totalGrossPnl = userData.entries.reduce((sum, entry) => {
								const gross =
									parseFloat(
										entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0'
									) || 0;
								return sum + gross;
							}, 0);

							userData.totalNetPnl = userData.entries.reduce(
								(sum, entry) => sum + entryNetPnl(entry),
								0
							);

							userData.totalCost = userData.entries.reduce((sum, entry) => {
								const cost = parseFloat(entry.cost || '0') || 0;
								return sum + cost;
							}, 0);

							// Margin: use unique margin per user (first entry's margin)
							const margin =
								parseFloat(
									userData.entries[0]?.marginallocated ||
										userData.entries[0]?.marginAllocated ||
										userData.entries[0]?.margin_allocated ||
										'0'
								) || 0;
							userData.totalMargin = margin;
						}
					);
				});
			});
		});

		return hierarchy;
	}, [
		filteredEntries,
		entityMappings,
		brokers,
		servers,
		serverIps,
		users,
		entryUserKey,
		entryNetPnl,
	]);
	// Keep for future “selected date” drill-down UI
	void _hierarchicalSummary;

	// Build cycle-wide hierarchical summary (for entire cycle, not just selected date)
	const cycleHierarchicalSummary = useMemo<Hierarchy | null>(() => {
		if (cycleEntries.length === 0) return null;

		// Helper function to get server-IP for an entry from entity mappings
		const getServerIpForEntry = (entry: any): string | null => {
			// FIRST: Check if entry has serverIpId directly (new entries will have this)
			// API returns 'serveripid' (lowercase), form sends 'serverIpId' (camelCase)
			const directServerIpId =
				entry.serveripid || entry.serverIpId || entry.server_ip_id;
			if (directServerIpId) {
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() ===
						directServerIpId?.toString()
				);
				if (serverIp) {
					return (
						serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					);
				}
			}

			// FALLBACK: Text matching for legacy entries without IDs
			const brokerName = entry.broker || '';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || '';
			const userId = entryUserKey(entry);

			if (!brokerName || !serverNo || !userId) return null;

			// Find matching entity mapping
			const mapping = entityMappings.find((m) => {
				const mappingBroker = brokers.find(
					(b) => (b.id || b.broker_id) === (m.brokerId || m.broker_id)
				);
				const mappingServer = servers.find(
					(s) => (s.id || s.server_id) === (m.serverId || m.server_id)
				);
				const mappingUser = users.find((u) => {
					const uId = u.user_id || u.code || u.id;
					const mUserId = m.userId || m.user_id || m.dealerId || m.dealer_id;
					return uId?.toString() === mUserId?.toString();
				});

				const brokerMatch =
					mappingBroker &&
					(mappingBroker.name || mappingBroker.broker_name) === brokerName;
				const serverMatch =
					mappingServer &&
					(mappingServer.server_name ||
						mappingServer.name ||
						mappingServer.code) === serverNo;
				const userMatch =
					mappingUser && entryUserKey(entry) === entryUserKey(mappingUser);

				return brokerMatch && serverMatch && userMatch;
			});

			if (mapping) {
				const serverIpId = mapping.serverIpId || mapping.server_ip_id;
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() === serverIpId?.toString()
				);
				return serverIp
					? serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					: null;
			}

			return null;
		};

		// Structure: Broker -> Server -> Server-IP -> User
		const hierarchy: Record<
			string,
			Record<
				string,
				Record<
					string,
					Record<
						string,
						{
							entries: any[];
							entryCount: number;
							uniqueUsers: number;
							totalGrossPnl: number;
							totalNetPnl: number;
							totalCost: number;
							totalMargin: number;
						}
					>
				>
			>
		> = {};

		cycleEntries.forEach((entry) => {
			const brokerName = entry.broker || 'Unknown';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || 'Unknown';
			const serverIp = getServerIpForEntry(entry) || 'Unknown';
			const userId = entryUserKey(entry) || 'Unknown';

			// Initialize hierarchy levels
			if (!hierarchy[brokerName]) hierarchy[brokerName] = {};
			if (!hierarchy[brokerName][serverNo])
				hierarchy[brokerName][serverNo] = {};
			if (!hierarchy[brokerName][serverNo][serverIp])
				hierarchy[brokerName][serverNo][serverIp] = {};
			if (!hierarchy[brokerName][serverNo][serverIp][userId]) {
				hierarchy[brokerName][serverNo][serverIp][userId] = {
					entries: [],
					entryCount: 0,
					uniqueUsers: 0,
					totalGrossPnl: 0,
					totalNetPnl: 0,
					totalCost: 0,
					totalMargin: 0,
				};
			}

			// Add entry to user level
			hierarchy[brokerName][serverNo][serverIp][userId].entries.push(entry);
		});

		// Calculate metrics for each level (bottom-up)
		Object.keys(hierarchy).forEach((brokerName) => {
			Object.keys(hierarchy[brokerName]).forEach((serverNo) => {
				Object.keys(hierarchy[brokerName][serverNo]).forEach((serverIp) => {
					Object.keys(hierarchy[brokerName][serverNo][serverIp]).forEach(
						(userId) => {
							const userData =
								hierarchy[brokerName][serverNo][serverIp][userId];
							userData.entryCount = userData.entries.length;
							userData.uniqueUsers = 1;

							userData.totalGrossPnl = userData.entries.reduce((sum, entry) => {
								const gross =
									parseFloat(
										entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0'
									) || 0;
								return sum + gross;
							}, 0);

							userData.totalNetPnl = userData.entries.reduce(
								(sum, entry) => sum + entryNetPnl(entry),
								0
							);

							userData.totalCost = userData.entries.reduce((sum, entry) => {
								const cost = parseFloat(entry.cost || '0') || 0;
								return sum + cost;
							}, 0);

							// Margin: use unique margin per user (first entry's margin)
							const margin =
								parseFloat(
									userData.entries[0]?.marginallocated ||
										userData.entries[0]?.marginAllocated ||
										userData.entries[0]?.margin_allocated ||
										'0'
								) || 0;
							userData.totalMargin = margin;
						}
					);
				});
			});
		});

		return hierarchy;
	}, [
		cycleEntries,
		entityMappings,
		brokers,
		servers,
		serverIps,
		users,
		entryUserKey,
		entryNetPnl,
	]);
	// Keep for potential use in future features
	void cycleHierarchicalSummary;

	// Filtered hierarchical summary based on date range
	const filteredHierarchicalSummary = useMemo<Hierarchy | null>(() => {
		if (hierarchyFilteredEntries.length === 0) return null;

		// Helper function to get server-IP for an entry from entity mappings
		const getServerIpForEntry = (entry: any): string | null => {
			// FIRST: Check if entry has serverIpId directly (new entries will have this)
			// API returns 'serveripid' (lowercase), form sends 'serverIpId' (camelCase)
			const directServerIpId =
				entry.serveripid || entry.serverIpId || entry.server_ip_id;
			if (directServerIpId) {
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() ===
						directServerIpId?.toString()
				);
				if (serverIp) {
					return (
						serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					);
				}
			}

			// FALLBACK: Text matching for legacy entries without IDs
			const brokerName = entry.broker || '';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || '';
			const userId = entryUserKey(entry);

			if (!brokerName || !serverNo || !userId) return null;

			const mapping = entityMappings.find((m) => {
				const mappingBroker = brokers.find(
					(b) => (b.id || b.broker_id) === (m.brokerId || m.broker_id)
				);
				const mappingServer = servers.find(
					(s) => (s.id || s.server_id) === (m.serverId || m.server_id)
				);
				const mappingUser = users.find((u) => {
					const uId = u.user_id || u.code || u.id;
					const mUserId = m.userId || m.user_id || m.dealerId || m.dealer_id;
					return uId?.toString() === mUserId?.toString();
				});

				const brokerMatch =
					mappingBroker &&
					(mappingBroker.name || mappingBroker.broker_name) === brokerName;
				const serverMatch =
					mappingServer &&
					(mappingServer.server_name ||
						mappingServer.name ||
						mappingServer.code) === serverNo;
				const userMatch =
					mappingUser && entryUserKey(entry) === entryUserKey(mappingUser);

				return brokerMatch && serverMatch && userMatch;
			});

			if (mapping) {
				const serverIpId = mapping.serverIpId || mapping.server_ip_id;
				const serverIp = serverIps.find(
					(ip) =>
						(ip.id || ip.server_ip_id)?.toString() === serverIpId?.toString()
				);
				return serverIp
					? serverIp.ipAddress || serverIp.client_code || serverIp.code || null
					: null;
			}

			return null;
		};

		const hierarchy: Record<
			string,
			Record<
				string,
				Record<
					string,
					Record<
						string,
						{
							entries: any[];
							entryCount: number;
							uniqueUsers: number;
							totalGrossPnl: number;
							totalNetPnl: number;
							totalCost: number;
							totalMargin: number;
						}
					>
				>
			>
		> = {};

		hierarchyFilteredEntries.forEach((entry) => {
			const brokerName = entry.broker || 'Unknown';
			const serverNo =
				entry.serverno || entry.serverNo || entry.server_no || 'Unknown';
			const serverIp = getServerIpForEntry(entry) || 'Unknown';
			const userId = entryUserKey(entry) || 'Unknown';

			if (!hierarchy[brokerName]) hierarchy[brokerName] = {};
			if (!hierarchy[brokerName][serverNo])
				hierarchy[brokerName][serverNo] = {};
			if (!hierarchy[brokerName][serverNo][serverIp])
				hierarchy[brokerName][serverNo][serverIp] = {};
			if (!hierarchy[brokerName][serverNo][serverIp][userId]) {
				hierarchy[brokerName][serverNo][serverIp][userId] = {
					entries: [],
					entryCount: 0,
					uniqueUsers: 0,
					totalGrossPnl: 0,
					totalNetPnl: 0,
					totalCost: 0,
					totalMargin: 0,
				};
			}

			const userData = hierarchy[brokerName][serverNo][serverIp][userId];
			userData.entries.push(entry);
			userData.entryCount++;
			userData.totalGrossPnl +=
				parseFloat(
					entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0'
				) || 0;
			userData.totalNetPnl += entryNetPnl(entry);
			userData.totalCost += parseFloat(entry.cost || '0') || 0;
		});

		// Calculate unique users and margins
		Object.keys(hierarchy).forEach((broker) => {
			Object.keys(hierarchy[broker]).forEach((server) => {
				Object.keys(hierarchy[broker][server]).forEach((ip) => {
					Object.entries(hierarchy[broker][server][ip]).forEach(
						([, userData]) => {
							userData.uniqueUsers = 1;
							const margin =
								parseFloat(
									userData.entries[0]?.marginallocated ||
										userData.entries[0]?.marginAllocated ||
										userData.entries[0]?.margin_allocated ||
										'0'
								) || 0;
							userData.totalMargin = margin;
						}
					);
				});
			});
		});

		return hierarchy;
	}, [
		hierarchyFilteredEntries,
		entityMappings,
		brokers,
		servers,
		serverIps,
		users,
		entryUserKey,
		entryNetPnl,
	]);

	// Strategy-wise analysis (unused - commented out for future use)
	// const strategyAnalysis = useMemo(() => { ... }, [strategyAnalysisEntries, entryUserKey, entryNetPnl]);
	// const strategyTypeAnalysis = useMemo(() => { ... }, [strategyAnalysisEntries, entryUserKey, entryNetPnl]);
	// const exchangeAnalysis = useMemo(() => { ... }, [strategyAnalysisEntries, entryUserKey, entryNetPnl]);

	// Cascading selection for hierarchical breakdown
	const [selectedHierarchyBroker, setSelectedHierarchyBroker] = useState<
		string | null
	>(null);
	const [selectedHierarchyServer, setSelectedHierarchyServer] = useState<
		string | null
	>(null);
	const [selectedHierarchyServerIp, setSelectedHierarchyServerIp] = useState<
		string | null
	>(null);

	// Expanded strategy types in table
	const [expandedStrategyTypes, setExpandedStrategyTypes] = useState<Set<string>>(
		new Set()
	);

	// Calculate strategy types and strategies PnL data
	const strategyTypesAndStrategiesData = useMemo(() => {
		if (hierarchyFilteredEntries.length === 0) return null;

		/** Trim and collapse internal whitespace so grouping matches visually identical labels */
		const normalizeLabel = (v: unknown): string =>
			String(v ?? '')
				.trim()
				.replace(/\s+/g, ' ');

		// Helper function to get strategy type name
		const getStrategyTypeName = (entry: any): string => {
			const directValue =
				entry.strategyType ||
				entry.strategy_type ||
				entry.strategyTypeName ||
				entry.strategytype ||
				'';
			
			if (directValue && directValue.trim() && directValue !== 'Unknown' && directValue !== 'null' && directValue !== 'undefined') {
				return normalizeLabel(directValue);
			}

			// Try to look up by strategy type ID
			const strategyTypeId =
				entry.strategyTypeId ||
				entry.strategy_type_id ||
				entry.strategyTypeID ||
				entry.strategytypeid ||
				entry.strategytype_id ||
				entry.strategyType_id;
			
			if (strategyTypeId) {
				const foundStrategyType = strategyTypes.find(
					(st: any) =>
						(st.id || st.strategy_type_id || st.strategyTypeId)?.toString() ===
						strategyTypeId?.toString()
				);
				if (foundStrategyType) {
					const name =
						foundStrategyType.strategytype_name ||
						foundStrategyType.name ||
						foundStrategyType.strategyTypeName ||
						foundStrategyType.strategy_type_name ||
						'';
					if (name && name.trim()) {
						return normalizeLabel(name);
					}
				}
			}

			// Try to get strategy type from strategy lookup
			const strategyName =
				entry.strategy ||
				entry.strategyName ||
				entry.strategy_name ||
				'';
			
			if (strategyName) {
				const foundStrategy = strategies.find(
					(s: any) =>
						normalizeLabel(s.strategy_name || s.name) ===
						normalizeLabel(strategyName)
				);
				if (foundStrategy) {
					const stId =
						foundStrategy.strategyTypeId ||
						foundStrategy.strategy_type_id ||
						foundStrategy.strategyType_id;
					if (stId) {
						const foundStrategyType = strategyTypes.find(
							(st: any) =>
								(st.id || st.strategy_type_id || st.strategyTypeId)?.toString() ===
								stId?.toString()
						);
						if (foundStrategyType) {
							const name =
								foundStrategyType.strategytype_name ||
								foundStrategyType.name ||
								foundStrategyType.strategyTypeName ||
								foundStrategyType.strategy_type_name ||
								'';
							if (name && name.trim()) {
								return normalizeLabel(name);
							}
						}
					}
				}
			}

			return 'Unknown';
		};

		// Helper function to get strategy name
		const getStrategyName = (entry: any): string => {
			const raw =
				entry.strategy ||
				entry.strategyName ||
				entry.strategy_name ||
				'';
			const n = normalizeLabel(raw);
			return n || 'Unknown';
		};

		// Group by strategy type and strategy
		const dataMap: Record<
			string,
			{
				netPnl: number;
				grossPnl: number;
				cost: number;
				margin: number;
				entryCount: number;
				strategies: Record<
					string,
					{
						netPnl: number;
						grossPnl: number;
						cost: number;
						margin: number;
						entryCount: number;
					}
				>;
			}
		> = {};

		hierarchyFilteredEntries.forEach((entry) => {
			const strategyType = getStrategyTypeName(entry);
			const strategy = getStrategyName(entry);
			const netPnl = entryNetPnl(entry);
			const grossPnl =
				parseFloat(
					entry.grosspnl || entry.grossPnl || entry.gross_pnl || '0'
				) || 0;
			const cost = parseFloat(entry.cost || '0') || 0;
			const margin =
				parseFloat(
					entry.marginallocated ||
						entry.marginAllocated ||
						entry.margin_allocated ||
						'0'
				) || 0;

			if (!dataMap[strategyType]) {
				dataMap[strategyType] = {
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					margin: 0,
					entryCount: 0,
					strategies: {},
				};
			}

			dataMap[strategyType].netPnl += netPnl;
			dataMap[strategyType].grossPnl += grossPnl;
			dataMap[strategyType].cost += cost;
			dataMap[strategyType].margin += margin;
			dataMap[strategyType].entryCount += 1;

			if (!dataMap[strategyType].strategies[strategy]) {
				dataMap[strategyType].strategies[strategy] = {
					netPnl: 0,
					grossPnl: 0,
					cost: 0,
					margin: 0,
					entryCount: 0,
				};
			}

			dataMap[strategyType].strategies[strategy].netPnl += netPnl;
			dataMap[strategyType].strategies[strategy].grossPnl += grossPnl;
			dataMap[strategyType].strategies[strategy].cost += cost;
			dataMap[strategyType].strategies[strategy].margin += margin;
			dataMap[strategyType].strategies[strategy].entryCount += 1;
		});

		// Convert to array format
		const result = Object.entries(dataMap)
			.map(([strategyType, data]) => {
				const pnlPercentage =
					data.margin > 0 ? (data.netPnl / data.margin) * 100 : 0;

				const strategiesArray = Object.entries(data.strategies)
					.map(([strategyName, strategyData]) => {
						const strategyPnlPercentage =
							strategyData.margin > 0
								? (strategyData.netPnl / strategyData.margin) * 100
								: 0;

						return {
							strategyName,
							netPnl: strategyData.netPnl,
							grossPnl: strategyData.grossPnl,
							cost: strategyData.cost,
							margin: strategyData.margin,
							entryCount: strategyData.entryCount,
							pnlPercentage: strategyPnlPercentage,
						};
					})
					.sort((a, b) => b.netPnl - a.netPnl);

				return {
					strategyType,
					netPnl: data.netPnl,
					grossPnl: data.grossPnl,
					cost: data.cost,
					margin: data.margin,
					entryCount: data.entryCount,
					pnlPercentage,
					strategies: strategiesArray,
				};
			})
			.sort((a, b) => b.netPnl - a.netPnl);

		return result;
	}, [hierarchyFilteredEntries, entryNetPnl, strategyTypes, strategies]);

	// Strategy wise hierarchical selections
	// const [selectedStrategyWise, setSelectedStrategyWise] = useState<
	// 	string | null
	// >(null);
	// const [selectedStrategyWiseServer, setSelectedStrategyWiseServer] = useState<
	// 	string | null
	// >(null);
	// const [selectedStrategyWiseClientCode, setSelectedStrategyWiseClientCode] =
	// 	useState<string | null>(null);

	const aggregateUsers = (
		usersMap: Record<string, HierarchyUserNode>
	): {
		entryCount: number;
		userCount: number;
		gross: number;
		net: number;
		cost: number;
		margin: number;
	} => {
		const values = Object.values(usersMap);
		return {
			entryCount: values.reduce((s, u) => s + u.entryCount, 0),
			userCount: values.length,
			gross: values.reduce((s, u) => s + u.totalGrossPnl, 0),
			net: values.reduce((s, u) => s + u.totalNetPnl, 0),
			cost: values.reduce((s, u) => s + u.totalCost, 0),
			margin: values.reduce((s, u) => s + u.totalMargin, 0),
		};
	};

	const aggregateServerIps = (
		serverIpsMap: Record<string, Record<string, HierarchyUserNode>>
	) => {
		return Object.entries(serverIpsMap).map(([serverIp, users]) => ({
			serverIp,
			...aggregateUsers(users),
		}));
	};

	const aggregateServers = (
		serversMap: Record<
			string,
			Record<string, Record<string, HierarchyUserNode>>
		>
	) => {
		return Object.entries(serversMap).map(([serverNo, serverIps]) => {
			const ipAgg = aggregateServerIps(serverIps);
			return {
				serverNo,
				entryCount: ipAgg.reduce((s, ip) => s + ip.entryCount, 0),
				userCount: ipAgg.reduce((s, ip) => s + ip.userCount, 0),
				gross: ipAgg.reduce((s, ip) => s + ip.gross, 0),
				net: ipAgg.reduce((s, ip) => s + ip.net, 0),
				cost: ipAgg.reduce((s, ip) => s + ip.cost, 0),
				margin: ipAgg.reduce((s, ip) => s + ip.margin, 0),
				serverIps: ipAgg,
			};
		});
	};

	// Cascading filters
	useEffect(() => {
		if (formData.broker) {
			const selectedBroker = brokers.find(
				(b) => (b.name || b.broker_name) === formData.broker
			);
			if (selectedBroker) {
				const brokerId = selectedBroker.broker_id || selectedBroker.id;
				const filtered = servers.filter(
					(s) => (s.broker_id || s.brokerId) === brokerId
				);
				setFilteredServers(filtered);
			} else {
				setFilteredServers([]);
			}
		} else {
			setFilteredServers([]);
		}
	}, [formData.broker, brokers, servers]);

	useEffect(() => {
		if (formData.serverNo) {
			const selectedServer = filteredServers.find(
				(s) => (s.server_name || s.name || s.code) === formData.serverNo
			);
			if (selectedServer) {
				const serverId = selectedServer.server_id || selectedServer.id;
				// Filter server IPs by server_id (matching the API response structure)
				const filtered = serverIps.filter(
					(ip) =>
						ip.server_id === serverId ||
						(ip.serverId && ip.serverId === serverId)
				);
				setFilteredServerIps(filtered);
			} else {
				setFilteredServerIps([]);
			}
		} else {
			setFilteredServerIps([]);
		}
	}, [formData.serverNo, filteredServers, serverIps]);

	useEffect(() => {
		if (formData.serverIp) {
			const selectedServerIp = filteredServerIps.find(
				(ip) =>
					ip.ipAddress === formData.serverIp ||
					ip.client_code === formData.serverIp ||
					ip.code === formData.serverIp
			);

			if (selectedServerIp) {
				const serverIpId = selectedServerIp.id || selectedServerIp.server_ip_id;

				// Filter users exactly like CombinationsTreeView:
				// 1. Find all users/dealers with matching server_ip_id
				const matchingUsers = users.filter((user) => {
					const userServerIpId = user.server_ip_id?.toString();
					const selectedId = serverIpId?.toString();
					return userServerIpId === selectedId;
				});

				// 2. For each user, find if there's a mapping for it (and only show mapped users)
				const filtered = matchingUsers
					.map((user) => {
						// Find mapping for this user in the selected server IP
						const userIdToMatch = (
							user.dealer_id ||
							user.id ||
							user.user_id
						)?.toString();
						const serverIpIdToMatch = serverIpId?.toString();

						const mapping = entityMappings.find((m) => {
							const mappingUserId = (
								m.dealerId ||
								m.dealer_id ||
								m.userId ||
								m.user_id
							)?.toString();
							const mappingServerIpId = (
								m.serverIpId || m.server_ip_id
							)?.toString();
							return (
								mappingUserId === userIdToMatch &&
								mappingServerIpId === serverIpIdToMatch
							);
						});

						// Only include users with active mappings
						if (!mapping) return null;

						return user;
					})
					.filter(Boolean);

				setFilteredUsers(filtered);
			} else {
				setFilteredUsers([]);
			}
		} else {
			setFilteredUsers([]);
		}
	}, [formData.serverIp, filteredServerIps, users, entityMappings]);

	// Memoize date keys to prevent unnecessary refetches
	const cycleStartKey = useMemo(() => dateKeyLocal(cycleStart), [cycleStart]);
	const cycleEndKey = useMemo(() => dateKeyLocal(cycleEnd), [cycleEnd]);

	// Fetch data entries function
	const fetchDataEntries = useCallback(async () => {
		setLoadingEntries(true);
		try {
			// Build URL with query parameters
			const url = new URL(DATA_ENTRY_API);
			url.searchParams.append('startDate', cycleStartKey);
			url.searchParams.append('endDate', cycleEndKey);

			console.log('🔍 Fetching entries for:', {
				cycleStart: cycleStartKey,
				cycleEnd: cycleEndKey,
				currentMonth: currentMonth.toISOString(),
				url: url.toString(),
			});

			const response = await fetch(url.toString());
			if (!response.ok) {
				throw new Error(`Failed to fetch data entries: ${response.statusText}`);
			}
			const data = await response.json();
			console.log('✅ Fetched entries:', data);

			// Extract data entries
			setDataEntries(Array.isArray(data) ? data : data.data || []);

			// Extract percentage analytics and summary if available
			if (data && typeof data === 'object' && !Array.isArray(data)) {
				setDailyPnlPercentage(data.daily_pnl_percentage || []);
				// Store complete response summary from API
				setResponseSummary({
					total_records: data.total_records || 0,
					net_pnl: data.net_pnl || 0,
					total_grosspnl: data.total_grosspnl || 0,
					total_cost: data.total_cost || 0,
					margin_used: data.margin_used || 0,
					trading_days: data.trading_days || 0,
					win_rate: data.win_rate || 0,
					win_days: data.win_days || 0,
					lose_days: data.lose_days || 0,
					lose_rate: data.lose_rate || 0,
					active_users: data.active_users || 0,
					avg_pnl_per_day: data.avg_pnl_per_day || 0,
					max_margin: data.max_margin || 0,

				});
				// setBrokerWisePercentage(data.broker_wise_percentage || []);
				// setStrategyWisePercentage(data.strategy_wise_percentage || []);
				// setWeeklyPnlPercentage(data.weekly_pnl_percentage || []);
				// setMonthlyPnlPercentage(data.monthly_pnl_percentage || []);
			} else {
				setResponseSummary(null);
			}
		} catch (error) {
			console.error('Error fetching data entries:', error);
		} finally {
			setLoadingEntries(false);
		}
	}, [cycleStartKey, cycleEndKey, currentMonth]);

	// Fetch hierarchical breakdown data from API
	const fetchHierarchicalData = useCallback(async () => {
		if (!hierarchyStartDate || !hierarchyEndDate) return;

		setLoadingHierarchicalData(true);
		try {
			const url = new URL(`${DATA_ENTRY_API}/hierarchical`);
			url.searchParams.append('startDate', hierarchyStartDate);
			url.searchParams.append('endDate', hierarchyEndDate);

			const response = await fetch(url.toString());
			if (!response.ok) {
				throw new Error(
					`Failed to fetch hierarchical data: ${response.statusText}`
				);
			}
			const data = await response.json();
			setHierarchicalApiData(data);
		} catch (error) {
			console.error('Error fetching hierarchical data:', error);
			setHierarchicalApiData(null);
		} finally {
			setLoadingHierarchicalData(false);
		}
	}, [hierarchyStartDate, hierarchyEndDate]);

	// Fetch hierarchical data when date range changes
	useEffect(() => {
		if (hierarchyStartDate && hierarchyEndDate) {
			fetchHierarchicalData();
		}
	}, [hierarchyStartDate, hierarchyEndDate, fetchHierarchicalData]);

	// Fetch data entries
	useEffect(() => {
		fetchDataEntries();
	}, [fetchDataEntries]);

	// Auto-calculate Net PnL
	useEffect(() => {
		const gross = parseFloat(formData.grossPnl) || 0;
		const cost = parseFloat(formData.cost) || 0;
		const net = gross - cost;
		setFormData((prev) => ({ ...prev, netPnl: net.toFixed(2) }));
	}, [formData.grossPnl, formData.cost]);

	const handleDelete = async (id: string) => {
		if (!confirm('Are you sure you want to delete this data entry?')) return;
		try {
			const response = await fetch(`${DATA_ENTRY_API}/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Failed to delete data entry: ${response.statusText}`);
			}
			alert('Data entry deleted successfully!');
			fetchDataEntries();
		} catch (error) {
			console.error('Error deleting data entry:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to delete data entry'
			);
		}
	};

	const handleEdit = (entry: any) => {
		setEditingEntryId(entry.id);
		// Populate form with entry data (including entity mapping IDs if available)
		setFormData({
			broker: entry.broker || '',
			serverNo: entry.serverNo || entry.server_no || entry.serverno || '',
			market: entry.market || '',
			serverIp: entry.serverIp || entry.server_ip || entry.serverip || '',
			userId: entry.userId || entry.user_id || entry.userid || '',
			strategy: entry.strategy || '',
			strategyType:
				entry.strategyType || entry.strategy_type || entry.strategytype || '',
			marginAllocated:
				entry.marginAllocated ||
				entry.margin_allocated ||
				entry.marginallocated ||
				'',
			counter: entry.counter || entry.counter_value || '',
			instrument: entry.instrument || '',
			tags: Array.isArray(entry.tags)
				? entry.tags
				: [entry.tag, entry.tag2].filter(Boolean) || [],
			date: entry.date || new Date().toISOString().split('T')[0],
			high: entry.high || '',
			low: entry.low || '',
			dte: entry.dte || '',
			turnover: entry.turnover || '',
			grossPnl: entry.grossPnl || entry.gross_pnl || entry.grosspnl || '',
			cost: entry.cost || '',
			netPnl: entry.netPnl || entry.netpnl || entry.net_pnl || '',
			backtestPnl:
				entry.backtestPnl || entry.backtest_pnl || entry.backtestpnl || '',
			comments: entry.comments || '',
			screenshot: null,
			csvFile: null,
			// Entity mapping IDs
			brokerId: entry.brokerId || entry.broker_id || entry.brokerid || '',
			serverId: entry.serverId || entry.server_id || entry.serverid || '',
			serverIpId:
				entry.serverIpId || entry.server_ip_id || entry.serveripid || '',
			dealerId: entry.dealerId || entry.dealer_id || entry.dealerid || '',
			entityMappingId:
				entry.entityMappingId ||
				entry.entity_mapping_id ||
				entry.entitymappingid ||
				'',
		});
		setShowModal(true);
	};

	const handleView = async (id: string) => {
		try {
			const response = await fetch(`${DATA_ENTRY_API}/${id}`);
			if (!response.ok) {
				throw new Error(`Failed to fetch data entry: ${response.statusText}`);
			}
			const data = await response.json();
			setViewingEntry(data);
		} catch (error) {
			console.error('Error fetching data entry:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to fetch data entry'
			);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSubmitting(true);
		try {
			const formDataToSend = new FormData();
			Object.keys(formData).forEach((key) => {
				const value = (formData as any)[key];
				if (key === 'screenshot' || key === 'csvFile') {
					if (value) {
						formDataToSend.append(key, value);
					}
				} else if (key === 'tags') {
					if (Array.isArray(value) && value.length > 0) {
						formDataToSend.append('tags', JSON.stringify(value));
					}
				} else if (value !== null && value !== '') {
					formDataToSend.append(key, value);
				}
			});

			const url = editingEntryId
				? `${DATA_ENTRY_API}/${editingEntryId}`
				: DATA_ENTRY_API;
			const method = editingEntryId ? 'PUT' : 'POST';

			const response = await fetch(url, {
				method,
				body: formDataToSend,
			});

			if (!response.ok) {
				throw new Error(
					`Failed to ${editingEntryId ? 'update' : 'create'} data entry: ${
						response.statusText
					}`
				);
			}

			alert(
				`Data entry ${editingEntryId ? 'updated' : 'created'} successfully!`
			);
			setShowModal(false);
			setEditingEntryId(null);
			setFormData({
				broker: '',
				serverNo: '',
				market: '',
				serverIp: '',
				userId: '',
				strategy: '',
				strategyType: '',
				marginAllocated: '10000000',
				counter: '',
				instrument: '',
				tags: [],
				date: new Date().toISOString().split('T')[0],
				high: '',
				low: '',
				dte: '',
				turnover: '',
				grossPnl: '',
				cost: '',
				netPnl: '',
				backtestPnl: '',
				comments: '',
				screenshot: null,
				csvFile: null,
				// Reset entity mapping IDs
				brokerId: '',
				serverId: '',
				serverIpId: '',
				dealerId: '',
				entityMappingId: '',
			});
			fetchDataEntries();
		} catch (error) {
			console.error('Error submitting form:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to create data entry'
			);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className='p-3 md:p-4 space-y-4'>
			{/* Header */}
			<div className='bg-white rounded-lg shadow-sm border border-gray-100 mb-2 p-3'>
				<div className='flex items-center justify-between'>
					<div className='flex items-center gap-2'>
						<div className='flex items-center justify-center w-7 h-7 rounded-full bg-gray-900 text-white text-xs font-semibold'>
							<CalendarDays className='w-3.5 h-3.5' />
						</div>
						<div>
							<h1 className='text-sm font-semibold text-gray-900'>
								Data Entry (dev)
							</h1>
						</div>
					</div>
					<button
						onClick={() => {
							setEditingEntryId(null);
							setFormData({
								broker: '',
								serverNo: '',
								market: '',
								serverIp: '',
								userId: '',
								strategy: '',
								strategyType: '',
								marginAllocated: '10000000',
								counter: '',
								instrument: '',
								tags: [],
								date: new Date().toISOString().split('T')[0],
								high: '',
								low: '',
								dte: '',
								turnover: '',
								grossPnl: '',
								cost: '',
								netPnl: '',
								backtestPnl: '',
								comments: '',
								screenshot: null,
								csvFile: null,
								// Reset entity mapping IDs
								brokerId: '',
								serverId: '',
								serverIpId: '',
								dealerId: '',
								entityMappingId: '',
							});
							setShowModal(true);
						}}
						className='bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gray-800 transition-colors flex items-center gap-1.5 shadow-sm'
					>
						<Plus className='w-3 h-3' />
						Add Entry
					</button>
				</div>
			</div>

			{/* Cycle Summary Card */}
			{getCycleSummary && (
				<div className='mb-4 bg-gradient-to-r from-blue-50 to-green-50 border border-gray-200 rounded-lg p-3'>
					<div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2'>
						{/* Net PNL */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Net P&L
							</div>
							<div
								className={`text-base font-bold ${
									getCycleSummary.totalNetPnl >= 0
										? 'text-green-600'
										: 'text-red-600'
								}`}
							>
								₹
								{Math.abs(getCycleSummary.totalNetPnl).toLocaleString('en-IN', {
									maximumFractionDigits: 0,
								})}
								{getCycleSummary.totalNetPnl >= 0 ? '+' : '-'}
							</div>
						</div>

						{/* Gross PNL */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Gross P&L
							</div>
							<div className='text-base font-bold text-gray-900'>
								₹
								{Math.abs(getCycleSummary.total_grosspnl).toLocaleString(
									'en-IN',
									{
										minimumFractionDigits: 2,
										maximumFractionDigits: 2,
									}
								)}
							</div>
						</div>

						{/* Cost */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Total Cost
							</div>
							<div className='text-base font-bold text-gray-900'>
								₹
								{getCycleSummary.totalCost.toLocaleString('en-IN', {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}
							</div>
						</div>

						{/* Margin */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Margin Used
							</div>
							<div className='text-base font-bold text-blue-600'>
								₹{(() => {
									const value = getCycleSummary.max_margin / 10000000;
									return value % 1 === 0 ? value.toString() : value.toFixed(2);
								})()}Cr
							</div>
						</div>

						{/* Trading Days */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Trading Days
							</div>
							<div className='text-base font-bold text-purple-600'>
								{getCycleSummary.tradingDays}
							</div>
						</div>

						{/* Win Rate */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Win Rate
							</div>
							<div className='text-base font-bold text-green-600'>
								{getCycleSummary.winRate.toFixed(1)}%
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
								{getCycleSummary.profitableDays}
							</div>
						</div>

						{/* Lose Days */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Lose Days
							</div>
							<div className='text-base font-bold text-red-600'>
								{getCycleSummary.loseDays}
							</div>
						</div>

						{/* Lose Rate */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Lose Rate
							</div>
							<div className='text-base font-bold text-red-600'>
								{getCycleSummary.loseRate.toFixed(1)}%
							</div>
						</div>

						{/* Total Entries */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Total Entries
							</div>
							<div className='text-base font-bold text-gray-900'>
								{getCycleSummary.totalEntries}
							</div>
						</div>

						{/* Active Users */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Active Users
							</div>
							<div className='text-base font-bold text-blue-600'>
								{getCycleSummary.uniqueUsers}
							</div>
						</div>

						{/* Avg P&L per Day */}
						<div className='bg-white rounded-lg p-2 shadow-sm'>
							<div className='text-[9px] text-gray-500 uppercase font-medium mb-0.5'>
								Avg P&L/Day
							</div>
							<div
								className={`text-base font-bold ${
									getCycleSummary.avgPnlPerDay >= 0
										? 'text-green-600'
										: 'text-red-600'
								}`}
							>
								₹
								{Math.abs(getCycleSummary.avgPnlPerDay).toLocaleString(
									'en-IN',
									{
										minimumFractionDigits: 2,
										maximumFractionDigits: 2,
									}
								)}
								{getCycleSummary.avgPnlPerDay >= 0 ? '+' : '-'}
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Calendar */}
			<div
				ref={calendarRef}
				className='bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-3'
			>
				<div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-2'>
					<div className='flex items-center gap-3'>
						<button
							type='button'
							onClick={() => {
								const prev = new Date(currentMonth);
								prev.setMonth(prev.getMonth() - 1);
								setCurrentMonth(prev);
							}}
							className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							title='Previous month'
						>
							<ChevronLeft className='w-4 h-4 text-gray-600' />
						</button>
						<button
							type='button'
							onClick={(e) => {
								e.stopPropagation();
								// Reset to full cycle analytics
								const { startDate, endDate } =
									getExpiryCycleDates(currentMonth);
								const startStr = startDate.toISOString().split('T')[0];
								const endStr = endDate.toISOString().split('T')[0];

								// Reset all selections and date ranges
								setSelectedDateKey(dateKeyLocal(new Date()));
								setHierarchyStartDate(startStr);
								setHierarchyEndDate(endStr);
								isDateSelected.current = false;

								// Reset hierarchy selections
								setSelectedHierarchyBroker(null);
								setSelectedHierarchyServer(null);
								setSelectedHierarchyServerIp(null);

								// Close any open popup
								setHoveredPopup(null);
							}}
							className='cursor-pointer hover:bg-blue-50 hover:text-blue-600 px-3 py-1 rounded transition-all'
							title='Click to view full month analytics'
						>
							<h2 className='text-sm font-semibold text-gray-900 hover:underline'>
								{currentMonth.toLocaleDateString('en-US', {
									month: 'long',
									year: 'numeric',
								})}
							</h2>
						</button>
						<button
							type='button'
							onClick={() => {
								const next = new Date(currentMonth);
								next.setMonth(next.getMonth() + 1);
								setCurrentMonth(next);
							}}
							className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							title='Next month'
						>
							<ChevronRight className='w-4 h-4 text-gray-600' />
						</button>
					</div>
					{/* Analytics Filters Section */}
					<div className='flex flex-col sm:flex-row sm:items-center gap-2 text-left sm:text-right sm:justify-end w-full'>
						<div className='flex flex-col gap-2 w-full sm:flex-row sm:flex-nowrap sm:w-full'>
  <MultiSelectDropdown
    label='Broker'
    allLabel='All Brokers'
    options={brokerOptions}
    selected={calendarBrokerFilter}
    setSelected={setCalendarBrokerFilter}
    minWidthClass='w-full sm:min-w-[140px]'
  />
  <MultiSelectDropdown
    label='Strategy Type'
    allLabel='All Strategy Types'
    options={strategyTypeOptions}
    selected={calendarStrategyTypeFilter}
    setSelected={setCalendarStrategyTypeFilter}
    minWidthClass='w-full sm:min-w-[150px]'
  />
  <MultiSelectDropdown
    label='Strategy'
    allLabel='All Strategies'
    options={strategyOptions}
    selected={calendarStrategyFilter}
    setSelected={setCalendarStrategyFilter}
    minWidthClass='w-full sm:min-w-[140px]'
  />
  <MultiSelectDropdown
    label='Exchange'
    allLabel='All Exchanges'
    options={exchangeOptions}
    selected={calendarExchangeFilter}
    setSelected={setCalendarExchangeFilter}
    minWidthClass='w-full sm:min-w-[130px]'
  />
</div>
					
						<button
							type='button'
							onClick={async () => {
								// Use the calendar grid ref to capture the full calendar
								const elementToCapture = calendarGridRef.current;
								if (!elementToCapture) return;

								setCapturingScreenshot(true);
								try {
									// Find the scrollable parent and scroll to top-left
									const scrollableParent =
										elementToCapture.closest('.overflow-x-auto');
									const originalScrollLeft = scrollableParent?.scrollLeft || 0;
									const originalScrollTop = scrollableParent?.scrollTop || 0;

									// Scroll to beginning to ensure full content is visible for capture
									if (scrollableParent) {
										scrollableParent.scrollLeft = 0;
										scrollableParent.scrollTop = 0;
									}

									// Wait a bit for scroll to complete
									await new Promise((resolve) => setTimeout(resolve, 100));

									// Temporarily remove overflow to capture full content
									const parent = scrollableParent as HTMLElement;
									const originalOverflow = parent?.style.overflow || '';
									const originalOverflowX = parent?.style.overflowX || '';
									if (parent) {
										parent.style.overflow = 'visible';
										parent.style.overflowX = 'visible';
									}

									const canvas = await html2canvas(elementToCapture, {
										backgroundColor: '#ffffff',
										scale: 2,
										useCORS: true,
										logging: false,
										width: elementToCapture.scrollWidth,
										height: elementToCapture.scrollHeight,
									});

									// Restore original styles and scroll position
									if (parent) {
										parent.style.overflow = originalOverflow;
										parent.style.overflowX = originalOverflowX;
										parent.scrollLeft = originalScrollLeft;
										parent.scrollTop = originalScrollTop;
									}

									const dataUrl = canvas.toDataURL('image/png');
									const link = document.createElement('a');
									const dateStr = currentMonth.toLocaleDateString('en-US', {
										month: 'long',
										year: 'numeric',
									});
									link.download = `calendar-${dateStr.replace(
										/\s+/g,
										'-'
									)}.png`;
									link.href = dataUrl;
									link.click();
								} catch (error) {
									console.error('Error capturing screenshot:', error);
									alert('Failed to capture screenshot. Please try again.');
								} finally {
									setCapturingScreenshot(false);
								}
							}}
							disabled={capturingScreenshot}
							className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 text-white text-xs font-medium rounded-lg hover:bg-gray-900 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed'
							title='Download calendar screenshot'
						>
							<Camera className='w-3.5 h-3.5' />
							{capturingScreenshot ? 'Capturing...' : 'Snap'}
					</button>
				</div>
				</div>

			

				{/* Calendar grid */}
				<div className='mt-1 -mx-2 sm:mx-0 overflow-x-auto overflow-y-visible'>
					<div className='px-2 sm:px-0'>
						<div
							ref={calendarGridRef}
							className='grid grid-cols-8 gap-0.5 min-w-[640px]'
						>
							{/* Day headers (match main calendar) */}
							{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Weekly'].map(
								(day) => (
									<div
										key={day}
										className='text-center text-[10px] font-medium text-gray-500 py-1'
									>
										{day}
									</div>
								)
							)}

							{/* Weeks */}
							{cycleWeeks.map((week, weekIndex) => {
								const ws = weekSummary(week);
								return (
									<div
										key={`w-${weekIndex}`}
										className='contents'
									>
										{week.map((day, idx) => {
											if (!day) {
												return (
													<div
														key={`e-${weekIndex}-${idx}`}
														className='h-12'
													/>
												);
											}

											const key = toDateKey(day);
											const summary = summariesFromEntries[key];
											console.log('summary',summary);		
											const isSelected = selectedDateKey === key;
											const isStart = sameDay(day, cycleStart);
											const isExpiry = sameDay(day, cycleEnd);
												

											const bgClass = isSelected
												? 'bg-gray-900 text-white'
												: isExpiry
												? 'bg-orange-100 text-orange-900 font-bold border-2 border-orange-400 ring-2 ring-orange-200'
												: summary
												? 'bg-green-50 text-green-900 hover:bg-green-100 border border-green-200'
												: 'hover:bg-gray-100 text-gray-700';

											const dotColor =
												summary && summary.netPnl < 0
													? 'bg-red-500'
													: 'bg-green-500';

											return (
												<button
													type='button'
													key={`d-${weekIndex}-${idx}`}
													onClick={(e) => {
														// Select date immediately on any click
														setSelectedDateKey(key);
														// Update hierarchy date range to this specific date
														setHierarchyStartDate(key);
														setHierarchyEndDate(key);
														isDateSelected.current = true;
														
														// On mobile, also show/toggle popup for visual feedback
														if (summary && window.innerWidth < 768) {
															if (hoveredPopup?.key === `popup-${weekIndex}-${idx}`) {
																// If popup already showing, hide it
																setHoveredPopup(null);
															} else {
																// Show popup on mobile
																const rect =
																	e.currentTarget.getBoundingClientRect();
																setHoveredPopup({
																	key: `popup-${weekIndex}-${idx}`,
																	position: {
																		top: rect.top - 8,
																		left: rect.left + rect.width / 2,
																	},
																	summary,
																	day,
																});
															}
														} else {
															// On desktop, hide popup after selection
															setHoveredPopup(null);
														}
													}}
													onMouseEnter={(e) => {
														// Desktop hover behavior
														if (summary && window.innerWidth >= 768) {
															// Clear any pending timeout immediately
															if (popupTimeoutRef.current) {
																clearTimeout(popupTimeoutRef.current);
																popupTimeoutRef.current = null;
															}
															const rect =
																e.currentTarget.getBoundingClientRect();
															setHoveredPopup({
																key: `popup-${weekIndex}-${idx}`,
																position: {
																	top: rect.top - 8,
																	left: rect.left + rect.width / 2,
																},
																summary,
																day,
															});
														}
													}}
													onMouseLeave={() => {
														// Desktop hover behavior - Add delay before hiding popup
														if (window.innerWidth >= 768) {
															popupTimeoutRef.current = window.setTimeout(
																() => {
																	setHoveredPopup(null);
																},
																300
															) as unknown as number;
														}
													}}
													className={`group h-12 text-[10px] rounded transition-all relative p-0.5 flex flex-col items-center justify-center hover:z-10 ${bgClass} ${
														summary ? 'cursor-pointer' : ''
													}`}
												>
													{/* START badge */}
													{isStart && (
														<span className='absolute top-0 left-0 text-[6px] bg-gradient-to-r from-green-500 to-green-600 text-white px-1 py-0.5 rounded-br font-bold shadow-sm'>
															START
														</span>
													)}

													{/* END badge on expiry */}
													{isExpiry && (
														<span className='absolute top-0 right-0 text-[6px] bg-gradient-to-r from-red-500 to-red-600 text-white px-1 py-0.5 rounded-bl font-bold shadow-sm'>
															END
														</span>
													)}

													{/* Dot indicator */}
													{summary && (
														<span
															className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${dotColor}`}
														/>
													)}

													<div className='font-medium text-[11px]'>
														{day.getDate()}
														{isExpiry && (
															<span
																className={`block text-[7px] font-bold ${
																	isSelected
																		? 'text-orange-200'
																		: 'text-orange-600'
																}`}
															>
																EXPIRY
															</span>
														)}
													</div>

													{summary && (
														<>
															{(() => {
																// Get allocated margin and efficiency from daily P&L percentage data
																const dateStr = toDateKey(day);
																const dayData = filteredDailyPnlPercentage.find(
																	(d) => d.date === dateStr
																);
																const allocatedMarginCr = dayData?.total_margin_allocated 
																	? (() => {
																		const value = dayData.total_margin_allocated / 10000000;
																		return value % 1 === 0 ? value.toString() : value.toFixed(2);
																	})()
																	: '0';
																
																return (
																	<>
																		<div className='flex items-center gap-1 justify-center flex-wrap'>
																			<div
																				className={`text-[9px] font-semibold ${
																					isSelected
																						? summary.netPnl < 0
																							? 'text-red-200'
																							: 'text-green-200'
																						: summary.netPnl < 0
																						? 'text-red-600'
																						: 'text-green-700'
																				}`}
																			>
																				₹
																				{Math.abs(summary.netPnl).toLocaleString(
																					'en-IN',
																					{
																						maximumFractionDigits: 0,
																					}
																				)}
																			</div>
																			<div className='text-[7px] text-gray-600 font-semibold'>
																				/ {allocatedMarginCr}Cr
																			</div>
																		</div>
																		{dayData &&
																			dayData.pnl_percentage !== undefined &&
																			dayData.pnl_percentage !== null && (
																				<div
																					className={`text-[8px] font-medium ${
																						isSelected
																							? dayData.pnl_percentage >= 0
																								? 'text-green-200'
																								: 'text-red-200'
																							: dayData.pnl_percentage >= 0
																							? 'text-green-600'
																							: 'text-red-600'
																					}`}
																				>
																					({dayData.pnl_percentage >= 0 ? '+' : ''}
																					{dayData.pnl_percentage.toFixed(2)}%)
																				</div>
																			)}
																	</>
																);
															})()}
														</>
													)}
												</button>
											);
										})}

										{/* Weekly Analysis column (beside Sat) */}
										<div className='h-12 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-1'>
											<div className='text-[8px] text-gray-500 uppercase font-medium'>
												W{weekIndex + 1}
											</div>
											<div
												className={`text-[9px] font-semibold ${
													ws.net < 0 ? 'text-red-600' : 'text-green-700'
												}`}
											>
												₹
												{Math.abs(ws.net).toLocaleString('en-IN', {
													maximumFractionDigits: 0,
												})}
												{ws.net >= 0 ? '+' : '-'}
											</div>
											{(() => {
												// Calculate sum of efficiency percentage for the week from daily data
												const validDates = week.filter((d) => d !== null);
												if (validDates.length === 0) return null;

												const dailyEfficiencies: number[] = [];
												validDates.forEach((date) => {
													const dateStr =
														date instanceof Date
															? date.toISOString().split('T')[0]
															: '';
													const dayData = filteredDailyPnlPercentage.find(
														(d) => d.date === dateStr
													);
													if (
														dayData &&
														dayData.pnl_percentage !== undefined &&
														dayData.pnl_percentage !== null
													) {
														dailyEfficiencies.push(dayData.pnl_percentage);
													}
												});

												if (dailyEfficiencies.length > 0) {
													const sumEfficiency = dailyEfficiencies.reduce(
														(a, b) => a + b,
														0
													);
													return (
														<div
															className={`text-[7px] font-medium mt-0.5 ${
																sumEfficiency >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															{sumEfficiency >= 0 ? '+' : ''}
															{sumEfficiency.toFixed(2)}%
														</div>
													);
												}
												return null;
											})()}
										</div>
									</div>
								);
							})}

							{/* Day-wise Summary Row */}
							<div className='contents'>
								{/* Sunday */}
								{(() => {
									const weekdayIndex = 0; // 0=Sun
									const total = dayWiseSummary[weekdayIndex] || 0;
									const weekdayEfficiency = (() => {
										const weekdayDays = filteredDailyPnlPercentage.filter(
											(day) => {
												const date = new Date(day.date + 'T00:00:00');
												const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon, 2=Tue, etc.
												return dayOfWeek === weekdayIndex;
											}
										);
										if (weekdayDays.length === 0) return null;
										const sumPct = weekdayDays.reduce(
											(sum, day) => sum + (day.pnl_percentage || 0),
											0
										);
										return sumPct;
									})();
									return (
										<div className='h-11 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-2 py-1'>
											<div className='text-[8px] text-gray-500 uppercase font-medium mb-0.5'>
												Sun
											</div>
											<div
												className={`text-[9px] font-semibold ${
													total < 0
														? 'text-red-600'
														: total > 0
														? 'text-green-700'
														: 'text-gray-500'
												}`}
											>
												{total !== 0 ? (
													<>
														₹
														{Math.abs(total).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}
														{total >= 0 ? '+' : '-'}
													</>
												) : (
													<span className='text-gray-400'>—</span>
												)}
											</div>
											{weekdayEfficiency !== null && (
												<div
													className={`text-[7px] font-medium mt-0.5 ${
														weekdayEfficiency >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{weekdayEfficiency >= 0 ? '+' : ''}
													{weekdayEfficiency.toFixed(2)}%
												</div>
											)}
										</div>
									);
								})()}

								{/* Monday through Friday */}
								{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((dayName, idx) => {
									const weekdayIndex = idx + 1; // 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri
									const total = dayWiseSummary[weekdayIndex];
									// Calculate sum of efficiency for this weekday
									const weekdayEfficiency = (() => {
										const weekdayDays = dailyPnlPercentage.filter((day) => {
											const date = new Date(day.date + 'T00:00:00');
											const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon, 2=Tue, etc.
											return dayOfWeek === weekdayIndex; // weekdayIndex is 1=Mon, so it matches
										});
										if (weekdayDays.length === 0) return null;
										const sumPct = weekdayDays.reduce(
											(sum, day) => sum + (day.pnl_percentage || 0),
											0
										);
										return sumPct;
									})();
									return (
										<div
											key={`day-summary-${idx}`}
											className='h-11 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-2 py-1'
										>
											<div className='text-[8px] text-gray-500 uppercase font-medium mb-0.5'>
												{dayName}
											</div>
											<div
												className={`text-[9px] font-semibold ${
													total < 0
														? 'text-red-600'
														: total > 0
														? 'text-green-700'
														: 'text-gray-500'
												}`}
											>
												{total !== 0 ? (
													<>
														₹
														{Math.abs(total).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}
														{total >= 0 ? '+' : '-'}
													</>
												) : (
													<span className='text-gray-400'>—</span>
												)}
											</div>
											{weekdayEfficiency !== null && (
												<div
													className={`text-[7px] font-medium mt-0.5 ${
														weekdayEfficiency >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{weekdayEfficiency >= 0 ? '+' : ''}
													{weekdayEfficiency.toFixed(2)}%
												</div>
											)}
										</div>
									);
								})}

								{/* Saturday */}
								{(() => {
									const weekdayIndex = 6; // 6=Sat
									const total = dayWiseSummary[weekdayIndex] || 0;
									const weekdayEfficiency = (() => {
										const weekdayDays = filteredDailyPnlPercentage.filter(
											(day) => {
												const date = new Date(day.date + 'T00:00:00');
												const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon, 2=Tue, etc.
												return dayOfWeek === weekdayIndex;
											}
										);
										if (weekdayDays.length === 0) return null;
										const sumPct = weekdayDays.reduce(
											(sum, day) => sum + (day.pnl_percentage || 0),
											0
										);
										return sumPct;
									})();
									return (
										<div className='h-11 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-2 py-1'>
											<div className='text-[8px] text-gray-500 uppercase font-medium mb-0.5'>
												Sat
											</div>
											<div
												className={`text-[9px] font-semibold ${
													total < 0
														? 'text-red-600'
														: total > 0
														? 'text-green-700'
														: 'text-gray-500'
												}`}
											>
												{total !== 0 ? (
													<>
														₹
														{Math.abs(total).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}
														{total >= 0 ? '+' : '-'}
													</>
												) : (
													<span className='text-gray-400'>—</span>
												)}
											</div>
											{weekdayEfficiency !== null && (
												<div
													className={`text-[7px] font-medium mt-0.5 ${
														weekdayEfficiency >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{weekdayEfficiency >= 0 ? '+' : ''}
													{weekdayEfficiency.toFixed(2)}%
												</div>
											)}
										</div>
									);
								})()}

								{/* Total Summary Cell */}
								{(() => {
									// Sum of all day-wise net P&L
									const totalDayWisePnl = dayWiseSummary.reduce(
										(sum, dayTotal) => sum + (dayTotal || 0),
										0
									);

									// Sum of all efficiency percentages
									const totalEfficiency = filteredDailyPnlPercentage.reduce(
										(sum, day) => sum + (day.pnl_percentage || 0),
										0
									);

									return (
										<div className='h-11 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-2 py-1'>
											<div className='text-[8px] text-gray-500 uppercase font-medium mb-0.5'>
												Total
											</div>
											<div
												className={`text-[9px] font-semibold ${
													totalDayWisePnl < 0
														? 'text-red-600'
														: totalDayWisePnl > 0
														? 'text-green-700'
														: 'text-gray-500'
												}`}
											>
												{totalDayWisePnl !== 0 ? (
													<>
														₹
														{Math.abs(totalDayWisePnl).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}
														{totalDayWisePnl >= 0 ? '+' : '-'}
													</>
												) : (
													<span className='text-gray-400'>—</span>
												)}
											</div>
											{totalEfficiency !== 0 && (
												<div
													className={`text-[7px] font-medium mt-0.5 ${
														totalEfficiency >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{totalEfficiency >= 0 ? '+' : ''}
													{totalEfficiency.toFixed(2)}%
												</div>
											)}
										</div>
									);
								})()}
						</div>
					</div>
				</div>
			</div>
		</div>
		
		{/* Equity Curve - Always Visible */}
		<div className='bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-4 mt-4'>
			<div className='flex items-center justify-between mb-3'>
				<div className='flex items-center gap-2 flex-wrap'>
					<h3 className='text-sm font-semibold text-gray-900'>Equity Curve</h3>
					<div className='text-xs text-gray-600'>
						{toDateKey(cycleStart)} to {toDateKey(cycleEnd)}
					</div>
					{(calendarBrokerFilter.length > 0 ||
						calendarStrategyTypeFilter.length > 0 ||
						calendarStrategyFilter.length > 0 ||
						calendarExchangeFilter.length > 0) && (
						<div className='flex items-center gap-1.5 flex-wrap'>
							<span className='text-[10px] text-gray-500 font-medium'>
								Filtered:
							</span>
							{calendarBrokerFilter.length > 0 && (
								<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
									Broker ({calendarBrokerFilter.length})
								</span>
							)}
							{calendarStrategyTypeFilter.length > 0 && (
								<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
									Strategy Type ({calendarStrategyTypeFilter.length})
								</span>
							)}
							{calendarStrategyFilter.length > 0 && (
								<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
									Strategy ({calendarStrategyFilter.length})
								</span>
							)}
							{calendarExchangeFilter.length > 0 && (
								<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
									Exchange ({calendarExchangeFilter.length})
								</span>
							)}
						</div>
					)}
				</div>

				{/* Chart Type Toggle */}
				<div className='flex gap-2'>
					<button
						onClick={() => setChartView('line')}
						className={`px-3 py-1 text-[11px] font-medium transition-colors border ${
							chartView === 'line'
								? 'bg-gray-900 text-white border-gray-900'
								: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
						}`}
					>
						Line Chart
					</button>
					<button
						onClick={() => setChartView('waterfall')}
						className={`px-3 py-1 text-[11px] font-medium transition-colors border ${
							chartView === 'waterfall'
								? 'bg-gray-900 text-white border-gray-900'
								: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
						}`}
					>
						Waterfall
					</button>
					<button
						onClick={() => setChartView('column')}
						className={`px-3 py-1 text-[11px] font-medium transition-colors border ${
							chartView === 'column'
								? 'bg-gray-900 text-white border-gray-900'
								: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
						}`}
					>
						Column Chart
					</button>
				</div>
			</div>

			<div className='grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3'>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Total
						</span>
						<span className={`text-[10px] font-bold ${netPnlPlotStats.total >= 0 ? 'text-green-600' : 'text-red-600'}`}>
							{formatInr(netPnlPlotStats.total, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Avg/Day
						</span>
						<span className={`text-[10px] font-bold ${netPnlPlotStats.avg >= 0 ? 'text-green-600' : 'text-red-600'}`}>
							{formatInr(netPnlPlotStats.avg, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex flex-col gap-0.5'>
						<div className='flex items-center justify-between gap-1.5'>
							<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
								Best Day
							</span>
							<span className='text-[10px] font-bold text-green-600'>
								{formatInr(netPnlPlotStats.max, 2)}
							</span>
						</div>
						{netPnlPlotStats.bestDayDate && (
							<div className='text-[8px] text-gray-500 text-right'>
								{new Date(
									netPnlPlotStats.bestDayDate + 'T00:00:00'
								).toLocaleDateString('en-IN', {
									day: 'numeric',
									month: 'short',
								})}
							</div>
						)}
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex flex-col gap-0.5'>
						<div className='flex items-center justify-between gap-1.5'>
							<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
								Worst Day
							</span>
							<span className='text-[10px] font-bold text-red-600'>
								{formatInr(netPnlPlotStats.min, 2)}
							</span>
						</div>
						{netPnlPlotStats.worstDayDate && (
							<div className='text-[8px] text-gray-500 text-right'>
								{new Date(
									netPnlPlotStats.worstDayDate + 'T00:00:00'
								).toLocaleDateString('en-IN', {
									day: 'numeric',
									month: 'short',
								})}
							</div>
						)}
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Win Days
						</span>
						<span className='text-[10px] font-bold text-green-600'>
							{netPnlPlotStats.posDays} <span className='text-[8px] text-gray-500 font-normal'>({netPnlPlotStats.winPercentage.toFixed(1)}%)</span>
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Loss Days
						</span>
						<span className='text-[10px] font-bold text-red-600'>
							{netPnlPlotStats.negDays} <span className='text-[8px] text-gray-500 font-normal'>({netPnlPlotStats.lossPercentage.toFixed(1)}%)</span>
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Max Win Streak
						</span>
						<span className='text-[10px] font-bold text-green-600'>
							{netPnlPlotStats.maxWinStreak} days
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Max Loss Streak
						</span>
						<span className='text-[10px] font-bold text-red-600'>
							{netPnlPlotStats.maxLossStreak} days
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Max Drawdown
						</span>
						<span className='text-[10px] font-bold text-red-600'>
							{formatInr(netPnlPlotStats.maxDrawdown, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Avg Profit
						</span>
						<span className='text-[10px] font-bold text-green-600'>
							{formatInr(netPnlPlotStats.avgProfit, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Avg Loss
						</span>
						<span className='text-[10px] font-bold text-red-600'>
							{formatInr(netPnlPlotStats.avgLoss, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Profit Factor
						</span>
						<span className={`text-[10px] font-bold ${netPnlPlotStats.profitFactor >= 1 ? 'text-green-600' : 'text-red-600'}`}>
							{netPnlPlotStats.profitFactor === Infinity ? '∞' : netPnlPlotStats.profitFactor.toFixed(2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Win/Loss Ratio
						</span>
						<span className={`text-[10px] font-bold ${netPnlPlotStats.winLossRatio >= 1 ? 'text-green-600' : 'text-red-600'}`}>
							{netPnlPlotStats.winLossRatio === Infinity ? '∞' : netPnlPlotStats.winLossRatio.toFixed(2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Expectancy
						</span>
						<span className={`text-[10px] font-bold ${netPnlPlotStats.expectancy >= 0 ? 'text-green-600' : 'text-red-600'}`}>
							{formatInr(netPnlPlotStats.expectancy, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Total Profit
						</span>
						<span className='text-[10px] font-bold text-green-600'>
							{formatInr(netPnlPlotStats.totalProfit, 2)}
						</span>
					</div>
				</div>
				<div className='rounded border border-gray-200 bg-gray-50 p-2'>
					<div className='flex items-center justify-between gap-1.5'>
						<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
							Total Loss
						</span>
						<span className='text-[10px] font-bold text-red-600'>
							{formatInr(netPnlPlotStats.totalLoss, 2)}
						</span>
					</div>
				</div>
			</div>

			{netPnlPlotData.length === 0 ? (
				<div className='text-center py-10 text-gray-500 text-sm'>
					No data available
				</div>
			) : chartView === 'column' ? (
				<div className='rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm overflow-x-auto overflow-y-hidden'>
					<div className='h-[450px] md:h-[500px] lg:h-[550px] p-3' style={{ minWidth: '100%', width: `${Math.max(netPnlPlotData.length * 40, 800)}px` }}>
						<ResponsiveContainer width='100%' height='100%'>
							<BarChart
								data={netPnlPlotData}
								margin={{ top: 20, right: 30, bottom: 30, left: 20 }}
							>
								<defs>
									<linearGradient id="columnPositiveGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
										<stop offset="100%" stopColor="#059669" stopOpacity={0.9}/>
									</linearGradient>
									<linearGradient id="columnNegativeGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#ef4444" stopOpacity={0.9}/>
										<stop offset="100%" stopColor="#dc2626" stopOpacity={0.9}/>
									</linearGradient>
								</defs>
								<CartesianGrid 
									strokeDasharray='3 3' 
									stroke='#e5e7eb' 
									strokeOpacity={0.5}
									vertical={false}
								/>
								<ReferenceLine
									y={0}
									stroke='#6b7280'
									strokeWidth={2}
									strokeDasharray='5 5'
									label={{ value: 'Break Even', position: 'insideTopRight', fill: '#6b7280', fontSize: 11 }}
								/>
								<XAxis
									dataKey='date'
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									interval='preserveStartEnd'
									height={60}
									angle={-45}
									textAnchor="end"
									tickFormatter={(value) =>
										typeof value === 'string' && value.length >= 10
											? value.slice(5)
											: value
									}
								/>
								<YAxis
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									width={60}
									tickFormatter={(v) => {
										const n = Number(v) || 0;
										return Math.abs(n) >= 10000000
											? `₹${(n / 10000000).toFixed(1)}Cr`
											: Math.abs(n) >= 100000
											? `₹${(n / 100000).toFixed(1)}L`
											: `₹${Math.round(n)}`;
									}}
								/>
								<Tooltip
									contentStyle={{
										backgroundColor: 'rgba(255, 255, 255, 0.98)',
										border: '1px solid #d1d5db',
										borderRadius: '8px',
										padding: '12px',
										boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
									}}
									labelStyle={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}
									itemStyle={{ color: '#4b5563', fontSize: '13px' }}
									labelFormatter={(label: any) => `Date: ${String(label)}`}
									formatter={(value: any) => {
										const n = Number(value) || 0;
										return [
											`${n >= 0 ? '+' : ''}${formatInr(n, 2)}`,
											'Net P&L'
										];
									}}
								/>
								<Bar
									dataKey='netPnl'
									radius={[4, 4, 0, 0]}
								>
									{netPnlPlotData.map((entry, index) => (
										<Cell
											key={`cell-${index}`}
											fill={
												entry.netPnl >= 0
													? 'url(#columnPositiveGradient)'
													: 'url(#columnNegativeGradient)'
											}
											stroke={entry.netPnl >= 0 ? '#059669' : '#dc2626'}
											strokeWidth={1}
										/>
									))}
								</Bar>
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>
			) : chartView === 'line' ? (
				<div className='rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm overflow-x-auto overflow-y-hidden'>
					<div className='h-[450px] md:h-[500px] lg:h-[550px] p-3' style={{ minWidth: '100%', width: `${Math.max(netPnlPlotData.length * 40, 800)}px` }}>
						<ResponsiveContainer width='100%' height='100%'>
							<LineChart
								data={netPnlPlotData}
								margin={{ top: 20, right: 30, bottom: 30, left: 20 }}
							>
								<defs>
									<linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8}/>
										<stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.9}/>
									</linearGradient>
									<linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2}/>
										<stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05}/>
									</linearGradient>
								</defs>
								<CartesianGrid 
									strokeDasharray='3 3' 
									stroke='#e5e7eb' 
									strokeOpacity={0.5}
									vertical={false}
								/>
								<ReferenceLine
									y={0}
									stroke='#6b7280'
									strokeWidth={2}
									strokeDasharray='5 5'
									label={{ value: 'Break Even', position: 'insideTopRight', fill: '#6b7280', fontSize: 11 }}
								/>
								<XAxis
									dataKey='date'
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									interval='preserveStartEnd'
									height={60}
									angle={-45}
									textAnchor="end"
									tickFormatter={(value) =>
										typeof value === 'string' && value.length >= 10
											? value.slice(5)
											: value
									}
								/>
								<YAxis
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									width={60}
									tickFormatter={(v) => {
										const n = Number(v) || 0;
										return Math.abs(n) >= 10000000
											? `₹${(n / 10000000).toFixed(1)}Cr`
											: Math.abs(n) >= 100000
											? `₹${(n / 100000).toFixed(1)}L`
											: `₹${Math.round(n)}`;
									}}
								/>
								<Tooltip
									contentStyle={{
										backgroundColor: 'rgba(255, 255, 255, 0.98)',
										border: '1px solid #d1d5db',
										borderRadius: '8px',
										padding: '12px',
										boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
									}}
									labelStyle={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}
									itemStyle={{ color: '#4b5563', fontSize: '13px' }}
									labelFormatter={(label: any) => `Date: ${String(label)}`}
									formatter={(value: any, name: any) => {
										const v = Number(value) || 0;
										if (name === 'equityCurve') {
											return [formatInr(v, 2), 'Equity Curve'];
										}
										return [formatInr(v, 2), 'Daily P&L'];
									}}
								/>
								<Line
									type='linear'
									dataKey='equityCurve'
									stroke='url(#equityGradient)'
									strokeWidth={3}
									dot={(props: any) => {
										const { cx, cy, payload } = props;
										
										if (payload.equityCurve > 0) {
											return (
												<circle
													cx={cx}
													cy={cy}
													r={5}
													fill='#10b981'
													stroke='#fff'
													strokeWidth={2}
												/>
											);
										} else if (payload.equityCurve < 0) {
											return (
												<circle
													cx={cx}
													cy={cy}
													r={5}
													fill='#ef4444'
													stroke='#fff'
													strokeWidth={2}
												/>
											);
										} else {
											return (
												<circle
													cx={cx}
													cy={cy}
													r={4}
													fill='#6b7280'
													stroke='#fff'
													strokeWidth={2}
												/>
											);
										}
									}}
									activeDot={{ r: 6, strokeWidth: 2, fill: '#3b82f6', stroke: '#fff' }}
									isAnimationActive={false}
								/>
							</LineChart>
						</ResponsiveContainer>
					</div>
				</div>
			) : (
				<div className='rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm overflow-x-auto overflow-y-hidden'>
					<div className='h-[450px] md:h-[500px] lg:h-[550px] p-3' style={{ minWidth: '100%', width: `${Math.max(netPnlPlotData.length * 40, 800)}px` }}>
						<ResponsiveContainer width='100%' height='100%'>
							<BarChart
								data={waterfallData}
								margin={{ top: 20, right: 30, bottom: 30, left: 20 }}
							>
								<defs>
									<linearGradient id="positiveGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
										<stop offset="100%" stopColor="#059669" stopOpacity={0.9}/>
									</linearGradient>
									<linearGradient id="negativeGradient" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor="#ef4444" stopOpacity={0.9}/>
										<stop offset="100%" stopColor="#dc2626" stopOpacity={0.9}/>
									</linearGradient>
								</defs>
								<CartesianGrid 
									strokeDasharray='3 3' 
									stroke='#e5e7eb' 
									strokeOpacity={0.5}
									vertical={false}
								/>
								<ReferenceLine
									y={0}
									stroke='#6b7280'
									strokeWidth={2}
									strokeDasharray='5 5'
									label={{ value: 'Break Even', position: 'insideTopRight', fill: '#6b7280', fontSize: 11 }}
								/>
								<XAxis
									dataKey='date'
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									interval='preserveStartEnd'
									height={60}
									angle={-45}
									textAnchor="end"
									tickFormatter={(value) =>
										typeof value === 'string' && value.length >= 10
											? value.slice(5)
											: value
									}
								/>
								<YAxis
									stroke='#9ca3af'
									fontSize={11}
									tick={{ fill: '#6b7280' }}
									tickLine={{ stroke: '#d1d5db' }}
									width={60}
									tickFormatter={(v) => {
										const n = Number(v) || 0;
										return Math.abs(n) >= 10000000
											? `₹${(n / 10000000).toFixed(1)}Cr`
											: Math.abs(n) >= 100000
											? `₹${(n / 100000).toFixed(1)}L`
											: `₹${Math.round(n)}`;
									}}
								/>
								<Tooltip
									contentStyle={{
										backgroundColor: 'rgba(255, 255, 255, 0.98)',
										border: '1px solid #d1d5db',
										borderRadius: '8px',
										padding: '12px',
										boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
									}}
									labelStyle={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}
									itemStyle={{ color: '#4b5563', fontSize: '13px' }}
									labelFormatter={(label: any) => `Date: ${String(label)}`}
									formatter={(value: any, name: any, props: any) => {
										const data = props.payload;
										if (name === 'value') {
											return [
												`${data.isPositive ? '+' : '-'}${formatInr(Math.abs(data.dailyPnL), 2)}`,
												'Daily P&L'
											];
										}
										if (name === 'start') {
											return [formatInr(data.cumulative, 2), 'Cumulative'];
										}
										return [formatInr(value, 2), name];
									}}
								/>
								{/* Invisible bar for positioning */}
								<Bar
									dataKey='start'
									stackId='stack'
									fill='transparent'
								/>
								{/* Visible bar showing the change */}
								<Bar
									dataKey='value'
									stackId='stack'
									radius={[4, 4, 0, 0]}
								>
									{waterfallData.map((entry, index) => (
										<Cell
											key={`cell-${index}`}
											fill={
												entry.isPositive
													? 'url(#positiveGradient)'
													: 'url(#negativeGradient)'
											}
											stroke={entry.isPositive ? '#059669' : '#dc2626'}
											strokeWidth={1}
										/>
									))}
								</Bar>
							</BarChart>
						</ResponsiveContainer>
					</div>
				</div>
			)}
		</div>

		{/* Fixed Popup - Always on top */}
		{hoveredPopup && (
				<>
					{/* Backdrop for mobile - tap to close */}
					<div
						className='fixed inset-0 z-[9998] md:hidden'
						onClick={() => setHoveredPopup(null)}
					/>
					<div
						className='fixed z-[9999] pointer-events-none'
						style={{
							top: `${hoveredPopup.position.top - 8}px`,
							left: `${hoveredPopup.position.left}px`,
							transform: 'translate(-50%, -100%)',
						}}
						onMouseEnter={() => {
							// Desktop only: Cancel hide timeout when entering popup
							if (window.innerWidth >= 768 && popupTimeoutRef.current) {
								clearTimeout(popupTimeoutRef.current);
								popupTimeoutRef.current = null;
							}
						}}
						onMouseLeave={() => {
							// Desktop only: Hide popup when leaving it
							if (window.innerWidth >= 768) {
								if (popupTimeoutRef.current) {
									clearTimeout(popupTimeoutRef.current);
									popupTimeoutRef.current = null;
								}
								setHoveredPopup(null);
							}
						}}
					>
						<div className='bg-white border-2 border-gray-900 rounded-lg shadow-2xl p-3 min-w-[160px] pointer-events-auto relative'>
							{/* Close button for mobile */}
							<button
								onClick={() => setHoveredPopup(null)}
								className='absolute top-1 right-1 p-1 rounded hover:bg-gray-100 md:hidden'
								aria-label='Close'
							>
								<X className='w-3 h-3 text-gray-600' />
							</button>
							<div className='text-xs font-semibold text-gray-900 mb-2 pb-2 border-b border-gray-200 pr-6 md:pr-0'>
								{hoveredPopup.day.toLocaleDateString('en-US', {
									month: 'short',
									day: 'numeric',
								})}
							</div>

							<div className='space-y-1.5 text-[10px]'>
								{/* Net P&L */}
								<div className='flex justify-between items-center'>
									<span className='text-gray-600 font-medium'>Net P&L:</span>
									<span
										className={`font-bold ${
											hoveredPopup.summary.netPnl >= 0
												? 'text-green-600'
												: 'text-red-600'
										}`}
									>
										₹{Math.abs(hoveredPopup.summary.netPnl).toLocaleString()}
										{hoveredPopup.summary.netPnl >= 0 ? '+' : '-'}
									</span>
								</div>

								{/* Gross P&L */}
								<div className='flex justify-between items-center'>
									<span className='text-gray-600'>Gross P&L:</span>
									<span className='text-gray-900 font-medium'>
										₹
										{Math.abs(
											hoveredPopup.summary.grossPnl || 0
										).toLocaleString()
										}
									</span>
								</div>

								{/* Cost */}
								{hoveredPopup.summary.cost !== undefined && (
									<div className='flex justify-between items-center'>
										<span className='text-gray-600'>Cost:</span>
										<span className='text-gray-900 font-medium'>
											₹{(hoveredPopup.summary.cost || 0).toLocaleString()}
										</span>
									</div>
								)}

								{/* Margin */}
								{hoveredPopup.summary.margin !== undefined && (
									<div className='flex justify-between items-center'>
										<span className='text-gray-600'>Margin:</span>
										<span className='text-blue-600 font-medium'>
											₹
											{((hoveredPopup.summary.margin || 0) / 10000000).toFixed(
												2
											)}{' '}
											Cr
										</span>
									</div>
								)}

								{/* Daily Margin Efficiency Data */}
								{(() => {
									const dateKey = toDateKey(hoveredPopup.day);
									const dailyData = filteredDailyPnlPercentage.find(
										(d) => d.date === dateKey
									);
									if (dailyData) {
										const pnlPct = dailyData.pnl_percentage || 0;
										const marginCr =
											(dailyData.total_margin_allocated || 0) / 10000000;
										return (
											<>
												{/* Divider before efficiency data */}
												<div className='border-t border-gray-200 my-1.5'></div>
												{/* Efficiency Percentage */}
												<div className='flex justify-between items-center'>
													<span className='text-gray-600 font-medium'>
														Efficiency %:
													</span>
													<span
														className={`font-bold ${
															pnlPct >= 0 ? 'text-green-600' : 'text-red-600'
														}`}
													>
														{pnlPct >= 0 ? '+' : ''}
														{pnlPct.toFixed(2)}%
													</span>
												</div>
												{/* Allocated Margin */}
												<div className='flex justify-between items-center'>
													<span className='text-gray-600'>
														Allocated Margin:
													</span>
													<span className='text-blue-600 font-medium'>
														{marginCr % 1 === 0 ? marginCr.toString() : marginCr.toFixed(2)} Cr
													</span>
												</div>
												{/* Total Entries */}
												<div className='flex justify-between items-center'>
													<span className='text-gray-600'>Entries:</span>
													<span className='text-gray-900 font-medium'>
														{dailyData.total_entries || 0}
													</span>
												</div>
											</>
										);
									}
									return null;
								})()}

								{/* Divider */}
								<div className='border-t border-gray-200 my-1.5'></div>

								{/* View entries button */}
								<button
									type='button'
									onClick={() => {
										setSelectedDateKey(toDateKey(hoveredPopup.day));
										setDayEntriesModalOpen(true);
										setHoveredPopup(null);
									}}
									className='w-full px-3 py-1.5 bg-gray-900 text-white text-[10px] font-semibold rounded hover:bg-gray-800 transition-colors'
								>
									View entries
								</button>
							</div>
						</div>
					</div>
				</>
			)}

			{/* Data Entries List */}
			<div
				ref={entriesSectionRef}
				className='bg-white rounded-lg shadow-sm border border-gray-100 p-4'
			>
				{/* Hierarchical Summary - Cascading Grid View (like CombinationsTreeView) */}
				{filteredHierarchicalSummary && (
					<div className='mb-6 bg-white border border-gray-200 rounded-lg p-3'>
						{/* Header with Date Range */}
						<div className='flex items-center justify-between gap-3 flex-wrap mb-3'>
							<div className='flex items-center gap-2'>
								<h4 className='text-sm font-bold text-gray-900'>
									Brokerwise pnl
								</h4>
								{isDateSelected.current &&
									hierarchyStartDate === hierarchyEndDate && (
										<span className='inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
											Selected Date:{' '}
											{new Date(hierarchyStartDate).toLocaleDateString(
												'en-US',
												{
													month: 'short',
													day: 'numeric',
													year: 'numeric',
												}
											)}
										</span>
									)}
							</div>
							<div className='flex items-center gap-2 flex-wrap'>
								{isDateSelected.current &&
								hierarchyStartDate === hierarchyEndDate ? (
									<button
										onClick={() => {
											// Reset to full cycle view
											setHierarchyStartDate(dateKeyLocal(cycleStart));
											setHierarchyEndDate(dateKeyLocal(cycleEnd));
											isDateSelected.current = false;
										}}
										className='text-[10px] text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded font-medium transition-colors flex items-center gap-1'
									>
										<X className='w-3 h-3' />
										Clear Selection
									</button>
								) : (
									<>
										<span className='text-[10px] text-gray-500 bg-gray-100 px-2 py-1 rounded'>
											{hierarchyStartDate} to {hierarchyEndDate}
										</span>
										<input
											type='date'
											value={hierarchyStartDate}
											onChange={(e) => {
												const newStartDate = e.target.value;
												setHierarchyStartDate(newStartDate);
												// Reset selections when date changes
												setSelectedHierarchyBroker(null);
												setSelectedHierarchyServer(null);
												setSelectedHierarchyServerIp(null);
												isDateSelected.current = false;
											}}
											className='px-2 py-1 text-[10px] border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-gray-400'
										/>
										<span className='text-[10px] text-gray-400'>to</span>
										<input
											type='date'
											value={hierarchyEndDate}
											onChange={(e) => {
												const newEndDate = e.target.value;
												setHierarchyEndDate(newEndDate);
												// Reset selections when date changes
												setSelectedHierarchyBroker(null);
												setSelectedHierarchyServer(null);
												setSelectedHierarchyServerIp(null);
												isDateSelected.current = false;
											}}
											className='px-2 py-1 text-[10px] border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-gray-400'
										/>
									</>
								)}
							</div>
						</div>

						{/* Cascading Grid */}
						<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3'>
							{/* Brokers Column */}
							<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
								<div className='p-2 border-b border-gray-200 bg-gray-50'>
									<div className='flex items-center gap-1.5'>
										<div className='p-1 bg-gray-900 rounded'>
											<svg
												className='w-3 h-3 text-white'
												fill='none'
												viewBox='0 0 24 24'
												stroke='currentColor'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4'
												/>
											</svg>
										</div>
										<span className='text-xs font-bold text-gray-900'>
											Brokers
										</span>
									</div>
								</div>
								<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
									{loadingHierarchicalData ? (
										<div className='text-center py-4 text-gray-500 text-xs'>
											Loading...
										</div>
									) : hierarchicalApiData?.hierarchical_breakdown ? (
										hierarchicalApiData.hierarchical_breakdown
											.sort((a: any, b: any) => b.net_pnl - a.net_pnl)
											.map((broker: any) => (
												<div
													key={broker.broker}
													onClick={() => {
														setSelectedHierarchyBroker(broker.broker);
														setSelectedHierarchyServer(null);
														setSelectedHierarchyServerIp(null);
													}}
													className={`p-2 rounded cursor-pointer transition-all text-xs ${
														selectedHierarchyBroker === broker.broker
															? 'bg-gray-100 border border-gray-900 shadow-sm'
															: 'bg-white border border-gray-200 hover:bg-gray-50'
													}`}
												>
													<div className='flex items-center justify-between'>
														<span className='font-semibold text-gray-900'>
															{broker.broker}
														</span>
														<ChevronRight className='w-3 h-3 text-gray-400' />
													</div>
													<div className='flex items-center gap-2 mt-1'>
														<span
															className={`font-bold ${
																broker.net_pnl >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															₹
															{Math.abs(broker.net_pnl).toLocaleString(
																'en-IN',
																{
																	maximumFractionDigits: 0,
																}
															)}
														</span>
														<span
															className={`text-[10px] font-medium ${
																broker.pnl_percentage >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															{broker.pnl_percentage >= 0 ? '+' : ''}
															{broker.pnl_percentage.toFixed(2)}%
														</span>
														<span className='text-[10px] text-gray-500'>
															{broker.total_entries} entries
														</span>
													</div>
												</div>
											))
									) : filteredHierarchicalSummary ? (
										(() => {
											const brokersList = Object.entries(
												filteredHierarchicalSummary || {}
											)
												.map(([brokerName, servers]) => {
													const serverAgg = aggregateServers(servers as any);
													return {
														brokerName,
														entryCount: serverAgg.reduce(
															(s, srv) => s + srv.entryCount,
															0
														),
														userCount: serverAgg.reduce(
															(s, srv) => s + srv.userCount,
															0
														),
														net: serverAgg.reduce((s, srv) => s + srv.net, 0),
													};
												})
												.sort((a, b) => b.net - a.net);

											return brokersList.map((broker) => (
												<div
													key={broker.brokerName}
													onClick={() => {
														setSelectedHierarchyBroker(broker.brokerName);
														setSelectedHierarchyServer(null);
														setSelectedHierarchyServerIp(null);
													}}
													className={`p-2 rounded cursor-pointer transition-all text-xs ${
														selectedHierarchyBroker === broker.brokerName
															? 'bg-gray-100 border border-gray-900 shadow-sm'
															: 'bg-white border border-gray-200 hover:bg-gray-50'
													}`}
												>
													<div className='flex items-center justify-between'>
														<span className='font-semibold text-gray-900'>
															{broker.brokerName}
														</span>
														<ChevronRight className='w-3 h-3 text-gray-400' />
													</div>
													<div className='flex items-center gap-2 mt-1'>
														<span
															className={`font-bold ${
																broker.net >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															₹
															{Math.abs(broker.net).toLocaleString('en-IN', {
																maximumFractionDigits: 0,
															})}
														</span>
														<span className='text-[10px] text-gray-500'>
															{broker.entryCount} entries
														</span>
														<span className='text-[10px] text-gray-500'>
															{broker.userCount} users
														</span>
													</div>
												</div>
											));
										})()
									) : (
										<div className='text-center py-4 text-gray-500 text-xs'>
											No data available
										</div>
									)}
								</div>
							</div>

							{/* Servers Column */}
							<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
								<div className='p-2 border-b border-gray-200 bg-gray-50'>
									<div className='flex items-center gap-1.5'>
										<div className='p-1 bg-gray-900 rounded'>
											<svg
												className='w-3 h-3 text-white'
												fill='none'
												viewBox='0 0 24 24'
												stroke='currentColor'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01'
												/>
											</svg>
										</div>
										<span className='text-xs font-bold text-gray-900'>
											Servers
										</span>
									</div>
								</div>
								<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
									{!selectedHierarchyBroker ? (
										<div className='text-center py-4 text-gray-500 text-xs'>
											Select a broker first
										</div>
									) : hierarchicalApiData?.hierarchical_breakdown ? (
										(() => {
											const brokerData =
												hierarchicalApiData.hierarchical_breakdown.find(
													(b: any) => b.broker === selectedHierarchyBroker
												);
											if (!brokerData || !brokerData.servers) {
												return (
													<div className='text-center py-4 text-gray-500 text-xs'>
														No servers found
													</div>
												);
											}

											return brokerData.servers
												.sort((a: any, b: any) => b.net_pnl - a.net_pnl)
												.map((server: any) => (
													<div
														key={server.server_id}
														onClick={() => {
															setSelectedHierarchyServer(server.server_name);
															setSelectedHierarchyServerIp(null);
														}}
														className={`p-2 rounded cursor-pointer transition-all text-xs ${
															selectedHierarchyServer === server.server_name
																? 'bg-gray-100 border border-gray-900 shadow-sm'
																: 'bg-white border border-gray-200 hover:bg-gray-50'
														}`}
													>
														<div className='flex items-center justify-between'>
															<span className='font-semibold text-gray-900 truncate'>
																{server.server_name}
															</span>
															<ChevronRight className='w-3 h-3 text-gray-400 flex-shrink-0' />
														</div>
														<div className='flex items-center gap-2 mt-1'>
															<span
																className={`font-bold ${
																	server.net_pnl >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(server.net_pnl).toLocaleString(
																	'en-IN',
																	{
																		maximumFractionDigits: 0,
																	}
																)}
															</span>
															<span
																className={`text-[10px] font-medium ${
																	server.pnl_percentage >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																{server.pnl_percentage >= 0 ? '+' : ''}
																{server.pnl_percentage.toFixed(2)}%
															</span>
															<span className='text-[10px] text-gray-500'>
																{server.total_entries} entries
															</span>
														</div>
													</div>
												));
										})()
									) : filteredHierarchicalSummary ? (
										(() => {
											const serversData =
												filteredHierarchicalSummary[selectedHierarchyBroker];
											if (!serversData) return null;
											const serverAgg = aggregateServers(serversData).sort(
												(a, b) => b.net - a.net
											);

											return serverAgg.map((server) => (
												<div
													key={server.serverNo}
													onClick={() => {
														setSelectedHierarchyServer(server.serverNo);
														setSelectedHierarchyServerIp(null);
													}}
													className={`p-2 rounded cursor-pointer transition-all text-xs ${
														selectedHierarchyServer === server.serverNo
															? 'bg-gray-100 border border-gray-900 shadow-sm'
															: 'bg-white border border-gray-200 hover:bg-gray-50'
													}`}
												>
													<div className='flex items-center justify-between'>
														<span className='font-semibold text-gray-900 truncate'>
															{server.serverNo}
														</span>
														<ChevronRight className='w-3 h-3 text-gray-400 flex-shrink-0' />
													</div>
													<div className='flex items-center gap-2 mt-1'>
														<span
															className={`font-bold ${
																server.net >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															₹
															{Math.abs(server.net).toLocaleString('en-IN', {
																maximumFractionDigits: 0,
															})}
														</span>
														<span className='text-[10px] text-gray-500'>
															{server.entryCount} entries
														</span>
													</div>
												</div>
											));
										})()
									) : (
										<div className='text-center py-4 text-gray-500 text-xs'>
											No data available
										</div>
									)}
								</div>
							</div>

							{/* Client Codes / Server IPs Column */}
							<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
								<div className='p-2 border-b border-gray-200 bg-gray-50'>
									<div className='flex items-center gap-1.5'>
										<div className='p-1 bg-gray-900 rounded'>
											<svg
												className='w-3 h-3 text-white'
												fill='none'
												viewBox='0 0 24 24'
												stroke='currentColor'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z'
												/>
											</svg>
										</div>
										<span className='text-xs font-bold text-gray-900'>
											Client Codes
										</span>
									</div>
								</div>
								<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
									{!selectedHierarchyServer ? (
										<div className='text-center py-4 text-gray-500 text-xs'>
											Select a server first
										</div>
									) : (
										(() => {
											const serversData =
												filteredHierarchicalSummary[selectedHierarchyBroker!];
											if (!serversData) return null;
											const serverAgg = aggregateServers(serversData);
											const selectedServerData = serverAgg.find(
												(s) => s.serverNo === selectedHierarchyServer
											);
											if (!selectedServerData) return null;

											return selectedServerData.serverIps
												.sort((a, b) => b.net - a.net)
												.map((ip) => (
													<div
														key={ip.serverIp}
														onClick={() =>
															setSelectedHierarchyServerIp(ip.serverIp)
														}
														className={`p-2 rounded cursor-pointer transition-all text-xs ${
															selectedHierarchyServerIp === ip.serverIp
																? 'bg-gray-100 border border-gray-900 shadow-sm'
																: 'bg-white border border-gray-200 hover:bg-gray-50'
														}`}
													>
														<div className='flex items-center justify-between'>
															<span className='font-semibold text-gray-900 font-mono text-[10px] truncate'>
																{ip.serverIp}
															</span>
															<ChevronRight className='w-3 h-3 text-gray-400 flex-shrink-0' />
														</div>
														<div className='flex items-center gap-2 mt-1'>
															<span
																className={`font-bold ${
																	ip.net >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(ip.net).toLocaleString('en-IN', {
																	maximumFractionDigits: 0,
																})}
															</span>
															<span className='text-[10px] text-gray-500'>
																{ip.entryCount} entries
															</span>
														</div>
													</div>
												));
										})()
									)}
								</div>
							</div>

							{/* Users Column */}
							<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
								<div className='p-2 border-b border-gray-200 bg-gray-50'>
									<div className='flex items-center gap-1.5'>
										<div className='p-1 bg-gray-900 rounded'>
											<svg
												className='w-3 h-3 text-white'
												fill='none'
												viewBox='0 0 24 24'
												stroke='currentColor'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
												/>
											</svg>
										</div>
										<span className='text-xs font-bold text-gray-900'>
											Users
										</span>
									</div>
								</div>
								<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
									{!selectedHierarchyServerIp ? (
										<div className='text-center py-4 text-gray-500 text-xs'>
											Select a client code first
										</div>
									) : (
										(() => {
											const usersData =
												filteredHierarchicalSummary?.[
													selectedHierarchyBroker!
												]?.[selectedHierarchyServer!]?.[
													selectedHierarchyServerIp!
												];
											if (!usersData) return null;

											return Object.entries(
												usersData as Record<string, HierarchyUserNode>
											)
												.map(([userId, userData]) => ({ userId, ...userData }))
												.sort((a, b) => b.totalNetPnl - a.totalNetPnl)
												.map((user) => (
													<div
														key={user.userId}
														className='p-2 rounded bg-white border border-gray-200 text-xs'
													>
														<div className='flex items-center justify-between'>
															<span className='font-semibold text-gray-900'>
																{user.userId}
															</span>
														</div>
														<div className='flex items-center gap-2 mt-1'>
															<span
																className={`font-bold ${
																	user.totalNetPnl >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(user.totalNetPnl).toLocaleString(
																	'en-IN',
																	{ maximumFractionDigits: 0 }
																)}
															</span>
															<span className='text-[10px] text-gray-500'>
																{user.entryCount} trades
															</span>
														</div>
													</div>
												));
										})()
									)}
								</div>
							</div>
						</div>
					</div>
				)}

				{/* Strategy Type & Strategy P&L (Table) */}
				{strategyTypesAndStrategiesData && (
					<div className='mb-6 bg-white border border-gray-200 rounded-lg p-3'>
						{/* Header with Date Range */}
						<div className='flex items-center justify-between gap-3 flex-wrap mb-3'>
							<div className='flex items-center gap-2'>
								<h4 className='text-sm font-bold text-gray-900'>
									Strategy Type & Strategy P&amp;L
								</h4>
								{isDateSelected.current &&
									hierarchyStartDate === hierarchyEndDate && (
										<span className='inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
											Selected Date:{' '}
											{new Date(hierarchyStartDate).toLocaleDateString(
												'en-US',
												{
													month: 'short',
													day: 'numeric',
													year: 'numeric',
												}
											)}
										</span>
									)}
								
							</div>
							<div className='flex items-center gap-2 flex-wrap'>
								<span className='text-[10px] text-gray-500 bg-gray-100 px-2 py-1 rounded'>
									{hierarchyStartDate} to {hierarchyEndDate}
								</span>
								<button
									type='button'
									onClick={() => {
										const all = new Set(
											(strategyTypesAndStrategiesData || []).map(
												(r) => r.strategyType
											)
										);
										setExpandedStrategyTypes(all);
									}}
									className='text-[10px] px-2 py-1 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
								>
									Expand all
								</button>
								<button
									type='button'
									onClick={() => setExpandedStrategyTypes(new Set())}
									className='text-[10px] px-2 py-1 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
								>
									Collapse
								</button>
							</div>
						</div>

						<div className='rounded-lg border border-gray-200 overflow-hidden'>
							<div className='overflow-x-auto'>
								<table className='min-w-full text-xs'>
									<thead className='bg-gray-50 border-b border-gray-200'>
										<tr className='text-[10px] uppercase tracking-wide text-gray-500'>
											<th className='px-3 py-2 text-left font-semibold'>
												Strategy Type / Strategy
											</th>
											<th className='px-3 py-2 text-right font-semibold'>
												Net P&amp;L
											</th>
										</tr>
									</thead>
									<tbody className='divide-y divide-gray-100 bg-white'>
										{strategyTypesAndStrategiesData.length === 0 ? (
											<tr>
												<td
													colSpan={2}
													className='px-3 py-6 text-center text-gray-500'
												>
													No strategy data available for the selected range.
												</td>
											</tr>
										) : (
											strategyTypesAndStrategiesData.flatMap((row) => {
												const expanded = expandedStrategyTypes.has(
													row.strategyType
												);
												const typeRows = [
													<tr
														key={`type-${row.strategyType}`}
														className='hover:bg-gray-50 cursor-pointer'
														onClick={() => {
															setExpandedStrategyTypes((prev) => {
																const next = new Set(prev);
																if (next.has(row.strategyType)) {
																	next.delete(row.strategyType);
																} else {
																	next.add(row.strategyType);
																}
																return next;
															});
														}}
													>
														<td className='px-3 py-2 font-semibold text-gray-900'>
															<div className='flex items-center gap-2'>
																{expanded ? (
																	<ChevronDown className='w-3.5 h-3.5 text-gray-500' />
																) : (
																	<ChevronRight className='w-3.5 h-3.5 text-gray-500' />
																)}
																<span className='truncate'>
																	{row.strategyType}
																</span>
															</div>
														</td>
														<td
															className={`px-3 py-2 text-right font-bold ${
																row.netPnl >= 0
																	? 'text-green-700'
																	: 'text-red-600'
															}`}
														>
															{formatInr(row.netPnl, 2)}
														</td>
													</tr>,
												];

												if (!expanded) return typeRows;

												const strategyRows = row.strategies.map((s) => (
													<tr
														key={`type-${row.strategyType}-strategy-${s.strategyName}`}
														className='bg-gray-50/40 hover:bg-gray-50'
													>
														<td className='pl-9 pr-3 py-2 text-gray-800'>
															<div className='flex items-center gap-2'>
																<span className='w-1.5 h-1.5 rounded-full bg-gray-400' />
																<span className='truncate'>{s.strategyName}</span>
															</div>
														</td>
														<td
															className={`px-3 py-2 text-right font-semibold ${
																s.netPnl >= 0
																	? 'text-green-700'
																	: 'text-red-600'
															}`}
														>
															{formatInr(s.netPnl, 2)}
														</td>
													</tr>
												));

												return typeRows.concat(strategyRows);
											})
										)}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				)}

			

			</div>

			{netPnlPlotOpen && (
				<div
					className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-2 sm:p-6'
					onClick={() => setNetPnlPlotOpen(false)}
					onKeyDown={(e) => {
						if (e.key === 'Escape') {
							setNetPnlPlotOpen(false);
						}
					}}
					role='dialog'
					aria-modal='true'
					aria-labelledby='plot-modal-title'
				>
					<div
						className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] overflow-hidden flex flex-col border border-white/60'
						onClick={(e) => e.stopPropagation()}
					>
						<div className='px-4 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-white flex items-start justify-between gap-3'>
							<div className='min-w-0 flex-1'>
								<div className='flex items-center gap-2 flex-wrap'>
									<div className='min-w-0'>
										<div className='text-xs text-gray-600 mt-0.5'>
											{toDateKey(cycleStart)} to {toDateKey(cycleEnd)}
										</div>
									</div>
									{(calendarBrokerFilter.length > 0 ||
										calendarStrategyTypeFilter.length > 0 ||
										calendarStrategyFilter.length > 0 ||
										calendarExchangeFilter.length > 0) && (
										<div className='flex items-center gap-1.5 flex-wrap'>
											<span className='text-[10px] text-gray-500 font-medium'>
												Filtered:
											</span>
											{calendarBrokerFilter.length > 0 && (
												<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
													Broker ({calendarBrokerFilter.length})
												</span>
											)}
											{calendarStrategyTypeFilter.length > 0 && (
												<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
													Strategy Type ({calendarStrategyTypeFilter.length})
												</span>
											)}
											{calendarStrategyFilter.length > 0 && (
												<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
													Strategy ({calendarStrategyFilter.length})
												</span>
											)}
											{calendarExchangeFilter.length > 0 && (
												<span className='px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded border border-blue-200 font-medium'>
													Exchange ({calendarExchangeFilter.length})
												</span>
											)}
										</div>
									)}
								</div>
							</div>
							<div className='flex items-center gap-2 shrink-0'>
								<button
									onClick={() => setNetPnlPlotOpen(false)}
									className='p-2 hover:bg-white/70 rounded-xl transition-colors border border-gray-200 text-gray-700'
									title='Close (Esc)'
								>
									<X className='w-4 h-4' />
								</button>
							</div>
						</div>
						<div className='flex-1 p-3 sm:p-4 bg-white'>
							<div className='grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3'>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Total
										</span>
										<span className={`text-[10px] font-bold ${netPnlPlotStats.total >= 0 ? 'text-green-600' : 'text-red-600'}`}>
											{formatInr(netPnlPlotStats.total, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Avg/Day
										</span>
										<span className={`text-[10px] font-bold ${netPnlPlotStats.avg >= 0 ? 'text-green-600' : 'text-red-600'}`}>
											{formatInr(netPnlPlotStats.avg, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex flex-col gap-0.5'>
										<div className='flex items-center justify-between gap-1.5'>
											<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
												Best Day
											</span>
											<span className='text-[10px] font-bold text-green-600'>
												{formatInr(netPnlPlotStats.max, 2)}
											</span>
										</div>
										{netPnlPlotStats.bestDayDate && (
											<div className='text-[8px] text-gray-500 text-right'>
												{new Date(
													netPnlPlotStats.bestDayDate + 'T00:00:00'
												).toLocaleDateString('en-IN', {
													day: 'numeric',
													month: 'short',
												})}
											</div>
										)}
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex flex-col gap-0.5'>
										<div className='flex items-center justify-between gap-1.5'>
											<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
												Worst Day
											</span>
											<span className='text-[10px] font-bold text-red-600'>
												{formatInr(netPnlPlotStats.min, 2)}
											</span>
										</div>
										{netPnlPlotStats.worstDayDate && (
											<div className='text-[8px] text-gray-500 text-right'>
												{new Date(
													netPnlPlotStats.worstDayDate + 'T00:00:00'
												).toLocaleDateString('en-IN', {
													day: 'numeric',
													month: 'short',
												})}
											</div>
										)}
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Win Days
										</span>
										<span className='text-[10px] font-bold text-green-600'>
											{netPnlPlotStats.posDays} <span className='text-[8px] text-gray-500 font-normal'>({netPnlPlotStats.winPercentage.toFixed(1)}%)</span>
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Loss Days
										</span>
										<span className='text-[10px] font-bold text-red-600'>
											{netPnlPlotStats.negDays} <span className='text-[8px] text-gray-500 font-normal'>({netPnlPlotStats.lossPercentage.toFixed(1)}%)</span>
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Max Win Streak
										</span>
										<span className='text-[10px] font-bold text-green-600'>
											{netPnlPlotStats.maxWinStreak} days
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Max Loss Streak
										</span>
										<span className='text-[10px] font-bold text-red-600'>
											{netPnlPlotStats.maxLossStreak} days
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Max Drawdown
										</span>
										<span className='text-[10px] font-bold text-red-600'>
											{formatInr(netPnlPlotStats.maxDrawdown, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Avg Profit
										</span>
										<span className='text-[10px] font-bold text-green-600'>
											{formatInr(netPnlPlotStats.avgProfit, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Avg Loss
										</span>
										<span className='text-[10px] font-bold text-red-600'>
											{formatInr(netPnlPlotStats.avgLoss, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Profit Factor
										</span>
										<span className={`text-[10px] font-bold ${netPnlPlotStats.profitFactor >= 1 ? 'text-green-600' : 'text-red-600'}`}>
											{netPnlPlotStats.profitFactor === Infinity ? '∞' : netPnlPlotStats.profitFactor.toFixed(2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Win/Loss Ratio
										</span>
										<span className={`text-[10px] font-bold ${netPnlPlotStats.winLossRatio >= 1 ? 'text-green-600' : 'text-red-600'}`}>
											{netPnlPlotStats.winLossRatio === Infinity ? '∞' : netPnlPlotStats.winLossRatio.toFixed(2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Expectancy
										</span>
										<span className={`text-[10px] font-bold ${netPnlPlotStats.expectancy >= 0 ? 'text-green-600' : 'text-red-600'}`}>
											{formatInr(netPnlPlotStats.expectancy, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Total Profit
										</span>
										<span className='text-[10px] font-bold text-green-600'>
											{formatInr(netPnlPlotStats.totalProfit, 2)}
										</span>
									</div>
								</div>
								<div className='rounded border border-gray-200 bg-white p-2'>
									<div className='flex items-center justify-between gap-1.5'>
										<span className='text-[9px] uppercase tracking-wide text-gray-500 font-medium'>
											Total Loss
										</span>
										<span className='text-[10px] font-bold text-red-600'>
											{formatInr(netPnlPlotStats.totalLoss, 2)}
										</span>
									</div>
								</div>
							</div>
							{netPnlPlotData.length === 0 ? (
								<div className='text-center py-10 text-gray-500 text-sm'>
									No data available
								</div>
							) : (
								<div className='rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm overflow-x-auto overflow-y-hidden'>
									<div className='h-[450px] md:h-[520px] lg:h-[600px] p-3' style={{ minWidth: '100%', width: `${Math.max(netPnlPlotData.length * 40, 800)}px` }}>
										<ResponsiveContainer
											width='100%'
											height='100%'
										>
											<LineChart
												data={netPnlPlotData}
												margin={{ top: 20, right: 30, bottom: 30, left: 50 }}
											>
												<defs>
													<linearGradient id="equityGradientModal" x1="0" y1="0" x2="0" y2="1">
														<stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8}/>
														<stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.9}/>
													</linearGradient>
												</defs>
												<CartesianGrid 
													strokeDasharray='3 3' 
													stroke='#e5e7eb' 
													strokeOpacity={0.5}
													vertical={false}
												/>
												<ReferenceLine
													y={0}
													stroke='#6b7280'
													strokeWidth={2}
													strokeDasharray='5 5'
													label={{ value: 'Break Even', position: 'insideTopRight', fill: '#6b7280', fontSize: 11 }}
												/>
												<XAxis
													dataKey='date'
													stroke='#9ca3af'
													fontSize={11}
													tick={{ fill: '#6b7280' }}
													tickLine={{ stroke: '#d1d5db' }}
													interval='preserveStartEnd'
													height={60}
													angle={-45}
													textAnchor="end"
													tickFormatter={(value) =>
														typeof value === 'string' && value.length >= 10
															? value.slice(5)
															: value
													}
												/>
												<YAxis
													stroke='#9ca3af'
													fontSize={11}
													tick={{ fill: '#6b7280' }}
													tickLine={{ stroke: '#d1d5db' }}
													width={80}
													tickFormatter={(v) => {
														const n = Number(v) || 0;
														return Math.abs(n) >= 10000000
															? `₹${(n / 10000000).toFixed(1)}Cr`
															: Math.abs(n) >= 100000
															? `₹${(n / 100000).toFixed(1)}L`
															: `₹${Math.round(n)}`;
													}}
												/>
												<Tooltip
													contentStyle={{
														backgroundColor: 'rgba(255, 255, 255, 0.98)',
														border: '1px solid #d1d5db',
														borderRadius: '8px',
														padding: '12px',
														boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
													}}
													labelStyle={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}
													itemStyle={{ color: '#4b5563', fontSize: '13px' }}
													labelFormatter={(label: any) => `Date: ${String(label)}`}
													formatter={(value: any, name: any) => {
														const v = Number(value) || 0;
														if (name === 'equityCurve') {
															return [formatInr(v, 2), 'Equity Curve'];
														}
														return [formatInr(v, 2), 'Daily P&L'];
													}}
												/>
												<Line
													type='monotone'
													dataKey='equityCurve'
													stroke='url(#equityGradientModal)'
													strokeWidth={3}
													dot={(props: any) => {
														const { cx, cy, payload } = props;
														
														if (payload.equityCurve > 0) {
															return (
																<circle
																	cx={cx}
																	cy={cy}
																	r={5}
																	fill='#10b981'
																	stroke='#fff'
																	strokeWidth={2}
																/>
															);
														} else if (payload.equityCurve < 0) {
															return (
																<circle
																	cx={cx}
																	cy={cy}
																	r={5}
																	fill='#ef4444'
																	stroke='#fff'
																	strokeWidth={2}
																/>
															);
														} else {
															return (
																<circle
																	cx={cx}
																	cy={cy}
																	r={4}
																	fill='#6b7280'
																	stroke='#fff'
																	strokeWidth={2}
																/>
															);
														}
													}}
													activeDot={{ r: 6, strokeWidth: 2, fill: '#3b82f6', stroke: '#fff' }}
													isAnimationActive={false}
												/>
											</LineChart>
										</ResponsiveContainer>
									</div>
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Day Entries Modal */}
			{dayEntriesModalOpen && (
				<div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-2'>
					<div className='bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
						{/* Header */}
						<div className='px-3 py-4 border-b border-gray-100 flex items-center justify-between'>
							<div>
								<h2 className='text-lg font-semibold text-gray-900'>
									Entries - {selectedDateKey}
								</h2>
								<div className='text-xs text-gray-500 mt-0.5'>
									{(() => {
										const d = new Date(selectedDateKey + 'T00:00:00');
										return d.toLocaleDateString('en-US', {
											weekday: 'long',
											year: 'numeric',
											month: 'long',
											day: 'numeric',
										});
									})()}
								</div>
							</div>
							<button
								onClick={() => setDayEntriesModalOpen(false)}
								className='p-1.5 hover:bg-gray-100 rounded-full transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>

						{/* Body */}
						<div className='flex-1 overflow-y-auto px-5 py-4'>
							{loadingEntries ? (
								<div className='text-center py-8 text-gray-500 text-sm'>
									Loading entries...
								</div>
							) : filteredEntries.length === 0 ? (
								<div className='text-center py-8 text-gray-500 text-sm'>
									No data entries found for {selectedDateKey}
								</div>
							) : (
								<>
									<div className='grid grid-cols-1 md:grid-cols-3 gap-3 mb-4'>
										<div>
											<label className='block text-[11px] font-medium text-gray-700 mb-1'>
												Exchange
											</label>
											<select
												value={dayEntriesExchangeFilter}
												onChange={(e) =>
													setDayEntriesExchangeFilter(e.target.value)
												}
												className='w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
											>
												<option value=''>All</option>
												{Array.from(
													new Set(
														filteredEntries
															.map((e) =>
																String(
																	e?.exchange ??
																		e?.exch ??
																		e?.market ??
																		e?.marketName ??
																		e?.market_name ??
																		e?.exchangeName ??
																		e?.exchange_name ??
																		''
																).trim()
															)
															.filter(Boolean)
													)
												)
													.sort()
													.map((v) => (
														<option
															key={v}
															value={v}
														>
															{v}
														</option>
													))}
											</select>
										</div>
										<div>
											<label className='block text-[11px] font-medium text-gray-700 mb-1'>
												Strategy
											</label>
											<select
												value={dayEntriesStrategyFilter}
												onChange={(e) =>
													setDayEntriesStrategyFilter(e.target.value)
												}
												className='w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
											>
												<option value=''>All</option>
												{Array.from(
													new Set(
														filteredEntries
															.map((e) =>
																String(
																	e?.strategy ??
																		e?.strategyName ??
																		e?.strategy_name ??
																		''
																).trim()
															)
															.filter(Boolean)
													)
												)
													.sort()
													.map((v) => (
														<option
															key={v}
															value={v}
														>
															{v}
														</option>
													))}
											</select>
										</div>
										<div>
											<label className='block text-[11px] font-medium text-gray-700 mb-1'>
												Broker
											</label>
											<select
												value={dayEntriesBrokerFilter}
												onChange={(e) =>
													setDayEntriesBrokerFilter(e.target.value)
												}
												className='w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
											>
												<option value=''>All</option>
												{Array.from(
													new Set(
														filteredEntries
															.map((e) =>
																String(
																	e?.broker ??
																		e?.brokerName ??
																		e?.broker_name ??
																		''
																).trim()
															)
															.filter(Boolean)
													)
												)
													.sort()
													.map((v) => (
														<option
															key={v}
															value={v}
														>
															{v}
														</option>
													))}
											</select>
										</div>
									</div>

									<div className='text-[11px] text-gray-500 mb-3'>
										Showing {dayEntriesModalFiltered.length} of{' '}
										{filteredEntries.length}
									</div>

									{dayEntriesModalFiltered.length === 0 ? (
										<div className='text-center py-8 text-gray-500 text-sm'>
											No entries match the selected filters
										</div>
									) : (
										<div className='overflow-x-auto'>
											<table className='w-full text-xs'>
												<thead className='bg-gray-50 border-b border-gray-200'>
													<tr>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('date')}
														>
															<div className='flex items-center gap-1'>
																Date
																{sortField === 'date' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('broker')}
														>
															<div className='flex items-center gap-1'>
																Broker
																{sortField === 'broker' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('market')}
														>
															<div className='flex items-center gap-1'>
																Market
																{sortField === 'market' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('server')}
														>
															<div className='flex items-center gap-1'>
																Server
																{sortField === 'server' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('user')}
														>
															<div className='flex items-center gap-1'>
																User
																{sortField === 'user' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('strategy')}
														>
															<div className='flex items-center gap-1'>
																Strategy
																{sortField === 'strategy' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('strategyType')}
														>
															<div className='flex items-center gap-1'>
																Strategy Type
																{sortField === 'strategyType' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-left font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('instrument')}
														>
															<div className='flex items-center gap-1'>
																Instrument
																{sortField === 'instrument' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('grossPnl')}
														>
															<div className='flex items-center justify-end gap-1'>
																Gross P&L
																{sortField === 'grossPnl' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('cost')}
														>
															<div className='flex items-center justify-end gap-1'>
																Cost
																{sortField === 'cost' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th
															className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors'
															onClick={() => handleSort('netPnl')}
														>
															<div className='flex items-center justify-end gap-1'>
																Net P&L
																{sortField === 'netPnl' &&
																	(sortDirection === 'asc' ? (
																		<ChevronUp className='w-3 h-3 text-blue-600' />
																	) : (
																		<ChevronDown className='w-3 h-3 text-blue-600' />
																	))}
															</div>
														</th>
														<th className='px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap'>
															Actions
														</th>
													</tr>
												</thead>
												<tbody className='divide-y divide-gray-100'>
													{dayEntriesModalSorted.map((entry: any) => (
														<tr
															key={entry.id}
															className='hover:bg-gray-50 transition-colors'
														>
															<td className='px-3 py-2 text-gray-900 whitespace-nowrap'>
																{entryDateKey(entry)}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{entry.broker ||
																	entry.brokerName ||
																	entry.broker_name ||
																	'-'}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{entry.market ||
																	entry.marketName ||
																	entry.market_name ||
																	'-'}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{(
																	entry.serverno ||
																	entry.serverNo ||
																	entry.server_no ||
																	'-'
																).toString()}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{entryUserKey(entry) || '-'}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{entry.strategy ||
																	entry.strategyName ||
																	entry.strategy_name ||
																	'-'}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{(
																	entry.strategyType ||
																	entry.strategy_type ||
																	entry.strategyTypeName ||
																	'-'
																).toString()}
															</td>
															<td className='px-3 py-2 text-gray-700 whitespace-nowrap'>
																{entry.instrument ||
																	entry.instrumentName ||
																	entry.instrument_name ||
																	'-'}
															</td>
															<td className='px-3 py-2 text-right text-gray-700 whitespace-nowrap'>
																₹
																{(
																	parseFloat(
																		entry.grosspnl ||
																			entry.grossPnl ||
																			entry.gross_pnl ||
																			'0'
																	) || 0
																).toLocaleString('en-IN', {
																	maximumFractionDigits: 2,
																})}
															</td>
															<td className='px-3 py-2 text-right text-gray-700 whitespace-nowrap'>
																₹
																{(
																	parseFloat(entry.cost || '0') || 0
																).toLocaleString('en-IN', {
																	maximumFractionDigits: 2,
																})}
															</td>
															<td
																className={`px-3 py-2 text-right font-medium whitespace-nowrap ${
																	entryNetPnl(entry) >= 0
																		? 'text-green-600'
																		: 'text-red-600'
																}`}
															>
																₹
																{Math.abs(entryNetPnl(entry)).toLocaleString(
																	'en-IN',
																	{
																		maximumFractionDigits: 2,
																	}
																)}
																{entryNetPnl(entry) >= 0 ? '+' : '-'}
															</td>
															<td className='px-3 py-2 text-right whitespace-nowrap'>
																<div className='flex items-center justify-end gap-1'>
																	<button
																		onClick={() => handleView(entry.id)}
																		className='p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors'
																		title='View'
																	>
																		<Eye className='w-3.5 h-3.5' />
																	</button>
																	<button
																		onClick={() => handleEdit(entry)}
																		className='p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors'
																		title='Edit'
																	>
																		<Edit2 className='w-3.5 h-3.5' />
																	</button>
																	<button
																		onClick={() => handleDelete(entry.id)}
																		className='p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors'
																		title='Delete'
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
									)}
								</>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Modal */}
			{showModal && (
				<div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col'>
						{/* Header */}
						<div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between'>
							<h2 className='text-lg font-semibold text-gray-900'>
								New Data Entry
							</h2>
							<button
								onClick={() => setShowModal(false)}
								className='p-1.5 hover:bg-gray-100 rounded-full transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>

						{/* Form */}
						<form
							onSubmit={handleSubmit}
							className='flex-1 overflow-y-auto px-6 py-4'
						>
							<div className='space-y-4'>
								{/* Row 1: Broker + Server */}
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Broker *
										</label>
										<select
											value={formData.broker}
											onChange={(e) => {
												const selectedBrokerName = e.target.value;
												const selectedBroker = brokers.find(
													(b) =>
														(b.name || b.broker_name) === selectedBrokerName
												);
												setFormData({
													...formData,
													broker: selectedBrokerName,
													brokerId:
														selectedBroker?.id ||
														selectedBroker?.broker_id ||
														'',
													serverNo: '',
													serverId: '',
													serverIp: '',
													serverIpId: '',
													userId: '',
													dealerId: '',
													entityMappingId: '',
												});
											}}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										>
											<option value=''>Select Broker</option>
											{brokers.map((b) => (
												<option
													key={b.id || b.broker_id}
													value={b.name || b.broker_name}
												>
													{b.name || b.broker_name}
												</option>
											))}
										</select>
									</div>

									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Server *
										</label>
										<select
											value={formData.serverNo}
											onChange={(e) => {
												const selectedServerName = e.target.value;
												const selectedServer = filteredServers.find(
													(s) =>
														(s.server_name || s.name || s.code) ===
														selectedServerName
												);
												setFormData({
													...formData,
													serverNo: selectedServerName,
													serverId:
														selectedServer?.id ||
														selectedServer?.server_id ||
														'',
													serverIp: '',
													serverIpId: '',
													userId: '',
													dealerId: '',
													entityMappingId: '',
												});
											}}
											required
											disabled={!formData.broker}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white disabled:bg-gray-50 disabled:text-gray-400'
										>
											<option value=''>Select Server</option>
											{filteredServers.map((s) => (
												<option
													key={s.id || s.server_id}
													value={s.server_name || s.name || s.code}
												>
													{s.server_name || s.name || s.code}
												</option>
											))}
										</select>
									</div>
								</div>

								{/* Row 2: Server IP + User ID */}
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Client code *
										</label>
										<select
											value={formData.serverIp}
											onChange={(e) => {
												const selectedIpValue = e.target.value;
												const selectedIp = filteredServerIps.find(
													(ip) =>
														(ip.ipAddress || ip.client_code) === selectedIpValue
												);
												setFormData({
													...formData,
													serverIp: selectedIpValue,
													serverIpId:
														selectedIp?.id || selectedIp?.server_ip_id || '',
													userId: '',
													dealerId: '',
													entityMappingId: '',
												});
											}}
											required
											disabled={
												!formData.serverNo || filteredServerIps.length === 0
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white disabled:bg-gray-50 disabled:text-gray-400'
										>
											<option value=''>Select Server IP</option>
											{filteredServerIps.map((ip) => (
												<option
													key={ip.id}
													value={ip.ipAddress || ip.client_code}
												>
													{ip.ipAddress || ip.client_code}{' '}
													{ip.client_name ? `(${ip.client_name})` : ''}
												</option>
											))}
										</select>
									</div>

									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											User ID *
										</label>
										<select
											value={formData.userId}
											onChange={(e) => {
												const selectedUserId = e.target.value;
												const selectedUser = filteredUsers.find(
													(u) =>
														(u.user_id || u.code || u.id) === selectedUserId ||
														(u.user_id || u.code || u.id)?.toString() ===
															selectedUserId
												);

												// Find the entity mapping for this user
												const userIdToMatch = (
													selectedUser?.dealer_id ||
													selectedUser?.id ||
													selectedUser?.user_id
												)?.toString();
												const serverIpIdToMatch =
													formData.serverIpId?.toString();

												const mapping = entityMappings.find((m: any) => {
													const mappingUserId = (
														m.dealerId ||
														m.dealer_id ||
														m.userId ||
														m.user_id
													)?.toString();
													const mappingServerIpId = (
														m.serverIpId || m.server_ip_id
													)?.toString();
													return (
														mappingUserId === userIdToMatch &&
														mappingServerIpId === serverIpIdToMatch
													);
												});

												setFormData({
													...formData,
													userId: selectedUserId,
													dealerId:
														selectedUser?.dealer_id ||
														selectedUser?.id ||
														selectedUser?.user_id ||
														'',
													entityMappingId:
														mapping?.id || mapping?.entity_mapping_id || '',
												});
											}}
											required
											disabled={
												!formData.serverIp || filteredUsers.length === 0
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white disabled:bg-gray-50 disabled:text-gray-400'
										>
											<option value=''>Select User</option>
											{filteredUsers.map((u) => {
												const odUserId = u.user_id || u.code || u.id;
												const username = u.username || u.name;
												return (
													<option
														key={u.id || u.user_id}
														value={odUserId}
													>
														{odUserId} {username ? `(${username})` : ''}
													</option>
												);
											})}
										</select>
									</div>
								</div>

								{/* Row 3: Exchange */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1.5'>
										Exchange *
									</label>
									<select
										value={formData.market}
										onChange={(e) =>
											setFormData({ ...formData, market: e.target.value })
										}
										required
										disabled={!formData.serverNo}
										className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white disabled:bg-gray-50 disabled:text-gray-400'
									>
										<option value=''>Select Market</option>
										{exchanges.map((e) => (
											<option
												key={e.id || e.exchange_id}
												value={e.exchange_name || e.name}
											>
												{e.exchange_name || e.name}
											</option>
										))}
									</select>
								</div>

								{/* Row 4: Strategy & Strategy Type */}
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Strategy *
										</label>
										<select
											value={formData.strategy}
											onChange={(e) =>
												setFormData({ ...formData, strategy: e.target.value })
											}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										>
											<option value=''>Select Strategy</option>
											{strategies.map((s) => (
												<option
													key={s.id || s.strategy_id}
													value={s.strategy_name || s.name}
												>
													{s.strategy_name || s.name}
												</option>
											))}
										</select>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Strategy Type *
										</label>
										<select
											value={formData.strategyType}
											onChange={(e) =>
												setFormData({
													...formData,
													strategyType: e.target.value,
												})
											}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										>
											<option value=''>Select Strategy Type</option>
											{strategyTypes.map((st) => (
												<option
													key={st.id || st.strategy_type_id}
													value={st.strategytype_name || st.name}
												>
													{st.strategytype_name || st.name}
												</option>
											))}
										</select>
									</div>
								</div>

								{/* Row 4: Margin, Counter & Instrument */}
								<div className='grid grid-cols-3 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Margin Allocated *
										</label>
										<input
											type='number'
											value={formData.marginAllocated}
											onChange={(e) =>
												setFormData({
													...formData,
													marginAllocated: e.target.value,
												})
											}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Counter
										</label>
										<input
											type='number'
											value={formData.counter}
											onChange={(e) =>
												setFormData({
													...formData,
													counter: e.target.value,
												})
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Instrument *
										</label>
										<select
											value={formData.instrument}
											onChange={(e) =>
												setFormData({ ...formData, instrument: e.target.value })
											}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										>
											<option value=''>Select Instrument</option>
											{instruments.map((i) => (
												<option
													key={i.id || i.instrument_id}
													value={i.instrument_name || i.name}
												>
													{i.instrument_name || i.name}
												</option>
											))}
										</select>
									</div>
								</div>

								{/* Row 5: Tags (multiselect) & Date */}
								<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Tags
										</label>
										<MultiSelectDropdown
											label='Tags'
											allLabel='Select tags'
											options={tagOptions}
											selected={formData.tags}
											setSelected={(next) =>
												setFormData({ ...formData, tags: next })
											}
											minWidthClass='w-full py-2 text-sm'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Date *
										</label>
										<input
											type='date'
											value={formData.date}
											onChange={(e) =>
												setFormData({ ...formData, date: e.target.value })
											}
											required
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
								</div>

								{/* Row 6: High, Low, DTE */}
								<div className='grid grid-cols-3 gap-3'>
									{/* <div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											High
										</label>
										<input
											type='number'
											value={formData.high}
											onChange={(e) =>
												setFormData({ ...formData, high: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div> */}
									{/* <div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Low
										</label>
										<input
											type='number'
											value={formData.low}
											onChange={(e) =>
												setFormData({ ...formData, low: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div> */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											DTE
										</label>
										<input
											type='number'
											value={formData.dte}
											onChange={(e) =>
												setFormData({ ...formData, dte: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
								</div>

								{/* Row 7: Turnover, Gross PnL, Cost */}
								<div className='grid grid-cols-3 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Turnover
										</label>
										<input
											type='number'
											value={formData.turnover}
											onChange={(e) =>
												setFormData({ ...formData, turnover: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Gross PnL
										</label>
										<input
											type='number'
											step='0.01'
											value={formData.grossPnl}
											onChange={(e) =>
												setFormData({ ...formData, grossPnl: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Cost
										</label>
										<input
											type='number'
											step='0.01'
											value={formData.cost}
											onChange={(e) =>
												setFormData({ ...formData, cost: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
								</div>

								{/* Row 8: Net PnL & Backtest PnL */}
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Net PnL
										</label>
										<input
											type='number'
											step='0.01'
											value={formData.netPnl}
											readOnly
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-600'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Backtest PnL
										</label>
										<input
											type='number'
											step='0.01'
											value={formData.backtestPnl}
											onChange={(e) =>
												setFormData({
													...formData,
													backtestPnl: e.target.value,
												})
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white'
										/>
									</div>
								</div>

								{/* Row 9: Comments */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1.5'>
										Comments
									</label>
									<textarea
										value={formData.comments}
										onChange={(e) =>
											setFormData({ ...formData, comments: e.target.value })
										}
										rows={3}
										className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white resize-none'
									/>
								</div>

								{/* Row 10: File Uploads */}
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											Screenshot (optional)
										</label>
										<input
											type='file'
											accept='image/*'
											onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
												setFormData({
													...formData,
													screenshot: e.target.files?.[0] || null,
												})
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200'
										/>
									</div>
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-1.5'>
											CSV File (optional)
										</label>
										<input
											type='file'
											accept='.csv'
											onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
												setFormData({
													...formData,
													csvFile: e.target.files?.[0] || null,
												})
											}
											className='w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200'
										/>
									</div>
								</div>
							</div>

							{/* Footer */}
							<div className='flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-100'>
								<button
									type='button'
									onClick={() => {
										setShowModal(false);
										setEditingEntryId(null);
									}}
									className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Cancel
								</button>
								<button
									type='submit'
									disabled={submitting}
									className='px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
								>
									{submitting
										? editingEntryId
											? 'Updating...'
											: 'Creating...'
										: editingEntryId
										? 'Update Entry'
										: 'Create Entry'}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* View Entry Modal */}
			{viewingEntry && (
				<div className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[80] p-4'>
					<div className='bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col'>
						<div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between'>
							<h2 className='text-lg font-semibold text-gray-900'>
								Data Entry Details
							</h2>
							<div className='text-[11px] text-gray-500 mt-0.5'>
								{
									(entryDateKey(viewingEntry) ||
										viewingEntry?.date ||
										'-') as any
								}
								{' · '}
								{entryUserKey(viewingEntry) ||
									viewingEntry?.userId ||
									viewingEntry?.user_id ||
									viewingEntry?.userid ||
									'-'}
							</div>
							<button
								onClick={() => setViewingEntry(null)}
								className='p-1.5 hover:bg-gray-100 rounded-full transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>
						<div className='flex-1 overflow-y-auto px-6 py-4'>
							<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								<div className='md:col-span-2 bg-gray-50 border border-gray-100 rounded-xl p-4'>
									<div className='text-xs font-semibold text-gray-900 mb-3'>
										Details
									</div>
									<div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm'>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>Date</div>
											<div className='font-medium text-gray-900'>
												{entryDateKey(viewingEntry) ||
													viewingEntry?.date ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Broker
											</div>
											<div className='font-medium text-gray-900'>
												{viewingEntry?.broker ||
													viewingEntry?.brokerName ||
													viewingEntry?.broker_name ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Market
											</div>
											<div className='font-medium text-gray-900'>
												{viewingEntry?.market ||
													viewingEntry?.marketName ||
													viewingEntry?.market_name ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Exchange
											</div>
											<div className='font-medium text-gray-900'>
												{(
													viewingEntry?.exchange ??
													viewingEntry?.exch ??
													viewingEntry?.exchangeName ??
													viewingEntry?.exchange_name ??
													'-'
												).toString()}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Server
											</div>
											<div className='font-medium text-gray-900'>
												{(
													viewingEntry?.serverno ||
													viewingEntry?.serverNo ||
													viewingEntry?.server_no ||
													'-'
												).toString()}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>User</div>
											<div className='font-medium text-gray-900'>
												{entryUserKey(viewingEntry) ||
													viewingEntry?.userId ||
													viewingEntry?.user_id ||
													viewingEntry?.userid ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Strategy
											</div>
											<div className='font-medium text-gray-900'>
												{viewingEntry?.strategy ||
													viewingEntry?.strategyName ||
													viewingEntry?.strategy_name ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Strategy Type
											</div>
											<div className='font-medium text-gray-900'>
												{(
													viewingEntry?.strategyType ||
													viewingEntry?.strategy_type ||
													viewingEntry?.strategyTypeName ||
													'-'
												).toString()}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Instrument
											</div>
											<div className='font-medium text-gray-900'>
												{viewingEntry?.instrument ||
													viewingEntry?.instrumentName ||
													viewingEntry?.instrument_name ||
													'-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>Tag</div>
											<div className='font-medium text-gray-900'>
												{Array.isArray(viewingEntry?.tags)
													? viewingEntry.tags.join(', ')
													: viewingEntry?.tag || viewingEntry?.tags || '-'}
											</div>
										</div>
										<div>
											<div className='text-[11px] text-gray-500 mb-1'>
												Turnover
											</div>
											<div className='font-medium text-gray-900'>
												{(() => {
													const raw =
														viewingEntry?.turnover ??
														viewingEntry?.turnOver ??
														viewingEntry?.turn_over;
													if (
														raw === null ||
														raw === undefined ||
														String(raw).trim() === ''
													)
														return '-';
													const n = parseFloat(String(raw));
													return Number.isNaN(n)
														? String(raw)
														: n.toLocaleString('en-IN', {
																maximumFractionDigits: 2,
														  });
												})()}
											</div>
										</div>
									</div>

									{(viewingEntry?.comments || viewingEntry?.comment) && (
										<div className='mt-3'>
											<div className='text-[11px] text-gray-500 mb-1'>
												Comments
											</div>
											<div className='text-sm font-medium text-gray-900 break-words'>
												{viewingEntry?.comments || viewingEntry?.comment}
											</div>
										</div>
									)}
								</div>

								<div className='bg-white border border-gray-200 rounded-xl p-4'>
									<div className='text-xs font-semibold text-gray-900 mb-3'>
										Financials
									</div>
									<div className='space-y-2.5 text-sm'>
										<div className='flex items-center justify-between'>
											<span className='text-gray-600'>Net P&L</span>
											<span
												className={`font-semibold ${
													entryNetPnl(viewingEntry) >= 0
														? 'text-green-600'
														: 'text-red-600'
												}`}
											>
												{entryNetPnl(viewingEntry) < 0 ? '-' : ''}₹
												{Math.abs(entryNetPnl(viewingEntry)).toLocaleString(
													'en-IN',
													{
														minimumFractionDigits: 2,
														maximumFractionDigits: 2,
													}
												)}
											</span>
										</div>
										<div className='flex items-center justify-between'>
											<span className='text-gray-600'>Gross P&L</span>
											<span className='font-semibold text-gray-900'>
												₹
												{Math.abs(entryGrossPnl(viewingEntry)).toLocaleString(
													'en-IN',
													{
														maximumFractionDigits: 2,
													}
												)}
											</span>
										</div>
										<div className='flex items-center justify-between'>
											<span className='text-gray-600'>Cost</span>
											<span className='font-semibold text-gray-900'>
												₹
												{entryCost(viewingEntry).toLocaleString('en-IN', {
													maximumFractionDigits: 2,
												})}
											</span>
										</div>
										<div className='flex items-center justify-between'>
											<span className='text-gray-600'>Margin Allocated</span>
											<span className='font-semibold text-blue-600'>
												₹
												{entryMarginAllocated(viewingEntry).toLocaleString(
													'en-IN',
													{
														maximumFractionDigits: 0,
													}
												)}
											</span>
										</div>
									</div>
								</div>

								<div className='md:col-span-3 bg-white border border-gray-200 rounded-xl p-4'>
									<div className='text-xs font-semibold text-gray-900 mb-3'>
										All Fields
									</div>
									{viewingEntryExtraFields.length === 0 ? (
										<div className='text-sm text-gray-500'>
											No additional fields
										</div>
									) : (
										<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
											{viewingEntryExtraFields.map(({ key, value }) => {
												const v = formatViewingEntryValue(value);
												const isObject = v && typeof v === 'object';
												return (
													<div
														key={key}
														className='bg-gray-50 border border-gray-100 rounded-xl p-3'
													>
														<div className='text-[11px] text-gray-500 mb-1 break-all'>
															{key}
														</div>
														{isObject ? (
															<pre className='text-[11px] font-medium text-gray-900 max-h-48 overflow-auto whitespace-pre-wrap break-words'>
																{JSON.stringify(v, null, 2)}
															</pre>
														) : (
															<div className='text-sm font-medium text-gray-900 break-words'>
																{String(v)}
															</div>
														)}
													</div>
												);
											})}
										</div>
									)}
								</div>
							</div>
						</div>
						<div className='px-6 py-4 border-t border-gray-100 flex justify-end'>
							<button
								onClick={() => setViewingEntry(null)}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Analytics Modal */}
			<TradingAnalyticsModal
				isOpen={analyticsOpen}
				onClose={() => setAnalyticsOpen(false)}
				cycleEntries={cycleEntries}
				entryNetPnl={entryNetPnl}
				entryGrossPnl={entryGrossPnl}
				entryCost={entryCost}
				entryUserKey={entryUserKey}
				entryDateKey={entryDateKey}
				startDate={hierarchyStartDate || dateKeyLocal(cycleStart)}
				endDate={hierarchyEndDate || dateKeyLocal(cycleEnd)}
			/>
		</div>
	);
};

export default TradingDataEntryDev;
