import { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Trash2, X } from 'lucide-react';

/** Local YYYY-MM-DD (same as TradingDataEntryDev) */
const dateKeyLocal = (d: Date) => {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
};

/** First and last calendar day of the month (local), as YYYY-MM-DD. */
function monthRangeDateKeys(
	year: number,
	monthIndex: number
): { start: string; end: string } {
	const first = new Date(year, monthIndex, 1);
	const last = new Date(year, monthIndex + 1, 0);
	return { start: dateKeyLocal(first), end: dateKeyLocal(last) };
}

/** Gregorian month grid (Sun–Sat weeks), same layout as TradingDataEntryDev calendar */
function buildMonthWeeks(year: number, month: number): (Date | null)[][] {
	const first = new Date(year, month, 1);
	const last = new Date(year, month + 1, 0);
	const weeks: (Date | null)[][] = [];
	let week: (Date | null)[] = [];
	for (let i = 0; i < first.getDay(); i++) week.push(null);
	const cur = new Date(first);
	while (cur <= last) {
		week.push(new Date(cur));
		if (week.length === 7) {
			weeks.push(week);
			week = [];
		}
		cur.setDate(cur.getDate() + 1);
	}
	if (week.length) {
		while (week.length < 7) week.push(null);
		weeks.push(week);
	}
	return weeks;
}

type EntryRecord = Record<string, unknown>;

const entryDateKey = (entry: EntryRecord): string => {
	const raw =
		entry?.date ??
		entry?.trade_date ??
		entry?.tradeDate ??
		entry?.entry_date ??
		entry?.entryDate ??
		entry?.created_at ??
		entry?.createdAt;
	if (!raw) return '';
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
		const ts = Date.parse(s);
		if (!Number.isNaN(ts)) return dateKeyLocal(new Date(ts));
		return '';
	}
	try {
		return dateKeyLocal(new Date(raw as string | number | Date));
	} catch {
		return '';
	}
};

const entryNetPnl = (entry: EntryRecord) => {
	const raw = entry?.netpnl ?? entry?.net_pnl ?? entry?.netPnl ?? '0';
	const n = parseFloat(String(raw));
	return Number.isNaN(n) ? 0 : n;
};

const entryUserKey = (entry: EntryRecord) => {
	const raw =
		entry?.userid ??
		entry?.user_id ??
		entry?.userId ??
		entry?.userIdId ??
		entry?.user ??
		entry?.username ??
		entry?.dealerid ??
		entry?.dealer_id ??
		entry?.dealerId;
	if (raw === null || raw === undefined) return '';
	return String(raw).trim();
};

const modalFormatPnl = (value: number) =>
	`₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
const modalPnlClass = (value: number) =>
	value >= 0 ? 'text-green-700' : 'text-red-700';

/** First present value from entry (null / undefined / '' treated as missing). */
function pickEntryField(entry: EntryRecord, keys: string[]): unknown {
	for (const k of keys) {
		if (!Object.prototype.hasOwnProperty.call(entry, k)) continue;
		const v = entry[k];
		if (v !== undefined && v !== null && v !== '') return v;
	}
	return undefined;
}

type DayModalColFormat =
	| 'text'
	| 'date'
	| 'datetime'
	| 'pnl'
	| 'money'
	| 'currency0'
	| 'currency2'
	| 'number';

const DAY_ENTRY_MODAL_COLUMNS: {
	keys: string[];
	label: string;
	format: DayModalColFormat;
	align?: 'left' | 'right';
}[] = [
	{ keys: ['id'], label: 'ID', format: 'text' },
	{ keys: ['date', 'trade_date', 'tradeDate'], label: 'Date', format: 'date' },
	{ keys: ['userid', 'user_id', 'userId'], label: 'User ID', format: 'text' },
	{
		keys: ['useridid', 'user_id_id', 'userIdId'],
		label: 'User ID UUID',
		format: 'text',
	},
	{ keys: ['user_name', 'userName'], label: 'User name', format: 'text' },
	{ keys: ['user_email', 'userEmail'], label: 'User email', format: 'text' },
	{ keys: ['user_data', 'userData'], label: 'User data', format: 'text' },
	{
		keys: ['dealerid', 'dealer_id', 'dealerId'],
		label: 'Dealer ID',
		format: 'text',
	},
	{ keys: ['broker'], label: 'Broker', format: 'text' },
	{ keys: ['brokerid', 'broker_id', 'brokerId'], label: 'Broker ID', format: 'text' },
	{
		keys: ['broker_margin', 'brokerMargin'],
		label: 'Broker margin',
		format: 'currency0',
		align: 'right',
	},
	{ keys: ['interest'], label: 'Interest', format: 'number', align: 'right' },
	{
		keys: ['broker_sharing', 'brokerSharing'],
		label: 'Broker sharing',
		format: 'number',
		align: 'right',
	},
	{ keys: ['market'], label: 'Market', format: 'text' },
	{ keys: ['strategy'], label: 'Strategy', format: 'text' },
	{
		keys: ['strategyid', 'strategy_id', 'strategyId'],
		label: 'Strategy ID',
		format: 'text',
	},
	{
		keys: ['strategytype', 'strategy_type', 'strategyType'],
		label: 'Strategy type',
		format: 'text',
	},
	{
		keys: ['strategytypeid', 'strategy_type_id', 'strategyTypeId'],
		label: 'Strategy type ID',
		format: 'text',
	},
	{ keys: ['instrument'], label: 'Instrument', format: 'text' },
	{
		keys: ['instrumentid', 'instrument_id', 'instrumentId'],
		label: 'Instrument ID',
		format: 'text',
	},
	{ keys: ['tag'], label: 'Tag', format: 'text' },
	{ keys: ['tagid', 'tag_id', 'tagId'], label: 'Tag ID', format: 'text' },
	{
		keys: ['serverid', 'server_id', 'serverId'],
		label: 'Server ID',
		format: 'text',
		align: 'right',
	},
	{ keys: ['serverno', 'server_no', 'serverNo'], label: 'Server no', format: 'text' },
	{
		keys: ['servernoid', 'server_no_id', 'serverNoId'],
		label: 'Server no ID',
		format: 'text',
	},
	{
		keys: ['serveripid', 'server_ip_id', 'serverIpId'],
		label: 'Server IP ID',
		format: 'text',
	},
	{
		keys: ['server_rent', 'serverRent'],
		label: 'Server rent',
		format: 'money',
		align: 'right',
	},
	{
		keys: ['line_charge', 'lineCharge'],
		label: 'Line charge',
		format: 'money',
		align: 'right',
	},
	{
		keys: ['rack_charge', 'rackCharge'],
		label: 'Rack charge',
		format: 'money',
		align: 'right',
	},
	{
		keys: ['entitymappingid', 'entity_mapping_id', 'entityMappingId'],
		label: 'Entity mapping ID',
		format: 'text',
	},
	{
		keys: ['marginallocated', 'margin_allocated', 'marginAllocated'],
		label: 'Margin allocated',
		format: 'currency0',
		align: 'right',
	},
	{ keys: ['turnover'], label: 'Turnover', format: 'currency2', align: 'right' },
	{
		keys: ['grosspnl', 'gross_pnl', 'grossPnl'],
		label: 'Gross P&L',
		format: 'pnl',
		align: 'right',
	},
	{ keys: ['cost'], label: 'Cost', format: 'money', align: 'right' },
	{
		keys: ['netpnl', 'net_pnl', 'netPnl'],
		label: 'Net P&L',
		format: 'pnl',
		align: 'right',
	},
	{
		keys: ['backtestpnl', 'backtest_pnl', 'backtestPnl'],
		label: 'Backtest P&L',
		format: 'pnl',
		align: 'right',
	},
	{ keys: ['high'], label: 'High', format: 'money', align: 'right' },
	{ keys: ['low'], label: 'Low', format: 'money', align: 'right' },
	{ keys: ['dte'], label: 'DTE', format: 'number', align: 'right' },
	{ keys: ['counter'], label: 'Counter', format: 'text' },
	{ keys: ['comments'], label: 'Comments', format: 'text' },
	{ keys: ['screenshot'], label: 'Screenshot', format: 'text' },
	{ keys: ['csvfile', 'csv_file', 'csvFile'], label: 'CSV file', format: 'text' },
	{
		keys: ['createdat', 'created_at', 'createdAt'],
		label: 'Created',
		format: 'datetime',
	},
	{
		keys: ['updatedat', 'updated_at', 'updatedAt'],
		label: 'Updated',
		format: 'datetime',
	},
];

function formatDayModalCell(
	raw: unknown,
	format: DayModalColFormat
): { text: string; className: string } {
	if (raw === undefined || raw === null || raw === '') {
		return { text: '—', className: 'text-gray-600' };
	}

	if (format === 'text') {
		const s = String(raw);
		return { text: s, className: 'text-gray-900' };
	}

	if (format === 'date') {
		const s = String(raw);
		if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
			return { text: s.slice(0, 10), className: 'text-gray-900' };
		}
		const t = Date.parse(s);
		if (!Number.isNaN(t)) {
			return {
				text: dateKeyLocal(new Date(t)),
				className: 'text-gray-900',
			};
		}
		return { text: s, className: 'text-gray-900' };
	}

	if (format === 'datetime') {
		const s = String(raw);
		const t = Date.parse(s);
		if (!Number.isNaN(t)) {
			return {
				text: new Date(t).toLocaleString('en-IN', {
					year: 'numeric',
					month: 'short',
					day: 'numeric',
					hour: '2-digit',
					minute: '2-digit',
					second: '2-digit',
				}),
				className: 'text-gray-900',
			};
		}
		return { text: s, className: 'text-gray-900' };
	}

	const n = parseFloat(String(raw));
	const numOk = !Number.isNaN(n);

	if (format === 'number') {
		if (!numOk) return { text: String(raw), className: 'text-gray-900' };
		return {
			text: n.toLocaleString('en-IN', { maximumFractionDigits: 6 }),
			className: 'text-gray-900',
		};
	}

	if (format === 'currency0') {
		if (!numOk) return { text: String(raw), className: 'text-gray-900' };
		return {
			text: `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
			className: 'text-gray-900',
		};
	}

	if (format === 'currency2') {
		if (!numOk) return { text: String(raw), className: 'text-gray-900' };
		return {
			text: `₹${n.toLocaleString('en-IN', {
				maximumFractionDigits: 2,
				minimumFractionDigits: 2,
			})}`,
			className: 'text-gray-900',
		};
	}

	if (format === 'money') {
		if (!numOk) return { text: String(raw), className: 'text-gray-900' };
		return { text: modalFormatPnl(n), className: 'text-gray-800' };
	}

	if (format === 'pnl') {
		if (!numOk) return { text: String(raw), className: 'text-gray-900' };
		return { text: modalFormatPnl(n), className: modalPnlClass(n) };
	}

	return { text: String(raw), className: 'text-gray-900' };
}

function entryRowId(entry: EntryRecord): string {
	return String(entry.id ?? entry.entry_id ?? '').trim();
}

export type DataEntryCalendarProps = {
	/** Same entries as the table (e.g. displayEntries) */
	entries: EntryRecord[];
	/** Table “From” date — YYYY-MM-DD (must match EmployeeDataEntry startDate) */
	rangeStart: string;
	/** Table “To” date — YYYY-MM-DD (must match EmployeeDataEntry endDate) */
	rangeEnd: string;
	onNavigateMonth?: (range: { start: string; end: string }) => void;
	onEditEntry?: (entry: EntryRecord) => void;
	onDeleteEntry?: (entryId: string) => void;
	deletingEntryId?: string | null;
};

/**
 * Month calendar driven by the same date range and rows as the entries table.
 */
export default function DataEntryCalendar({
	entries,
	rangeStart,
	rangeEnd,
	onNavigateMonth,
	onEditEntry,
	onDeleteEntry,
	deletingEntryId,
}: DataEntryCalendarProps) {
	const showRowActions = !!(onEditEntry || onDeleteEntry);
	const [selectedDateKey, setSelectedDateKey] = useState<string>(
		dateKeyLocal(new Date())
	);
	const [currentMonth, setCurrentMonth] = useState(() => {
		const anchor = new Date(
			`${rangeEnd || dateKeyLocal(new Date())}T12:00:00`
		);
		return new Date(anchor.getFullYear(), anchor.getMonth(), 1);
	});
	const [hoveredPopup, setHoveredPopup] = useState<{
		key: string;
		position: { top: number; left: number };
		summary: {
			netPnl: number;
			grossPnl: number;
			cost: number;
			margin: number;
			users: number;
		};
		day: Date;
	} | null>(null);
	const [dayEntriesModalOpen, setDayEntriesModalOpen] = useState(false);
	const [dayEntriesModalDateKey, setDayEntriesModalDateKey] = useState('');
	const popupTimeoutRef = useRef<number | null>(null);
	const calendarGridRef = useRef<HTMLDivElement>(null);

	const openDayEntriesModal = useCallback((dateKey: string) => {
		setDayEntriesModalDateKey(dateKey);
		setSelectedDateKey(dateKey);
		setDayEntriesModalOpen(true);
		setHoveredPopup(null);
	}, []);

	useEffect(() => {
		if (!dayEntriesModalOpen) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setDayEntriesModalOpen(false);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [dayEntriesModalOpen]);

	/** Only rows that fall in the table’s From/To window (same as API + table) */
	const entriesInRange = useMemo(() => {
		if (!rangeStart || !rangeEnd) return entries;
		return entries.filter((e) => {
			const k = entryDateKey(e);
			if (!k) return false;
			return k >= rangeStart && k <= rangeEnd;
		});
	}, [entries, rangeStart, rangeEnd]);

	useEffect(() => {
		if (!rangeEnd) return;
		const anchor = new Date(`${rangeEnd}T12:00:00`);
		if (Number.isNaN(anchor.getTime())) return;
		setCurrentMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
	}, [rangeStart, rangeEnd]);

	const toDateKey = useCallback((d: Date) => dateKeyLocal(d), []);

	const monthWeeks = useMemo(
		() =>
			buildMonthWeeks(currentMonth.getFullYear(), currentMonth.getMonth()),
		[currentMonth]
	);

	const isDayInTableRange = useCallback(
		(d: Date) => {
			const k = toDateKey(d);
			return k >= rangeStart && k <= rangeEnd;
		},
		[rangeStart, rangeEnd, toDateKey]
	);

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

		for (const entry of entriesInRange) {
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
					String(entry.grosspnl ?? entry.grossPnl ?? entry.gross_pnl ?? '0')
				) || 0;
			map[key].cost += parseFloat(String(entry.cost ?? '0')) || 0;
			map[key].margin +=
				parseFloat(
					String(
						entry.marginAllocated ??
							entry.marginallocated ??
							entry.margin_allocated ??
							'0'
					)
				) || 0;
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
	}, [entriesInRange]);

	/** Per-day margin & efficiency — computed from entries only */
	const dailyPnlPercentage = useMemo(() => {
		const dateMap = new Map<
			string,
			{
				date: string;
				total_entries: number;
				total_margin_allocated: number;
				total_net_pnl: number;
				pnl_percentage: number;
			}
		>();

		entriesInRange.forEach((entry) => {
			const date = entryDateKey(entry);
			if (!date) return;
			if (!dateMap.has(date)) {
				dateMap.set(date, {
					date,
					total_entries: 0,
					total_margin_allocated: 0,
					total_net_pnl: 0,
					pnl_percentage: 0,
				});
			}
			const existing = dateMap.get(date)!;
			existing.total_entries += 1;
			existing.total_margin_allocated +=
				parseFloat(
					String(
						entry.marginAllocated ??
							entry.marginallocated ??
							entry.margin_allocated ??
							'0'
					)
				) || 0;
			existing.total_net_pnl += entryNetPnl(entry);
			if (existing.total_margin_allocated > 0) {
				existing.pnl_percentage =
					(existing.total_net_pnl / existing.total_margin_allocated) * 100;
			}
		});

		return Array.from(dateMap.values());
	}, [entriesInRange]);

	/** Daily % rows for the visible month only (matches grid + table for that month) */
	const dailyPnlForVisibleMonth = useMemo(() => {
		const y = currentMonth.getFullYear();
		const m = currentMonth.getMonth();
		return dailyPnlPercentage.filter((day) => {
			const d = new Date(day.date + 'T00:00:00');
			if (Number.isNaN(d.getTime())) return false;
			return d.getFullYear() === y && d.getMonth() === m;
		});
	}, [dailyPnlPercentage, currentMonth]);

	const weekSummary = (week: (Date | null)[]) => {
		let net = 0;
		let usersCount = 0;
		week.forEach((d) => {
			if (!d) return;
			if (!isDayInTableRange(d)) return;
			const s = summariesFromEntries[toDateKey(d)];
			if (!s) return;
			net += s.netPnl;
			usersCount += s.users;
		});
		return { net, usersCount };
	};

	/** Entries in table range that fall in the visible calendar month (footer row) */
	const entriesInVisibleMonth = useMemo(() => {
		const y = currentMonth.getFullYear();
		const m = currentMonth.getMonth();
		return entriesInRange.filter((entry) => {
			const dateKey = entryDateKey(entry);
			if (!dateKey) return false;
			const date = new Date(dateKey + 'T00:00:00');
			if (Number.isNaN(date.getTime())) return false;
			return date.getFullYear() === y && date.getMonth() === m;
		});
	}, [entriesInRange, currentMonth]);

	const dayWiseSummary = useMemo(() => {
		const weekdaySums: number[] = [0, 0, 0, 0, 0, 0, 0];
		for (const entry of entriesInVisibleMonth) {
			const dateKey = entryDateKey(entry);
			if (!dateKey) continue;
			const date = new Date(dateKey + 'T00:00:00');
			if (Number.isNaN(date.getTime())) continue;
			const weekday = date.getDay();
			weekdaySums[weekday] += entryNetPnl(entry);
		}
		return weekdaySums;
	}, [entriesInVisibleMonth]);

	const dayModalEntries = useMemo(() => {
		if (!dayEntriesModalDateKey) return [];
		return entriesInRange.filter(
			(e) => entryDateKey(e) === dayEntriesModalDateKey
		);
	}, [entriesInRange, dayEntriesModalDateKey]);

	const navigateMonthByDelta = useCallback(
		(delta: number) => {
			const y = currentMonth.getFullYear();
			const m = currentMonth.getMonth();
			const first = new Date(y, m + delta, 1);
			const ny = first.getFullYear();
			const nm = first.getMonth();
			setCurrentMonth(first);
			onNavigateMonth?.(monthRangeDateKeys(ny, nm));
		},
		[currentMonth, onNavigateMonth]
	);

	return (
		<>
			<div className='bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-3'>
				<div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-2'>
					<div className='flex items-center gap-3'>
						<button
							type='button'
							onClick={() => navigateMonthByDelta(-1)}
							className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							title='Previous month'
						>
							<ChevronLeft className='w-4 h-4 text-gray-600' />
						</button>
						<h2 className='text-sm font-semibold text-gray-900 px-1'>
							{currentMonth.toLocaleDateString('en-US', {
								month: 'long',
								year: 'numeric',
							})}
						</h2>
						<button
							type='button'
							onClick={() => navigateMonthByDelta(1)}
							className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'
							title='Next month'
						>
							<ChevronRight className='w-4 h-4 text-gray-600' />
						</button>
					</div>
				</div>

				<div className='mt-1 -mx-2 sm:mx-0 overflow-x-auto overflow-y-visible'>
					<div className='px-2 sm:px-0'>
						<div
							ref={calendarGridRef}
							className='grid grid-cols-8 gap-0.5 min-w-[640px]'
						>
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

							{monthWeeks.map((week, weekIndex) => {
								const ws = weekSummary(week);
								return (
									<div key={`w-${weekIndex}`} className='contents'>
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
											const inRange = isDayInTableRange(day);
											const summary = inRange
												? summariesFromEntries[key]
												: undefined;
											const isSelected = selectedDateKey === key;

											const bgClass = isSelected
												? 'bg-gray-900 text-white'
												: !inRange
													? 'bg-gray-50 text-gray-400 border border-gray-100 cursor-default'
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
														setSelectedDateKey(key);
														if (
															summary &&
															inRange &&
															window.innerWidth < 768
														) {
															if (
																hoveredPopup?.key === `popup-${weekIndex}-${idx}`
															) {
																setHoveredPopup(null);
															} else {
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
															setHoveredPopup(null);
														}
													}}
													onMouseEnter={(e) => {
														if (
															summary &&
															inRange &&
															window.innerWidth >= 768
														) {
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
														if (window.innerWidth >= 768) {
															popupTimeoutRef.current = window.setTimeout(
																() => setHoveredPopup(null),
																300
															) as unknown as number;
														}
													}}
													className={`group h-12 text-[10px] rounded transition-all relative p-0.5 flex flex-col items-center justify-center hover:z-10 ${bgClass} ${
														summary ? 'cursor-pointer' : ''
													}`}
												>
													{summary && (
														<span
															className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${dotColor}`}
														/>
													)}
													<div className='font-medium text-[11px]'>{day.getDate()}</div>
													{summary && (
														<>
															{(() => {
																const dateStr = toDateKey(day);
																const dayData = dailyPnlForVisibleMonth.find(
																	(d) => d.date === dateStr
																);
																const allocatedMarginCr = dayData?.total_margin_allocated
																	? (() => {
																			const value =
																				dayData.total_margin_allocated /
																				10000000;
																			return value % 1 === 0
																				? value.toString()
																				: value.toFixed(2);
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
																					{ maximumFractionDigits: 0 }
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
																					({dayData.pnl_percentage >= 0
																						? '+'
																						: ''}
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
												const validDates = week.filter(
													(d): d is Date =>
														d !== null && isDayInTableRange(d)
												);
												if (validDates.length === 0) return null;
												const dailyEfficiencies: number[] = [];
												validDates.forEach((date) => {
													const dateStr = toDateKey(date);
													const dayData = dailyPnlForVisibleMonth.find(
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
								{[0, 1, 2, 3, 4, 5, 6].map((weekdayIndex) => {
									const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
									const total = dayWiseSummary[weekdayIndex] || 0;
									const weekdayEfficiency = (() => {
										const weekdayDays = dailyPnlForVisibleMonth.filter(
											(day) => {
												const date = new Date(day.date + 'T00:00:00');
												return date.getDay() === weekdayIndex;
											}
										);
										if (weekdayDays.length === 0) return null;
										return weekdayDays.reduce(
											(sum, day) => sum + (day.pnl_percentage || 0),
											0
										);
									})();
									return (
										<div
											key={`wd-${weekdayIndex}`}
											className='h-11 rounded border border-gray-200 bg-gray-50 flex flex-col items-center justify-center px-2 py-1'
										>
											<div className='text-[8px] text-gray-500 uppercase font-medium mb-0.5'>
												{labels[weekdayIndex]}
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

								{(() => {
									const totalDayWisePnl = dayWiseSummary.reduce(
										(sum, dayTotal) => sum + (dayTotal || 0),
										0
									);
									const totalEfficiency = dailyPnlForVisibleMonth.reduce(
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

			{hoveredPopup && (
				<>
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
							if (window.innerWidth >= 768 && popupTimeoutRef.current) {
								clearTimeout(popupTimeoutRef.current);
								popupTimeoutRef.current = null;
							}
						}}
						onMouseLeave={() => {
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
							<button
								type='button'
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
								<div className='flex justify-between items-center'>
									<span className='text-gray-600'>Gross P&L:</span>
									<span className='text-gray-900 font-medium'>
										₹
										{Math.abs(hoveredPopup.summary.grossPnl || 0).toLocaleString()}
									</span>
								</div>
								<div className='flex justify-between items-center'>
									<span className='text-gray-600'>Cost:</span>
									<span className='text-gray-900 font-medium'>
										₹{(hoveredPopup.summary.cost || 0).toLocaleString()}
									</span>
								</div>
								<div className='flex justify-between items-center'>
									<span className='text-gray-600'>Margin:</span>
									<span className='text-blue-600 font-medium'>
										₹
										{((hoveredPopup.summary.margin || 0) / 10000000).toFixed(2)} Cr
									</span>
								</div>
								{(() => {
									const dateKey = toDateKey(hoveredPopup.day);
									const dailyData = dailyPnlPercentage.find(
										(d) => d.date === dateKey
									);
									if (dailyData) {
										const pnlPct = dailyData.pnl_percentage || 0;
										return (
											<>
												<div className='border-t border-gray-200 my-1.5' />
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
								<div className='border-t border-gray-200 my-1.5' />
								<button
									type='button'
									onClick={() =>
										openDayEntriesModal(toDateKey(hoveredPopup.day))
									}
									className='w-full px-3 py-1.5 bg-gray-900 text-white text-[10px] font-semibold rounded hover:bg-gray-800 transition-colors'
								>
									View entries
								</button>
							</div>
						</div>
					</div>
				</>
			)}

			{dayEntriesModalOpen && (
				<div
					className='fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[10000] p-2'
					role='presentation'
					onClick={() => setDayEntriesModalOpen(false)}
				>
					<div
						className='bg-white rounded-2xl shadow-2xl w-full max-w-[min(1680px,96vw)] max-h-[90vh] overflow-hidden flex flex-col border border-gray-200'
						role='dialog'
						aria-modal='true'
						aria-labelledby='day-entries-modal-title'
						onClick={(e) => e.stopPropagation()}
					>
						<div className='px-3 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0'>
							<div>
								<h2
									id='day-entries-modal-title'
									className='text-sm font-semibold text-gray-900'
								>
									Entries — {dayEntriesModalDateKey}
								</h2>
								<div className='text-[11px] text-gray-500 mt-0.5'>
									{(() => {
										const d = new Date(dayEntriesModalDateKey + 'T00:00:00');
										return Number.isNaN(d.getTime())
											? ''
											: d.toLocaleDateString('en-US', {
													weekday: 'long',
													year: 'numeric',
													month: 'long',
													day: 'numeric',
												});
									})()}
								</div>
								<div className='text-[10px] text-gray-500 mt-1'>
									{dayModalEntries.length} entr
									{dayModalEntries.length === 1 ? 'y' : 'ies'} for this day
								</div>
							</div>
							<button
								type='button'
								onClick={() => setDayEntriesModalOpen(false)}
								className='p-1.5 hover:bg-gray-100 rounded-full transition-colors'
								aria-label='Close'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>
						<div className='flex-1 overflow-y-auto overflow-x-auto px-3 py-3'>
							{dayModalEntries.length === 0 ? (
								<div className='text-center py-8 text-gray-500 text-xs'>
									No entries for {dayEntriesModalDateKey}
								</div>
							) : (
								<table className='w-full text-[11px] min-w-max'>
									<thead className='bg-gray-50 border-b border-gray-200 sticky top-0 z-[1]'>
										<tr>
											{DAY_ENTRY_MODAL_COLUMNS.map((col) => (
												<th
													key={col.keys.join('|')}
													className={`px-2 py-2 font-semibold text-gray-700 whitespace-nowrap ${
														col.align === 'right'
															? 'text-right'
															: 'text-left'
													}`}
												>
													{col.label}
												</th>
											))}
											{showRowActions && (
												<th className='px-2 py-2 text-right font-semibold text-gray-700 whitespace-nowrap sticky right-0 bg-gray-50'>
													Actions
												</th>
											)}
										</tr>
									</thead>
									<tbody className='divide-y divide-gray-100'>
										{dayModalEntries.map((entry, idx) => (
											<tr
												key={String(entry.id ?? idx)}
												className='hover:bg-gray-50/80'
											>
												{DAY_ENTRY_MODAL_COLUMNS.map((col) => {
													const raw = pickEntryField(entry, col.keys);
													const { text, className } = formatDayModalCell(
														raw,
														col.format
													);
													const isLongText =
														col.format === 'text' &&
														text !== '—' &&
														text.length > 40;
													const isLink =
														col.format === 'text' &&
														/^https?:\/\//i.test(text);
													return (
														<td
															key={col.keys.join('|')}
															className={`px-2 py-1.5 align-top ${
																col.align === 'right'
																	? 'text-right'
																	: 'text-left'
															} ${isLongText ? 'max-w-[220px] truncate' : 'whitespace-nowrap'} ${className} ${
																col.format === 'pnl' ? 'font-medium' : ''
															}`}
															title={isLongText ? text : undefined}
														>
															{isLink ? (
																<a
																	href={text}
																	target='_blank'
																	rel='noreferrer'
																	className='text-blue-600 hover:underline'
																>
																	Open
																</a>
															) : (
																text
															)}
														</td>
													);
												})}
												{showRowActions && (
													<td className='px-2 py-1.5 text-right whitespace-nowrap sticky right-0 bg-white hover:bg-gray-50/90 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]'>
														<div className='flex items-center justify-end gap-1'>
															{onEditEntry && (
																<button
																	type='button'
																	onClick={() => {
																		onEditEntry(entry);
																		setDayEntriesModalOpen(false);
																	}}
																	className='text-[10px] font-medium text-gray-700 hover:text-gray-900 border border-gray-200 rounded px-1.5 py-0.5 hover:border-gray-400'
																>
																	Edit
																</button>
															)}
															{onDeleteEntry && (
																<button
																	type='button'
																	onClick={() => {
																		const id = entryRowId(entry);
																		if (id) onDeleteEntry(id);
																	}}
																	disabled={
																		!entryRowId(entry) ||
																		deletingEntryId === entryRowId(entry)
																	}
																	className='text-[10px] font-medium text-red-600 hover:text-red-800 border border-red-200 rounded px-1.5 py-0.5 hover:border-red-300 disabled:opacity-50 inline-flex items-center gap-0.5'
																>
																	{deletingEntryId === entryRowId(entry) ? (
																		<Loader2 className='w-3 h-3 animate-spin' />
																	) : (
																		<>
																			<Trash2 className='w-3 h-3' /> Del
																		</>
																	)}
																</button>
															)}
														</div>
													</td>
												)}
											</tr>
										))}
									</tbody>
								</table>
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
}
