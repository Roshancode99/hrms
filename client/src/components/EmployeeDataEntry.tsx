import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import type { AppRootState } from '../redux/store';
import DataEntryCalendar from './DataEntryCalendar';

const STORAGE_KEY = 'employeeDirectEntries';
import {
	Plus,
	X,
	Save,
	Loader2,
	CheckCircle,
	XCircle,
	TrendingDown,
	Trash2,
	ChevronRight,
} from 'lucide-react';

const BROKER_HIERARCHY_API =
	'https://microservice.bullscatch.com/api/data/broker_hierarchy';
const DATA_ENTRY_V2_API =
	'https://microservice.bullscatch.com/api/data/broker_v2/dataentry';
const BROKER_V2_FILTER_API =
	'https://microservice.bullscatch.com/api/data/broker_v2/filter';
const DATA_ENTRY_REQUESTS_API =
	'https://microservice.bullscatch.com/api/data/broker_v2/admin/dataentry-requests';
const BROKER_V2_BASE = 'https://microservice.bullscatch.com/api/data/broker_v2';
const DATA_ENTRY_ACCESS_SUFFIX = 'data-entry-access';

function getRequestEntryId(req: any): string {
	const id =
		req?.entry_id ??
		req?.entryId ??
		req?.dataentry_id ??
		req?.dataEntryId ??
		req?.current_entry_id ??
		req?.currentEntryId;
	return id != null ? String(id) : '';
}

const UUID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Human-readable requester for UI (avoids UUIDs; API keys vary). */
function getDataEntryRequesterDisplayName(req: any): string {
	const candidates = [
		req?.requested_by_name,
		req?.requestedByName,
		req?.requester_name,
		req?.requesterName,
		req?.submitted_by_name,
		req?.submittedByName,
		req?.employee_name,
		req?.employeeName,
		req?.user_name,
		req?.userName,
		req?.name,
		req?.requested_by,
		req?.requestedBy,
		req?.submitted_by,
		req?.submittedBy,
		req?.user_data,
		req?.userData,
		req?.dealer_name,
		req?.dealerName,
	];
	for (const c of candidates) {
		if (c == null) continue;
		const s = String(c).trim();
		if (!s || UUID_RE.test(s)) continue;
		return s;
	}
	return '';
}

// Convert YYYY-MM-DD to DD_MM_YYYY for filter API
const toFilterDateFormat = (isoDate: string) => {
	const [y, m, d] = isoDate.split('-');
	return d && m && y ? `${d}_${m}_${y}` : isoDate;
};

// Default date range: last 30 days
const getDefaultDateRange = () => {
	const end = new Date();
	const start = new Date();
	start.setDate(start.getDate() - 30);
	return {
		startDate: start.toISOString().split('T')[0],
		endDate: end.toISOString().split('T')[0],
	};
};

// Map API entry to display format (broker_v2 returns user_data, grosspnl, netpnl, etc.)
const mapApiEntryToDisplay = (entry: any): any => {
	const gross = parseFloat(entry.grosspnl ?? entry.grossPnl ?? entry.gross_pnl ?? '0') || 0;
	const cost = parseFloat(entry.cost ?? '0') || 0;
	const net = parseFloat(entry.netpnl ?? entry.netPnl ?? entry.net_pnl ?? '0') || gross - cost;
	return {
		...entry,
		id: entry.id ?? entry.entry_id,
		date: entry.date ?? entry.trade_date,
		broker: entry.broker ?? entry.broker_name,
		strategy: entry.strategy ?? entry.strategy_name,
		instrument: entry.instrument ?? entry.instrument_name,
		grossPnl: gross.toFixed(2),
		grosspnl: gross.toFixed(2),
		cost: cost.toFixed(2),
		netPnl: net.toFixed(2),
		netpnl: net.toFixed(2),
		userId: entry.userIdId ?? entry.userid ?? entry.user_id ?? entry.userId ?? entry.dealerid ?? entry.dealer_id ?? entry.dealerId,
		dealerId: entry.dealerid ?? entry.dealer_id ?? entry.dealerId ?? entry.userIdId ?? entry.userid ?? entry.user_id ?? entry.userId,
		employeeName: entry.user_data ?? entry.employee_name ?? entry.employeeName ?? entry.user_name ?? entry.dealer_name ?? entry.entered_by ?? '-',
		enteredBy: entry.user_data ?? entry.employee_name ?? entry.employeeName ?? entry.user_name ?? entry.dealer_name ?? entry.entered_by,
		serverNo: entry.server_no ?? entry.serverno ?? entry.serverNo,
		strategyType: entry.strategytype ?? entry.strategy_type ?? entry.strategyType,
		marginAllocated: entry.marginallocated ?? entry.margin_allocated ?? entry.marginAllocated,
		turnover: entry.turnover,
		tag: entry.tag,
		market: entry.market,
		comments: entry.comments,
	};
};

/** Admin dataentry-requests: normalize status for grouping and actions */
function normalizeDataEntryRequestStatus(
	req: any
): 'pending' | 'approved' | 'declined' {
	const s = String(req?.status ?? req?.state ?? '').toLowerCase();
	if (req?.is_approved === true || req?.approved === true) return 'approved';
	if (
		req?.is_declined === true ||
		req?.declined === true ||
		req?.rejected === true
	)
		return 'declined';
	if (s.includes('approv')) return 'approved';
	if (s.includes('declin') || s.includes('reject')) return 'declined';
	if (
		!s ||
		s === 'null' ||
		s.includes('pending') ||
		s.includes('await') ||
		s.includes('open') ||
		s.includes('submitted')
	)
		return 'pending';
	return 'pending';
}

function extractPreviousSnapshot(req: any): Record<string, unknown> | null {
	const keys = [
		'original_data',
		'originalData',
		'previous_data',
		'previousData',
		'before',
		'old_entry',
		'oldEntry',
		'data_before',
		'existing_entry',
		'existingEntry',
		'old_data',
		'oldData',
		'previous',
		'original',
	];
	for (const k of keys) {
		const v = req[k];
		if (v && typeof v === 'object' && !Array.isArray(v))
			return v as Record<string, unknown>;
	}
	return null;
}

function extractProposedSnapshot(req: any): Record<string, unknown> | null {
	const keys = [
		'new_data',
		'newData',
		'proposed_data',
		'proposedData',
		'after',
		'updated_data',
		'updatedData',
		'payload',
		'data_after',
		'requested_entry',
		'requestedEntry',
		'entry',
	];
	for (const k of keys) {
		const v = req[k];
		if (v && typeof v === 'object' && !Array.isArray(v))
			return v as Record<string, unknown>;
	}
	return null;
}

const REQUEST_DETAIL_ROWS: { keys: string[]; label: string }[] = [
	{ keys: ['date', 'trade_date'], label: 'Date' },
	{ keys: ['broker', 'broker_name'], label: 'Broker' },
	{ keys: ['strategy', 'strategy_name'], label: 'Strategy' },
	{ keys: ['strategyType', 'strategytype', 'strategy_type'], label: 'Strategy type' },
	{ keys: ['instrument', 'instrument_name'], label: 'Instrument' },
	{ keys: ['market'], label: 'Market' },
	{ keys: ['serverNo', 'server_no', 'serverno'], label: 'Server' },
	{ keys: ['grossPnl', 'grosspnl', 'gross_pnl'], label: 'Gross P&L' },
	{ keys: ['cost'], label: 'Cost' },
	{ keys: ['netPnl', 'netpnl', 'net_pnl'], label: 'Net P&L' },
	{ keys: ['turnover'], label: 'Turnover' },
	{
		keys: ['marginAllocated', 'marginallocated', 'margin_allocated'],
		label: 'Margin allocated',
	},
	{ keys: ['tag'], label: 'Tag' },
	{ keys: ['comments'], label: 'Comments' },
	{
		keys: ['user_data', 'employee_name', 'employeeName', 'entered_by'],
		label: 'Employee / label',
	},
	{
		keys: ['userIdId', 'userid', 'user_id', 'userId', 'dealerid', 'dealer_id'],
		label: 'User / dealer id',
	},
	{ keys: ['id', 'entry_id'], label: 'Entry id' },
];

function pickMappedField(mapped: any, keys: string[]): string {
	for (const k of keys) {
		const v = mapped[k];
		if (v !== undefined && v !== null && String(v).trim() !== '')
			return String(v);
	}
	return '—';
}

function snapshotDisplayEqual(a: string, b: string) {
	return a.trim() === b.trim();
}

function buildDataEntryRequestDiffRows(
	prevRaw: Record<string, unknown> | null | undefined,
	nextRaw: Record<string, unknown> | null | undefined
): { label: string; before: string; after: string }[] {
	if (!prevRaw && !nextRaw) return [];
	const prevM = prevRaw ? mapApiEntryToDisplay(prevRaw) : null;
	const nextM = nextRaw ? mapApiEntryToDisplay(nextRaw) : null;
	const rows: { label: string; before: string; after: string }[] = [];
	for (const { keys, label } of REQUEST_DETAIL_ROWS) {
		const before = prevM ? pickMappedField(prevM, keys) : '—';
		const after = nextM ? pickMappedField(nextM, keys) : '—';
		if (!snapshotDisplayEqual(before, after)) {
			rows.push({ label, before, after });
		}
	}
	return rows;
}

/** Edit request: default = changed fields only; toggle for full before/after tables. */
function DataEntryRequestEditCompare({
	prevSnap,
	nextSnap,
}: {
	prevSnap: Record<string, unknown> | null | undefined;
	nextSnap: Record<string, unknown> | null | undefined;
}) {
	const [showFull, setShowFull] = useState(false);
	const diffRows = useMemo(
		() => buildDataEntryRequestDiffRows(prevSnap, nextSnap),
		[prevSnap, nextSnap]
	);

	if (!nextSnap && !prevSnap) {
		return (
			<div className='text-[10px] text-gray-400 rounded border border-dashed border-gray-200 p-2'>
				No snapshot data for this request.
			</div>
		);
	}

	if (showFull) {
		return (
			<div className='space-y-2'>
				<button
					type='button'
					onClick={() => setShowFull(false)}
					className='text-[10px] font-medium text-blue-700 hover:underline'
				>
					Show changes only
				</button>
				<div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
					<DataEntryRequestSnapshotTable
						raw={prevSnap}
						title='Before (stored)'
					/>
					<DataEntryRequestSnapshotTable raw={nextSnap} title='After (requested)' />
				</div>
			</div>
		);
	}

	return (
		<div className='space-y-2'>
			<div className='flex flex-wrap items-center gap-2'>
				<button
					type='button'
					onClick={() => setShowFull(true)}
					className='text-[10px] font-medium px-2 py-1 rounded border border-gray-200 bg-white text-gray-800 hover:bg-gray-50'
				>
					Show complete entries
				</button>
				<span className='text-[10px] text-gray-500'>
					{diffRows.length} field{diffRows.length === 1 ? '' : 's'} changed
				</span>
			</div>
			<div className='rounded border border-amber-200 bg-white overflow-hidden min-w-0'>
				<div className='px-2 py-1.5 bg-amber-100/80 border-b border-amber-200 text-[10px] font-semibold text-amber-950'>
					Changes only (before → after)
				</div>
				{diffRows.length === 0 ? (
					<p className='p-2 text-[10px] text-gray-500'>
						No differences in the listed fields, or snapshots could not be
						compared. Use &quot;Show complete entries&quot; to inspect both
						versions.
					</p>
				) : (
					<div className='p-2 overflow-x-auto max-h-[min(22rem,50vh)] overflow-y-auto'>
						<table className='w-full text-[10px] border-collapse min-w-[280px]'>
							<thead>
								<tr className='border-b border-gray-200 text-left'>
									<th className='py-1 pr-2 font-semibold text-gray-600'>
										Field
									</th>
									<th className='py-1 pr-2 font-semibold text-gray-600'>
										Before
									</th>
									<th className='py-1 font-semibold text-gray-600'>After</th>
								</tr>
							</thead>
							<tbody>
								{diffRows.map((row) => (
									<tr
										key={row.label}
										className='border-b border-gray-100 last:border-0 align-top'
									>
										<td className='text-gray-600 pr-2 py-1 whitespace-nowrap'>
											{row.label}
										</td>
										<td className='text-amber-950/90 pr-2 py-1 break-all bg-amber-50/50'>
											{row.before}
										</td>
										<td className='text-emerald-950/90 py-1 break-all bg-emerald-50/50'>
											{row.after}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}

function DataEntryRequestSnapshotTable({
	raw,
	title,
}: {
	raw: Record<string, unknown> | null | undefined;
	title: string;
}) {
	if (!raw || typeof raw !== 'object') {
		return (
			<div className='rounded border border-dashed border-gray-200 bg-white/80 p-2 text-[10px] text-gray-400'>
				<span className='font-medium text-gray-600'>{title}</span>
			</div>
		);
	}
	const mapped = mapApiEntryToDisplay(raw);
	return (
		<div className='rounded border border-gray-200 bg-white overflow-hidden min-w-0'>
			<div className='px-2 py-1.5 bg-gray-100 border-b border-gray-200 text-[10px] font-semibold text-gray-800'>
				{title}
			</div>
			<div className='p-2 overflow-x-auto max-h-[min(22rem,50vh)] overflow-y-auto'>
				<table className='w-full text-[10px] border-collapse'>
					<tbody>
						{REQUEST_DETAIL_ROWS.map(({ keys, label }) => (
							<tr key={label} className='border-b border-gray-100 last:border-0'>
								<td className='text-gray-500 pr-2 py-1 align-top whitespace-nowrap w-[38%]'>
									{label}
								</td>
								<td className='text-gray-900 font-medium break-all py-1'>
									{pickMappedField(mapped, keys)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

// Helpers to match TradingLedger style
const formatPNL = (value: number) => {
	return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
};
const getPNLClass = (value: number) =>
	value >= 0 ? 'text-green-700' : 'text-red-700';

// Mock seed: entries from employees who submit (admin views but does not submit)
const createMockEntries = (isAdminView: boolean, currentUserName?: string) => {
	const today = new Date();
	const demoEmployees = ['Shubhansu', 'Roshan']; // Employees who enter; not admin

	return Array.from({ length: 10 }).map((_, index) => {
		const d = new Date(today);
		d.setDate(today.getDate() - index);
		const dateStr = d.toISOString().split('T')[0];
		const gross = 5000 * (index + 1);
		const cost = 200 * (index + 1);
		const net = gross - cost;
		const enteredBy = isAdminView
			? demoEmployees[index % demoEmployees.length]
			: (currentUserName || 'User');

		return {
			id: `demo-${index + 1}-${Date.now()}`,
			date: dateStr,
			broker: 'jainam',
			strategy: index % 2 === 0 ? 'buttetrfly' : 'strangled',
			instrument: index % 2 === 0 ? 'NIFTY' : 'BANKNIFTY',
			grossPnl: gross.toFixed(2),
			grosspnl: gross.toFixed(2),
			cost: cost.toFixed(2),
			netPnl: net.toFixed(2),
			netpnl: net.toFixed(2),
			userId: enteredBy === 'Rahul' ? 'emp-2' : 'emp-1',
			dealerId: enteredBy === 'Rahul' ? 'emp-2' : 'emp-1',
			employeeName: enteredBy,
		};
	});
};

export default function EmployeeDataEntry() {
	const location = useLocation();
	const loggedInEmployee = useSelector(
		(state: AppRootState) => state.auth.user
	);
	const isAdminView = location.pathname.includes('employee-direct-entries');

	const [showModal, setShowModal] = useState(false);
	const [showRequestsModal, setShowRequestsModal] = useState(false);
	const [requests, setRequests] = useState<any[]>([]);
	const [requestsLoading, setRequestsLoading] = useState(false);
	const [requestsError, setRequestsError] = useState<string | null>(null);
	const [requestEntrySnapshots, setRequestEntrySnapshots] = useState<
		Record<string, Record<string, unknown> | null>
	>({});
	const [actioningRequestId, setActioningRequestId] = useState<string | null>(null);
	const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
	const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [loadingEntries, setLoadingEntries] = useState(true);
	const [dataEntries, setDataEntries] = useState<any[]>([]);
	const [dataFromFilterApi, setDataFromFilterApi] = useState(false);
	const [myDealerId, setMyDealerId] = useState<string | null>(null);

	// Date range for API fetch
	const defaultRange = useMemo(() => getDefaultDateRange(), []);
	const [startDate, setStartDate] = useState(defaultRange.startDate);
	const [endDate, setEndDate] = useState(defaultRange.endDate);

	// API summary (when fetched from broker_v2)
	const [apiSummary, setApiSummary] = useState<{
		total_records: number;
		net_pnl: number;
		total_grosspnl: number;
		total_cost: number;
		margin_used?: number;
		max_margin?: number;
		trading_days?: number;
		win_rate?: number;
		lose_rate?: number;
		active_users?: number;
		avg_pnl_per_day?: number;
		daily_pnl_percentage?: Array<{ date: string; total_entries: number; total_margin_allocated: number; total_net_pnl: number; pnl_percentage: number }>;
		broker_wise_percentage?: Array<{ date: string; broker: string; total_entries: number; margin: number; total_net_pnl: number; pnl_percentage: number }>;
		strategy_wise_percentage?: Array<{ date: string; strategy: string; total_entries: number; total_margin_allocated: number; total_net_pnl: number; pnl_percentage: number }>;
		strategy_broker_wise_percentage?: Array<{ date: string; strategy: string; broker: string; total_entries: number; margin: number; total_net_pnl: number; pnl_percentage: number }>;
	} | null>(null);

	/** broker_v2 `/dataentry/hierarchical` (same date range as list fetch) */
	const [hierarchicalApiData, setHierarchicalApiData] = useState<{
		total_records?: number;
		start_date?: string;
		end_date?: string;
		hierarchical_breakdown?: any[];
	} | null>(null);
	const [loadingHierarchicalData, setLoadingHierarchicalData] = useState(false);
	const [selectedHierarchyBroker, setSelectedHierarchyBroker] = useState<string | null>(null);
	const [selectedHierarchyServer, setSelectedHierarchyServer] = useState<string | null>(null);
	const [selectedHierarchyClientCode, setSelectedHierarchyClientCode] = useState<string | null>(
		null
	);

	// Dropdown data
	const [brokers, setBrokers] = useState<any[]>([]);
	const [exchanges, setExchanges] = useState<any[]>([]);
	const [servers, setServers] = useState<any[]>([]);
	const [serverIps, setServerIps] = useState<any[]>([]);
	const [users, setUsers] = useState<any[]>([]);
	const [strategies, setStrategies] = useState<any[]>([]);
	const [strategyTypes, setStrategyTypes] = useState<any[]>([]);
	const [instruments, setInstruments] = useState<any[]>([]);
	const [tags, setTags] = useState<any[]>([]);
	const [entityMappings, setEntityMappings] = useState<any[]>([]);

	// Filtered options
	const [filteredServers, setFilteredServers] = useState<any[]>([]);
	const [filteredServerIps, setFilteredServerIps] = useState<any[]>([]);
	const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
	const [isScopedEmployeeAccess, setIsScopedEmployeeAccess] = useState(false);

	// Form state
	const [formData, setFormData] = useState({
		broker: '',
		serverNo: '',
		market: '',
		serverIp: '',
		userId: '',
		strategy: '',
		strategyType: '',
		marginAllocated: '',
		instrument: '',
		tag: '',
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
		brokerId: '',
		serverId: '',
		serverIpId: '',
		dealerId: '',
		entityMappingId: '',
	});

	// Find dealer ID for logged-in employee from currently loaded users
	useEffect(() => {
		if (isAdminView || !loggedInEmployee?.id || users.length === 0) {
			return;
		}

		const myDealer = users.find((dealer: any) => {
			const employeeId =
				dealer.employee ??
				dealer.employeeId ??
				dealer.employee_id ??
				dealer.current_state?.employee ??
				dealer.current_state?.employeeId;
			const dealerUserId = dealer.user_id ?? dealer.userId;
			const dealerUsername =
				dealer.username ?? dealer.user_name ?? dealer.current_state?.username;
			return (
				employeeId?.toString() === loggedInEmployee.id?.toString() ||
				dealer.id?.toString() === loggedInEmployee.id?.toString() ||
				dealerUserId?.toString() === loggedInEmployee.id?.toString() ||
				(loggedInEmployee?.name &&
					dealerUsername?.toString().toLowerCase() ===
						loggedInEmployee.name.toLowerCase())
			);
		});

		if (myDealer) {
			const dealerId =
				myDealer.id ??
				myDealer.user_id ??
				myDealer.userId ??
				myDealer.dealer_id;
			setMyDealerId(dealerId?.toString() || null);
			setFormData((prev) => ({
				...prev,
				userId: prev.userId || dealerId?.toString() || '',
			}));
		}
	}, [loggedInEmployee?.id, loggedInEmployee?.name, users, isAdminView]);

	// Fetch dropdown data
	useEffect(() => {
		const fetchData = async () => {
			try {
				const refFetches = [
					fetch(`${BROKER_HIERARCHY_API}/brokers`),
					fetch(`${BROKER_HIERARCHY_API}/exchanges`),
					fetch(`${BROKER_HIERARCHY_API}/servers`),
					fetch(`${BROKER_HIERARCHY_API}/server-ips`),
					fetch(`${BROKER_HIERARCHY_API}/users`),
					fetch(`${BROKER_HIERARCHY_API}/strategies`),
					fetch(`${BROKER_HIERARCHY_API}/strategy-types`),
					fetch(`${BROKER_HIERARCHY_API}/instruments`),
					fetch(`${BROKER_HIERARCHY_API}/tags`),
					fetch(`${BROKER_HIERARCHY_API}/entity-mappings`),
				];

				const shouldScopeEmployeeAccess =
					!isAdminView && !!loggedInEmployee?.id;

				const accessFetch = shouldScopeEmployeeAccess
					? (() => {
							const params = new URLSearchParams();
							if (loggedInEmployee?.name)
								params.set('username', loggedInEmployee.name);
							const query = params.toString();
							const url = `${BROKER_HIERARCHY_API}/users/${encodeURIComponent(loggedInEmployee.id)}/${DATA_ENTRY_ACCESS_SUFFIX}${query ? `?${query}` : ''}`;
							return fetch(url);
						})()
					: null;

				const [
					brokersRes,
					exchangesRes,
					serversRes,
					serverIpsRes,
					usersRes,
					strategiesRes,
					strategyTypesRes,
					instrumentsRes,
					tagsRes,
					entityMappingsRes,
				] = await Promise.all(refFetches);

				const [
					brokersData,
					exchangesData,
					serversData,
					serverIpsData,
					usersData,
					strategiesData,
					strategyTypesData,
					instrumentsData,
					tagsData,
					entityMappingsData,
				] = await Promise.all([
					brokersRes.json(),
					exchangesRes.json(),
					serversRes.json(),
					serverIpsRes.json(),
					usersRes.json(),
					strategiesRes.json(),
					strategyTypesRes.json(),
					instrumentsRes.json(),
					tagsRes.json(),
					entityMappingsRes.json(),
				]);

				const baseBrokers = Array.isArray(brokersData)
					? brokersData
					: brokersData.data || [];
				const baseServers = Array.isArray(serversData)
					? serversData
					: serversData.data || [];
				const baseServerIps = Array.isArray(serverIpsData)
					? serverIpsData
					: serverIpsData.data || [];
				const baseUsers = Array.isArray(usersData) ? usersData : usersData.data || [];
				const baseMappings = Array.isArray(entityMappingsData)
					? entityMappingsData
					: entityMappingsData.data || [];

				if (accessFetch) {
					try {
						const accessRes = await accessFetch;
						if (!accessRes.ok)
							throw new Error(`Access API failed: ${accessRes.status}`);
						const accessJson = await accessRes.json();
						const scopedBrokers = Array.isArray(accessJson.brokers)
							? accessJson.brokers
							: [];
						const scopedServers = Array.isArray(accessJson.servers)
							? accessJson.servers
							: [];
						const scopedServerIps = Array.isArray(accessJson.server_ips)
							? accessJson.server_ips
							: [];
						const scopedUsers = Array.isArray(accessJson.users)
							? accessJson.users
							: [];
						const scopedMappings = Array.isArray(accessJson.mappings)
							? accessJson.mappings
							: [];

						setBrokers(
							scopedBrokers.map((b: any) => ({
								...b,
								broker_id: b.broker_id ?? b.id,
							}))
						);
						setServers(
							scopedServers.map((s: any) => ({
								...s,
								server_id: s.server_id ?? s.id,
								server_name: s.server_name ?? s.name ?? s.code,
							}))
						);
						setServerIps(
							scopedServerIps.map((ip: any) => ({
								...ip,
								server_id: ip.server_id ?? ip.serverId,
								id: ip.id ?? ip.server_ip_id,
								server_ip_id: ip.id ?? ip.server_ip_id,
							}))
						);
						setUsers(
							scopedUsers.map((u: any) => ({
								...u,
								user_id: u.user_id ?? u.id,
							}))
						);
						setEntityMappings(
							scopedMappings.map((m: any) => ({
								...m,
								server_ip_id: m.server_ip_id ?? m.serverIpId,
								broker_id: m.broker_id ?? m.brokerId,
								server_id: m.server_id ?? m.serverId,
							}))
						);
						setIsScopedEmployeeAccess(true);
					} catch (accessError) {
						console.error('Failed to fetch scoped employee access:', accessError);
						setBrokers(baseBrokers);
						setServers(baseServers);
						setServerIps(baseServerIps);
						setUsers(baseUsers);
						setEntityMappings(baseMappings);
						setIsScopedEmployeeAccess(false);
					}
				} else {
					setBrokers(baseBrokers);
					setServers(baseServers);
					setServerIps(baseServerIps);
					setUsers(baseUsers);
					setEntityMappings(baseMappings);
					setIsScopedEmployeeAccess(false);
				}

				setExchanges(
					Array.isArray(exchangesData)
						? exchangesData
						: exchangesData.data || []
				);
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
				setTags(Array.isArray(tagsData) ? tagsData : tagsData.data || []);
			} catch (error) {
				console.error('Error fetching dropdown data:', error);
			}
		};
		fetchData();
	}, [isAdminView, loggedInEmployee?.id, loggedInEmployee?.name]);

	const fetchDataEntries = useCallback(async () => {
		setLoadingEntries(true);
		setApiSummary(null);
		setDataFromFilterApi(false);
		try {
			// Get user id from Redux or localStorage userData
			const getUserId = () => {
				if (loggedInEmployee?.id) return String(loggedInEmployee.id);
				try {
					const ud = localStorage.getItem('userData');
					if (ud) {
						const parsed = JSON.parse(ud) as { id?: string };
						return parsed?.id ? String(parsed.id) : '';
					}
				} catch {
					// ignore
				}
				return '';
			};

			const userId = getUserId();
			const useFilterApi = !isAdminView && userId;

			let url: string;
			if (useFilterApi) {
				const params = new URLSearchParams({
					start_date: toFilterDateFormat(startDate),
					end_date: toFilterDateFormat(endDate),
					userIdId: userId,
				});
				url = `${BROKER_V2_FILTER_API}?${params.toString()}`;
			} else {
				const params = new URLSearchParams({ startDate, endDate });
				if (!isAdminView && myDealerId) params.set('dealerId', myDealerId);
				url = `${DATA_ENTRY_V2_API}?${params.toString()}`;
			}

			const res = await fetch(url);
			if (!res.ok) throw new Error(`API error: ${res.status}`);
			const json = await res.json();
			const rawData = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
			const mapped = rawData.map(mapApiEntryToDisplay);
			setDataEntries(mapped);
			setDataFromFilterApi(!!useFilterApi);
			setApiSummary({
				total_records: json.total_records ?? 0,
				net_pnl: parseFloat(json.net_pnl) || 0,
				total_grosspnl: parseFloat(json.total_grosspnl) || 0,
				total_cost: parseFloat(json.total_cost) || 0,
				margin_used: parseFloat(json.margin_used) || 0,
				max_margin: parseFloat(json.max_margin) || 0,
				trading_days: json.trading_days ?? 0,
				win_rate: parseFloat(json.win_rate) || 0,
				lose_rate: parseFloat(json.lose_rate) || 0,
				active_users: json.active_users ?? 0,
				avg_pnl_per_day: parseFloat(json.avg_pnl_per_day) || 0,
				daily_pnl_percentage: json.daily_pnl_percentage ?? [],
				broker_wise_percentage: json.broker_wise_percentage ?? [],
				strategy_wise_percentage: json.strategy_wise_percentage ?? [],
				strategy_broker_wise_percentage: json.strategy_broker_wise_percentage ?? [],
			});
		} catch (err) {
			console.error('Failed to fetch dataentry:', err);
			// Fallback: localStorage or mock
			try {
				const stored = localStorage.getItem(STORAGE_KEY);
				if (stored) {
					const parsed = JSON.parse(stored);
					if (Array.isArray(parsed) && parsed.length > 0) {
						setDataEntries(parsed);
						setApiSummary(null);
						return;
					}
				}
			} catch {
				// ignore
			}
			setDataEntries(
				createMockEntries(isAdminView, loggedInEmployee?.name)
			);
			setApiSummary(null);
		} finally {
			setLoadingEntries(false);
		}
	}, [startDate, endDate, isAdminView, myDealerId, loggedInEmployee?.id, loggedInEmployee?.name]);

	useEffect(() => {
		fetchDataEntries();
	}, [fetchDataEntries]);

	const fetchHierarchicalData = useCallback(async () => {
		if (!isAdminView || !startDate || !endDate) return;
		setLoadingHierarchicalData(true);
		try {
			const url = new URL(`${DATA_ENTRY_V2_API}/hierarchical`);
			url.searchParams.set('startDate', startDate);
			url.searchParams.set('endDate', endDate);
			const res = await fetch(url.toString());
			if (!res.ok) {
				throw new Error(`Failed to fetch hierarchical data: ${res.statusText}`);
			}
			const data = await res.json();
			setHierarchicalApiData(data);
		} catch (e) {
			console.error('Error fetching hierarchical data:', e);
			setHierarchicalApiData(null);
		} finally {
			setLoadingHierarchicalData(false);
		}
	}, [isAdminView, startDate, endDate]);

	useEffect(() => {
		if (isAdminView) {
			void fetchHierarchicalData();
		} else {
			setHierarchicalApiData(null);
			setSelectedHierarchyBroker(null);
			setSelectedHierarchyServer(null);
			setSelectedHierarchyClientCode(null);
		}
	}, [isAdminView, fetchHierarchicalData]);

	useEffect(() => {
		setSelectedHierarchyBroker(null);
		setSelectedHierarchyServer(null);
		setSelectedHierarchyClientCode(null);
	}, [startDate, endDate]);

	// Fetch edit/delete requests when modal opens (admin only)
	const fetchDataEntryRequests = useCallback(async () => {
		setRequestsLoading(true);
		setRequestsError(null);
		try {
			const res = await fetch(DATA_ENTRY_REQUESTS_API);
			if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
			const json = await res.json();
			const list = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : json.requests ?? [];
			setRequests(list);
		} catch (err) {
			console.error('Failed to fetch dataentry requests:', err);
			setRequestsError(err instanceof Error ? err.message : 'Failed to load requests');
			setRequests([]);
		} finally {
			setRequestsLoading(false);
		}
	}, []);

	useEffect(() => {
		if (showRequestsModal && isAdminView) {
			fetchDataEntryRequests();
		}
	}, [showRequestsModal, isAdminView, fetchDataEntryRequests]);

	// Fetch "before" snapshots from dataentry/{entry_id} for request cards
	useEffect(() => {
		if (!showRequestsModal || !isAdminView || requests.length === 0) return;

		const ids = Array.from(
			new Set(
				requests
					.map((req) => getRequestEntryId(req))
					.filter((id): id is string => !!id)
			)
		);
		const missingIds = ids.filter((id) => requestEntrySnapshots[id] === undefined);
		if (missingIds.length === 0) return;

		let cancelled = false;
		(async () => {
			const fetchedPairs = await Promise.all(
				missingIds.map(async (entryId) => {
					try {
						const res = await fetch(`${DATA_ENTRY_V2_API}/${entryId}`);
						if (!res.ok) throw new Error(`Failed: ${res.status}`);
						const json = await res.json();
						const payload = Array.isArray(json?.data)
							? json.data[0]
							: json?.data && typeof json.data === 'object'
								? json.data
								: json && typeof json === 'object'
									? json
									: null;
						return [entryId, payload] as const;
					} catch (error) {
						console.error(`Failed to fetch snapshot for entry_id=${entryId}`, error);
						return [entryId, null] as const;
					}
				})
			);
			if (cancelled) return;
			setRequestEntrySnapshots((prev) => {
				const next = { ...prev };
				for (const [entryId, snapshot] of fetchedPairs) {
					next[entryId] = snapshot as Record<string, unknown> | null;
				}
				return next;
			});
		})();

		return () => {
			cancelled = true;
		};
	}, [showRequestsModal, isAdminView, requests, requestEntrySnapshots]);

	const handleApproveRequest = async (requestId: string) => {
		setActioningRequestId(requestId);
		try {
			const res = await fetch(`${BROKER_V2_BASE}/admin/approve/${requestId}`, {
				method: 'POST',
			});
			if (!res.ok) throw new Error(await res.text() || `Approve failed: ${res.status}`);
			alert('Request approved.');
			fetchDataEntryRequests();
			fetchDataEntries();
		} catch (err) {
			console.error('Approve error:', err);
			alert(err instanceof Error ? err.message : 'Failed to approve');
		} finally {
			setActioningRequestId(null);
		}
	};

	const handleDeclineRequest = async (requestId: string) => {
		setActioningRequestId(requestId);
		try {
			const res = await fetch(`${BROKER_V2_BASE}/admin/decline/${requestId}`, {
				method: 'POST',
			});
			if (!res.ok) throw new Error(await res.text() || `Decline failed: ${res.status}`);
			alert('Request declined.');
			fetchDataEntryRequests();
		} catch (err) {
			console.error('Decline error:', err);
			alert(err instanceof Error ? err.message : 'Failed to decline');
		} finally {
			setActioningRequestId(null);
		}
	};

	const { pendingRequests, approvedRequests, declinedRequests } = useMemo(() => {
		const pending: any[] = [];
		const approved: any[] = [];
		const declined: any[] = [];
		for (const r of requests) {
			const st = normalizeDataEntryRequestStatus(r);
			if (st === 'approved') approved.push(r);
			else if (st === 'declined') declined.push(r);
			else pending.push(r);
		}
		return { pendingRequests: pending, approvedRequests: approved, declinedRequests: declined };
	}, [requests]);

	// Persist local entries to localStorage when user adds/edits (not from API)
	useEffect(() => {
		if (dataEntries.length === 0 || apiSummary !== null) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(dataEntries));
		} catch {
			// ignore
		}
	}, [dataEntries, apiSummary]);

	// Display: admin sees all; employee sees only their entries (by dealer/user id or user_data)
	// When dataFromFilterApi is true, backend already filtered by userIdId - skip client-side filter
	const displayEntries = useMemo(() => {
		if (isAdminView) return dataEntries;
		if (dataFromFilterApi) return dataEntries;
		const myId = myDealerId || loggedInEmployee?.id?.toString();
		const myName = (loggedInEmployee?.name || '').trim().toLowerCase();
		if (!myId && !myName) return [];
		return dataEntries.filter((e) => {
			const eUserId = (e.userId ?? e.userIdId ?? e.userid ?? '').toString();
			const eDealerId = (e.dealerId ?? e.dealerid ?? '').toString();
			const eUserData = ((e.employeeName ?? e.enteredBy ?? e.user_data ?? '') + '').toLowerCase();
			return (
				(myId && (eUserId === myId || eDealerId === myId)) ||
				(myName && (eUserData.includes(myName) || eUserData === myName))
			);
		});
	}, [dataEntries, isAdminView, dataFromFilterApi, myDealerId, loggedInEmployee?.id, loggedInEmployee?.name]);

	const normKey = (s: unknown) => String(s ?? '').trim().toLowerCase();

	const apiClientRowsForSelection = useMemo(() => {
		if (
			!hierarchicalApiData?.hierarchical_breakdown ||
			!selectedHierarchyBroker ||
			!selectedHierarchyServer
		) {
			return null;
		}
		const brokerData = hierarchicalApiData.hierarchical_breakdown.find(
			(b: any) => normKey(b.broker) === normKey(selectedHierarchyBroker)
		);
		const serverData = brokerData?.servers?.find(
			(s: any) => normKey(s.server_name) === normKey(selectedHierarchyServer)
		);
		const nested =
			serverData?.client_codes ??
			serverData?.clientCodes ??
			serverData?.server_ips ??
			serverData?.serverIps;
		if (!Array.isArray(nested) || nested.length === 0) return null;
		return nested
			.map((row: any) => ({
				key: String(
					row.client_code ??
						row.server_ip ??
						row.ip ??
						row.name ??
						row.server_ip_name ??
						''
				).trim(),
				net: parseFloat(String(row.net_pnl ?? row.netPnl ?? 0)) || 0,
				count: Number(row.total_entries ?? row.entries ?? 0) || 0,
			}))
			.filter((r) => r.key);
	}, [hierarchicalApiData, selectedHierarchyBroker, selectedHierarchyServer]);

	const hierarchyFromEntries = useMemo(() => {
		if (!isAdminView || !selectedHierarchyBroker || !selectedHierarchyServer) {
			return {
				clientRows: [] as { key: string; net: number; count: number }[],
				userRows: [] as { key: string; net: number; count: number }[],
			};
		}
		const brSel = normKey(selectedHierarchyBroker);
		const srvSel = normKey(selectedHierarchyServer);
		const filtered = dataEntries.filter((e) => {
			if (normKey(e.broker ?? e.broker_name) !== brSel) return false;
			const srv = normKey(e.serverNo ?? e.server_no ?? e.server_name ?? '');
			return srv === srvSel || srv.includes(srvSel) || srvSel.includes(srv);
		});
		const byCode = new Map<string, { net: number; count: number }>();
		for (const e of filtered) {
			const code = String(
				e.serverIp ?? e.server_ip ?? e.client_code ?? e.serverip ?? ''
			).trim();
			const key = code || '(no client code)';
			const net =
				parseFloat(String(e.netpnl ?? e.netPnl ?? e.net_pnl ?? '0')) || 0;
			const cur = byCode.get(key) ?? { net: 0, count: 0 };
			cur.net += net;
			cur.count += 1;
			byCode.set(key, cur);
		}
		const clientRows = Array.from(byCode.entries())
			.map(([key, v]) => ({ key, ...v }))
			.sort((a, b) => b.net - a.net);

		const usersFiltered = selectedHierarchyClientCode
			? filtered.filter((e) => {
					const code = String(
						e.serverIp ?? e.server_ip ?? e.client_code ?? e.serverip ?? ''
					).trim();
					const k = code || '(no client code)';
					return k === selectedHierarchyClientCode;
				})
			: [];

		const byUser = new Map<string, { net: number; count: number }>();
		for (const e of usersFiltered) {
			const key =
				String(
					e.dealerId ??
						e.dealerid ??
						e.userId ??
						e.userid ??
						e.employeeName ??
						e.user_data ??
						'-'
				).trim() || '-';
			const net =
				parseFloat(String(e.netpnl ?? e.netPnl ?? e.net_pnl ?? '0')) || 0;
			const cur = byUser.get(key) ?? { net: 0, count: 0 };
			cur.net += net;
			cur.count += 1;
			byUser.set(key, cur);
		}
		const userRows = Array.from(byUser.entries())
			.map(([key, v]) => ({ key, ...v }))
			.sort((a, b) => b.net - a.net);

		return { clientRows, userRows };
	}, [
		isAdminView,
		dataEntries,
		selectedHierarchyBroker,
		selectedHierarchyServer,
		selectedHierarchyClientCode,
	]);

	const displayHierarchyClientRows =
		apiClientRowsForSelection ?? hierarchyFromEntries.clientRows;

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
				const filtered = serverIps.filter(
					(ip) => ip.server_id === serverId || ip.serverId === serverId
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
					ip.client_code === formData.serverIp
			);
			if (selectedServerIp) {
				const serverIpId = selectedServerIp.id || selectedServerIp.server_ip_id;
				const serverIpIdStr = serverIpId?.toString();
				const mappedUserIds = new Set(
					entityMappings
						.filter((m: any) => {
							const mServerIp = (
								m.serverIpId ??
								m.server_ip_id
							)?.toString();
							return mServerIp === serverIpIdStr;
						})
						.map((m: any) =>
							(
								m.dealerId ??
								m.dealer_id ??
								m.userId ??
								m.user_id
							)?.toString()
						)
						.filter(Boolean)
				);
				const matchingUsers = users
					.filter((user) => {
						const userServerIp = (
							user.server_ip_id ??
							user.serverIpId
						)?.toString();
						// In scoped mode server_ip_id can be empty on user row; mapping is source of truth.
						if (!isScopedEmployeeAccess && userServerIp !== serverIpIdStr) return false;
						return true;
					})
					.filter((user) => {
						const userIdToMatch = (user.dealer_id || user.id || user.user_id)?.toString();
						if (mappedUserIds.size > 0) return mappedUserIds.has(userIdToMatch || '');
						return entityMappings.some((m: { dealerId?: string; dealer_id?: string; userId?: string; user_id?: string; serverIpId?: string; server_ip_id?: string }) => {
							const mUserId = (m.dealerId ?? m.dealer_id ?? m.userId ?? m.user_id)?.toString();
							const mServerIp = (m.serverIpId ?? m.server_ip_id)?.toString();
							return mUserId === userIdToMatch && mServerIp === serverIpIdStr;
						});
					});
				setFilteredUsers(matchingUsers);

				// Employee flow: lock to logged-in user's mapped hierarchy user id
				if (!isAdminView && matchingUsers.length > 0) {
					const selectedUser = matchingUsers[0];
					const selectedUserId = (
						selectedUser.dealer_id ??
						selectedUser.dealerId ??
						selectedUser.id ??
						selectedUser.user_id
					)?.toString();
					const mapping = entityMappings.find((m: any) => {
						const mUserId = (
							m.dealerId ??
							m.dealer_id ??
							m.userId ??
							m.user_id
						)?.toString();
						const mServerIp = (
							m.serverIpId ??
							m.server_ip_id
						)?.toString();
						return mUserId === selectedUserId && mServerIp === serverIpIdStr;
					});
					setFormData((prev) => ({
						...prev,
						userId: selectedUserId || prev.userId,
						dealerId: selectedUserId || prev.dealerId,
						entityMappingId:
							mapping?.id ?? mapping?.entity_mapping_id ?? prev.entityMappingId,
					}));
				}
			} else {
				setFilteredUsers([]);
			}
		} else {
			setFilteredUsers([]);
		}
	}, [formData.serverIp, filteredServerIps, users, entityMappings, isAdminView, isScopedEmployeeAccess]);

	// Set entityMappingId when dealer + serverIpId are selected (for broker_v2 API)
	useEffect(() => {
		const dealerIdToMatch = (formData.dealerId || formData.userId || myDealerId)?.toString();
		const serverIpIdToMatch = formData.serverIpId?.toString();
		if (!dealerIdToMatch || !serverIpIdToMatch) return;
		const mapping = entityMappings.find((m: { dealerId?: string; dealer_id?: string; userId?: string; user_id?: string; serverIpId?: string; server_ip_id?: string }) => {
			const mDealer = (m.dealerId ?? m.dealer_id ?? m.userId ?? m.user_id)?.toString();
			const mServerIp = (m.serverIpId ?? m.server_ip_id)?.toString();
			return mDealer === dealerIdToMatch && mServerIp === serverIpIdToMatch;
		});
		const mappingId = mapping?.id ?? mapping?.entity_mapping_id ?? '';
		if (mappingId && formData.entityMappingId !== mappingId) {
			setFormData((prev) => ({ ...prev, entityMappingId: mappingId }));
		}
	}, [formData.dealerId, formData.userId, formData.serverIpId, formData.entityMappingId, myDealerId, entityMappings]);

	// Auto-calculate Net PnL
	useEffect(() => {
		const gross = parseFloat(formData.grossPnl) || 0;
		const cost = parseFloat(formData.cost) || 0;
		const net = gross - cost;
		setFormData((prev) => ({ ...prev, netPnl: net.toFixed(2) }));
	}, [formData.grossPnl, formData.cost]);

	// Summary: use API totals when available (admin view), else compute from displayed entries
	const summary = useMemo(() => {
		if (apiSummary && apiSummary.total_records > 0 && isAdminView) {
			return {
				totalNetPnl: apiSummary.net_pnl,
				totalGrossPnl: apiSummary.total_grosspnl,
				totalCost: apiSummary.total_cost,
				count: apiSummary.total_records,
			};
		}
		const totalNetPnl = displayEntries.reduce((sum, e) => {
			return sum + (parseFloat(e.netpnl || e.netPnl || e.net_pnl || '0') || 0);
		}, 0);
		const totalGrossPnl = displayEntries.reduce((sum, e) => {
			return (
				sum + (parseFloat(e.grosspnl || e.grossPnl || e.gross_pnl || '0') || 0)
			);
		}, 0);
		const totalCost = displayEntries.reduce((sum, e) => {
			return sum + (parseFloat(e.cost || '0') || 0);
		}, 0);
		return { totalNetPnl, totalGrossPnl, totalCost, count: displayEntries.length };
	}, [displayEntries, apiSummary, isAdminView]);

	/** Extra summary tiles: admin uses broker_v2 aggregates; employees use values derived from displayed rows so they match PNL/entry count. */
	const summaryExtras = useMemo(() => {
		if (isAdminView && apiSummary) {
			return {
				show:
					apiSummary.margin_used != null ||
					apiSummary.trading_days != null ||
					apiSummary.active_users != null,
				marginUsed: apiSummary.margin_used ?? 0,
				tradingDays: apiSummary.trading_days ?? 0,
				activeUsers: apiSummary.active_users ?? 0,
				winRate: apiSummary.win_rate ?? 0,
				avgPnlPerDay: apiSummary.avg_pnl_per_day ?? 0,
			};
		}
		const entries = displayEntries;
		if (entries.length === 0) {
			return {
				show: false,
				marginUsed: 0,
				tradingDays: 0,
				activeUsers: 1,
				winRate: 0,
				avgPnlPerDay: 0,
			};
		}
		const dateSet = new Set<string>();
		let marginSum = 0;
		let wins = 0;
		let totalNet = 0;
		for (const e of entries) {
			const margin =
				parseFloat(
					String(e.marginAllocated ?? e.marginallocated ?? e.margin_allocated ?? 0)
				) || 0;
			marginSum += margin;
			const rawDate = e.date ?? e.trade_date;
			if (rawDate) {
				const ds =
					typeof rawDate === 'string'
						? rawDate.split('T')[0]
						: String(rawDate).split('T')[0];
				if (ds) dateSet.add(ds);
			}
			const net =
				parseFloat(String(e.netpnl ?? e.netPnl ?? e.net_pnl ?? '0')) || 0;
			totalNet += net;
			if (net > 0) wins += 1;
		}
		const tradingDays = dateSet.size;
		const winRate = (wins / entries.length) * 100;
		const avgPnlPerDay = tradingDays > 0 ? totalNet / tradingDays : 0;
		return {
			show: true,
			marginUsed: marginSum,
			tradingDays,
			activeUsers: 1,
			winRate,
			avgPnlPerDay,
		};
	}, [isAdminView, apiSummary, displayEntries]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const effectiveDealerId = formData.dealerId || formData.userId;
		if (!effectiveDealerId) {
			alert('Please select User ID from the dropdown.');
			return;
		}

		if (!formData.brokerId || !formData.serverId || !formData.serverIpId || !formData.entityMappingId) {
			alert(
				'Please complete Broker, Server, Client Code, and User selection. Entity mapping is required.'
			);
			return;
		}

		setSubmitting(true);
		try {
			// HRMS user id from Redux or localStorage userData (for filter API)
			const hrmsUserId =
				loggedInEmployee?.id?.toString() ??
				(() => {
					try {
						const ud = localStorage.getItem('userData');
						if (ud) {
							const parsed = JSON.parse(ud) as { id?: string };
							return parsed?.id ? String(parsed.id) : '';
						}
					} catch {
						// ignore
					}
					return '';
				})();

			const formDataToSend = new FormData();
			// broker v1 API format (same as TradingDataEntryDev)
			formDataToSend.append('broker', formData.broker);
			formDataToSend.append('serverNo', formData.serverNo);
			formDataToSend.append('serverIp', formData.serverIp);
			formDataToSend.append('brokerId', String(formData.brokerId));
			formDataToSend.append('serverId', String(formData.serverId));
			formDataToSend.append('serverIpId', String(formData.serverIpId));
			formDataToSend.append('dealerId', String(effectiveDealerId));
			formDataToSend.append('userId', String(effectiveDealerId));
			formDataToSend.append('entityMappingId', String(formData.entityMappingId));
			if (hrmsUserId) formDataToSend.append('userIdId', hrmsUserId);

			const userData = loggedInEmployee?.name
				? `${loggedInEmployee.name} (${loggedInEmployee.id ?? 'HRMS'})`
				: `HRMS-${effectiveDealerId}`;
			formDataToSend.append('user_data', userData);

			formDataToSend.append('date', formData.date);
			formDataToSend.append('market', formData.market);
			formDataToSend.append('strategy', formData.strategy);
			formDataToSend.append('strategyType', formData.strategyType);
			formDataToSend.append('instrument', formData.instrument);
			formDataToSend.append('marginAllocated', formData.marginAllocated || '100000');
			formDataToSend.append('grossPnl', formData.grossPnl);
			formDataToSend.append('cost', formData.cost);
			formDataToSend.append('netPnl', formData.netPnl);
			if (formData.turnover) formDataToSend.append('turnover', formData.turnover);
			if (formData.tag) formDataToSend.append('tag', formData.tag);
			if (formData.comments) formDataToSend.append('comments', formData.comments);

			// user_type: admin (from employee-direct-entries) or employee (from my-data-entry)
			formDataToSend.append('user_type', isAdminView ? 'admin' : 'employee');

			const isEdit = !!editingEntryId;
			const url = isEdit
				? `${DATA_ENTRY_V2_API}/${editingEntryId}`
				: DATA_ENTRY_V2_API;
			const res = await fetch(url, {
				method: isEdit ? 'PUT' : 'POST',
				body: formDataToSend,
			});

			if (!res.ok) {
				const errText = await res.text();
				throw new Error(errText || `API error: ${res.status}`);
			}

			alert(isEdit ? 'Entry updated successfully!' : 'Entry submitted successfully!');
			setShowModal(false);
			resetForm();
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

	const startEditEntry = (entry: any) => {
		const m = mapApiEntryToDisplay(entry);
		const entryId = String(m.id ?? '').trim();
		if (!entryId) {
			alert('This entry has no id and cannot be edited.');
			return;
		}
		setEditingEntryId(entryId);
		const rawDate = m.date ?? entry.date;
		let dateStr = new Date().toISOString().split('T')[0];
		if (rawDate) {
			if (typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
				dateStr = rawDate.slice(0, 10);
			} else {
				const t = new Date(rawDate);
				if (!Number.isNaN(t.getTime())) dateStr = t.toISOString().split('T')[0];
			}
		}
		setFormData({
			broker: String(m.broker || ''),
			serverNo: String(m.serverNo || ''),
			market: String(m.market || ''),
			serverIp: String(
				entry.serverIp ?? entry.server_ip ?? entry.serverip ?? ''
			),
			userId: String(m.userId ?? ''),
			strategy: String(m.strategy || ''),
			strategyType: String(m.strategyType || ''),
			marginAllocated: String(
				m.marginAllocated ?? entry.marginallocated ?? entry.margin_allocated ?? ''
			),
			instrument: String(m.instrument || ''),
			tag: String(m.tag || ''),
			date: dateStr,
			high: String(entry.high ?? ''),
			low: String(entry.low ?? ''),
			dte: String(entry.dte ?? ''),
			turnover: String(m.turnover ?? entry.turnover ?? ''),
			grossPnl: String(m.grossPnl ?? ''),
			cost: String(m.cost ?? ''),
			netPnl: String(m.netPnl ?? ''),
			backtestPnl: String(entry.backtestpnl ?? entry.backtestPnl ?? ''),
			comments: String(m.comments ?? ''),
			brokerId: String(entry.brokerid ?? entry.brokerId ?? ''),
			serverId: String(entry.serverid ?? entry.serverId ?? ''),
			serverIpId: String(entry.serveripid ?? entry.serverIpId ?? ''),
			dealerId: String(m.dealerId ?? ''),
			entityMappingId: String(
				entry.entitymappingid ?? entry.entityMappingId ?? ''
			),
		});
		setShowModal(true);
	};

	const handleDeleteEntry = async (entryId: string) => {
		if (!entryId) return;
		if (!confirm('Are you sure you want to delete this entry?')) return;
		setDeletingEntryId(entryId);
		try {
			const fd = new FormData();
			fd.append('user_type', isAdminView ? 'admin' : 'employee');
			const res = await fetch(`${DATA_ENTRY_V2_API}/${entryId}`, {
				method: 'DELETE',
				body: fd,
			});
			if (!res.ok) {
				const errText = await res.text();
				throw new Error(errText || `Delete failed: ${res.status}`);
			}
			alert('Entry deleted successfully.');
			fetchDataEntries();
		} catch (error) {
			console.error('Error deleting entry:', error);
			alert(error instanceof Error ? error.message : 'Failed to delete entry');
		} finally {
			setDeletingEntryId(null);
		}
	};

	const resetForm = () => {
		setEditingEntryId(null);
		setFormData({
			broker: '',
			serverNo: '',
			market: '',
			serverIp: '',
			userId: '',
			strategy: '',
			strategyType: '',
			marginAllocated: '',
			instrument: '',
			tag: '',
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
			brokerId: '',
			serverId: '',
			serverIpId: '',
			dealerId: '',
			entityMappingId: '',
		});
	};

	return (
		<div className='space-y-2'>
			{/* Header */}
			<div className='bg-white rounded border border-gray-200 p-3'>
				<div className='flex items-center justify-between'>
					<div className='flex items-center gap-2'>
						<h1 className='text-sm font-bold text-gray-900'>
							{isAdminView
								? 'All Employee Entries'
								: `My Trading Entries${loggedInEmployee?.name ? ` (${loggedInEmployee.name})` : ''}`}
						</h1>
						<span className='text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded'>
							{summary.count} entries
						</span>
					</div>
					<div className='flex items-center gap-2'>
						{isAdminView && (
							<button
								onClick={() => setShowRequestsModal(true)}
								className='border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-400 hover:shadow-md transition-all bg-white flex items-center gap-1.5'
							>
								Edit/Delete Requests
							</button>
						)}
						<button
							onClick={() => {
								setEditingEntryId(null);
								resetForm();
								setShowModal(true);
							}}
							className='border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-400 hover:shadow-md transition-all bg-white flex items-center gap-1.5'
						>
							<Plus className='w-3.5 h-3.5' />
							New Entry
						</button>
					</div>
				</div>
			</div>

			{/* Summary Cards - from API or computed */}
			<div className='bg-white rounded border border-gray-200 p-3'>
				<h2 className='text-sm font-semibold text-gray-900 mb-3'>
					Summary ({summary.count} entries)
				</h2>
				<div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3'>
					<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
						<div className='flex justify-between items-center mb-1'>
							<span className='text-[11px] text-gray-600'>Net PNL:</span>
							<span className={`text-[11px] font-medium ${getPNLClass(summary.totalNetPnl)}`}>
								{formatPNL(summary.totalNetPnl)}
							</span>
						</div>
					</div>
					<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
						<div className='flex justify-between items-center mb-1'>
							<span className='text-[11px] text-gray-600'>Gross PNL:</span>
							<span className='text-[11px] font-medium text-gray-900'>
								{formatPNL(summary.totalGrossPnl)}
							</span>
						</div>
					</div>
					<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
						<div className='flex justify-between items-center mb-1'>
							<span className='text-[11px] text-gray-600'>Cost:</span>
							<span className='text-[11px] font-medium text-gray-900'>
								{formatPNL(summary.totalCost)}
							</span>
						</div>
					</div>
					<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
						<div className='flex justify-between items-center mb-1'>
							<span className='text-[11px] text-gray-600'>Entries:</span>
							<span className='text-[11px] font-medium text-gray-900'>
								{summary.count}
							</span>
						</div>
					</div>
					{summaryExtras.show && (
						<>
							<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
								<div className='flex justify-between items-center mb-1'>
									<span className='text-[11px] text-gray-600'>Margin Used:</span>
									<span className='text-[11px] font-medium text-gray-900'>
										₹{(summaryExtras.marginUsed ?? 0).toLocaleString('en-IN', {
											maximumFractionDigits: 0,
										})}
									</span>
								</div>
							</div>
							<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
								<div className='flex justify-between items-center mb-1'>
									<span className='text-[11px] text-gray-600'>Trading Days:</span>
									<span className='text-[11px] font-medium text-gray-900'>
										{summaryExtras.tradingDays}
									</span>
								</div>
							</div>
							{isAdminView && (
								<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
									<div className='flex justify-between items-center mb-1'>
										<span className='text-[11px] text-gray-600'>Active Users:</span>
										<span className='text-[11px] font-medium text-gray-900'>
											{summaryExtras.activeUsers}
										</span>
									</div>
								</div>
							)}
							<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
								<div className='flex justify-between items-center mb-1'>
									<span className='text-[11px] text-gray-600'>Win Rate:</span>
									<span className='text-[11px] font-medium text-gray-900'>
										{(summaryExtras.winRate ?? 0).toFixed(1)}%
									</span>
								</div>
							</div>
							<div className='border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md transition-all bg-white'>
								<div className='flex justify-between items-center mb-1'>
									<span className='text-[11px] text-gray-600'>Avg PNL/Day:</span>
									<span
										className={`text-[11px] font-medium ${getPNLClass(summaryExtras.avgPnlPerDay ?? 0)}`}
									>
										{formatPNL(summaryExtras.avgPnlPerDay ?? 0)}
									</span>
								</div>
							</div>
						</>
					)}
				</div>
				{/* By Broker / By Strategy tables: toggle first condition to `true` to show again */}
				{false &&
					((apiSummary?.broker_wise_percentage?.length ?? 0) > 0 ||
						(apiSummary?.strategy_wise_percentage?.length ?? 0) > 0) && (
						<div className='mt-4 space-y-3'>
							{(apiSummary?.broker_wise_percentage?.length ?? 0) > 0 && (
								<div>
									<h3 className='text-[11px] font-semibold text-gray-700 mb-2'>
										By Broker
									</h3>
									<div className='overflow-x-auto'>
										<table className='w-full text-[10px]'>
											<thead>
												<tr className='border-b'>
													<th className='text-left py-1'>Broker</th>
													<th className='text-right'>Entries</th>
													<th className='text-right'>Margin</th>
													<th className='text-right'>Net PNL</th>
													<th className='text-right'>%</th>
												</tr>
											</thead>
											<tbody>
												{(apiSummary?.broker_wise_percentage ?? []).map((b, i) => (
													<tr key={i} className='border-b border-gray-100'>
														<td className='py-1'>{b.broker}</td>
														<td className='text-right'>{b.total_entries}</td>
														<td className='text-right'>
															₹{(b.margin ?? 0).toLocaleString('en-IN', {
																maximumFractionDigits: 0,
															})}
														</td>
														<td
															className={`text-right font-medium ${getPNLClass(b.total_net_pnl ?? 0)}`}
														>
															{formatPNL(b.total_net_pnl ?? 0)}
														</td>
														<td className='text-right'>
															{(b.pnl_percentage ?? 0).toFixed(2)}%
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</div>
							)}
							{(apiSummary?.strategy_wise_percentage?.length ?? 0) > 0 && (
								<div>
									<h3 className='text-[11px] font-semibold text-gray-700 mb-2'>
										By Strategy
									</h3>
									<div className='overflow-x-auto'>
										<table className='w-full text-[10px]'>
											<thead>
												<tr className='border-b'>
													<th className='text-left py-1'>Strategy</th>
													<th className='text-right'>Entries</th>
													<th className='text-right'>Net PNL</th>
													<th className='text-right'>%</th>
												</tr>
											</thead>
											<tbody>
												{(apiSummary?.strategy_wise_percentage ?? []).map((s, i) => (
													<tr key={i} className='border-b border-gray-100'>
														<td className='py-1'>{s.strategy}</td>
														<td className='text-right'>{s.total_entries}</td>
														<td
															className={`text-right font-medium ${getPNLClass(s.total_net_pnl ?? 0)}`}
														>
															{formatPNL(s.total_net_pnl ?? 0)}
														</td>
														<td className='text-right'>
															{(s.pnl_percentage ?? 0).toFixed(2)}%
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</div>
							)}
						</div>
					)}
			</div>

			<>
				<div className='bg-white rounded border border-gray-200 p-2 flex flex-wrap items-center justify-between gap-2'>
						<span className='text-[11px] font-medium text-gray-700'>
							Calendar range (same as API fetch)
							{!isAdminView && (
								<span className='ml-1.5 font-normal text-gray-500'>
									— your entries only
								</span>
							)}
						</span>
						<div className='flex items-center gap-2 flex-wrap'>
							<label className='text-[11px] text-gray-600'>From</label>
							<input
								type='date'
								value={startDate}
								onChange={(e) => setStartDate(e.target.value)}
								className='px-2 py-1.5 text-[11px] border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500'
							/>
							<label className='text-[11px] text-gray-600'>To</label>
							<input
								type='date'
								value={endDate}
								onChange={(e) => setEndDate(e.target.value)}
								className='px-2 py-1.5 text-[11px] border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500'
							/>
							<button
								type='button'
								onClick={() => fetchDataEntries()}
								className='px-2.5 py-1.5 text-[11px] font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded-lg hover:bg-gray-200 transition-colors'
							>
								{loadingEntries ? (
									<Loader2 className='w-3.5 h-3.5 animate-spin' />
								) : (
									'Refresh'
								)}
							</button>
						</div>
						{loadingEntries && (
							<span className='w-full text-[10px] text-gray-500 flex items-center gap-1.5 sm:w-auto'>
								<Loader2 className='w-3.5 h-3.5 animate-spin' />
								Loading entries…
							</span>
						)}
					</div>

					<DataEntryCalendar
						entries={displayEntries}
						rangeStart={startDate}
						rangeEnd={endDate}
						onNavigateMonth={({ start, end }) => {
							setStartDate(start);
							setEndDate(end);
						}}
						onEditEntry={startEditEntry}
						onDeleteEntry={handleDeleteEntry}
						deletingEntryId={deletingEntryId}
					/>
			</>

			{/* Entries list — same date range & displayEntries as calendar */}
			<div className='bg-white rounded border border-gray-200 p-3'>
				<div className='flex flex-wrap items-center justify-between gap-3 mb-3'>
					<h2 className='text-sm font-semibold text-gray-900'>
						{isAdminView
							? 'Entries by Employee'
							: `My Entries${loggedInEmployee?.name ? ` (${loggedInEmployee.name})` : ''}`}
					</h2>
					<div className='flex items-center gap-2 flex-wrap'>
						<label className='text-[11px] text-gray-600'>From</label>
						<input
							type='date'
							value={startDate}
							onChange={(e) => setStartDate(e.target.value)}
							className='px-2 py-1.5 text-[11px] border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500'
						/>
						<label className='text-[11px] text-gray-600'>To</label>
						<input
							type='date'
							value={endDate}
							onChange={(e) => setEndDate(e.target.value)}
							className='px-2 py-1.5 text-[11px] border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500'
						/>
						<button
							type='button'
							onClick={() => fetchDataEntries()}
							className='px-2.5 py-1.5 text-[11px] font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded-lg hover:bg-gray-200 transition-colors'
						>
							{loadingEntries ? (
								<Loader2 className='w-3.5 h-3.5 animate-spin' />
							) : (
								'Refresh'
							)}
						</button>
					</div>
				</div>
				<div className='overflow-x-auto max-h-[min(70vh,1200px)] overflow-y-auto'>
					{loadingEntries ? (
						<div className='py-6 text-center text-[11px] text-gray-500'>
							<Loader2 className='w-5 h-5 animate-spin mx-auto mb-2' />
							Loading entries...
						</div>
					) : displayEntries.length === 0 ? (
						<div className='py-6 text-center text-[11px] text-gray-500'>
							<TrendingDown className='w-6 h-6 mx-auto mb-2 text-gray-300' />
							No entries in this range. Adjust dates or click &quot;New Entry&quot;.
						</div>
					) : (
						<table className='w-full text-[11px]'>
							<thead className='bg-gray-50 border-b border-gray-200 sticky top-0 z-[1]'>
								<tr>
									{isAdminView && (
										<th className='px-2 py-2 text-left font-semibold text-gray-700'>
											Employee
										</th>
									)}
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Date</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Broker</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Server</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Strategy</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>
										Strategy Type
									</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>
										Instrument
									</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Market</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Tag</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Dealer</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Margin</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Turnover</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Gross PNL</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Cost</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Net PNL</th>
									<th className='px-2 py-2 text-left font-semibold text-gray-700'>Comments</th>
									<th className='px-2 py-2 text-right font-semibold text-gray-700'>Actions</th>
								</tr>
							</thead>
							<tbody className='bg-white divide-y divide-gray-100'>
								{displayEntries.map((entry, idx) => {
									const netPnl =
										parseFloat(
											String(entry.netpnl ?? entry.netPnl ?? entry.net_pnl ?? '0')
										) || 0;
									const grossPnl =
										parseFloat(
											String(entry.grosspnl ?? entry.grossPnl ?? entry.gross_pnl ?? '0')
										) || 0;
									const cost = parseFloat(String(entry.cost ?? '0')) || 0;
									const margin =
										entry.marginAllocated ??
										entry.marginallocated ??
										entry.margin_allocated ??
										0;
									const turnover = entry.turnover ?? 0;
									return (
										<tr key={String(entry.id ?? idx)} className='hover:bg-gray-50/50'>
											{isAdminView && (
												<td className='px-2 py-1.5 text-gray-900 font-medium whitespace-nowrap'>
													{entry.employeeName ||
														entry.enteredBy ||
														entry.user_data ||
														'-'}
												</td>
											)}
											<td className='px-2 py-1.5 text-gray-900 whitespace-nowrap'>
												{entry.date
													? new Date(entry.date).toLocaleDateString()
													: '-'}
											</td>
											<td className='px-2 py-1.5 text-gray-900'>{entry.broker || '-'}</td>
											<td className='px-2 py-1.5 text-gray-900'>
												{entry.serverNo ||
													entry.server_no ||
													entry.serverno ||
													'-'}
											</td>
											<td className='px-2 py-1.5 text-gray-900'>
												{entry.strategy || '-'}
											</td>
											<td className='px-2 py-1.5 text-gray-900'>
												{entry.strategyType ||
													entry.strategytype ||
													entry.strategy_type ||
													'-'}
											</td>
											<td className='px-2 py-1.5 text-gray-900'>
												{entry.instrument || '-'}
											</td>
											<td className='px-2 py-1.5 text-gray-900'>{entry.market || '-'}</td>
											<td className='px-2 py-1.5 text-gray-900'>{entry.tag || '-'}</td>
											<td className='px-2 py-1.5 text-gray-900'>
												{entry.dealerId ||
													entry.dealerid ||
													entry.userId ||
													entry.userIdId ||
													entry.userid ||
													'-'}
											</td>
											<td className='px-2 py-1.5 text-right text-gray-900'>
												{margin
													? `₹${Number(margin).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}`
													: '-'}
											</td>
											<td className='px-2 py-1.5 text-right text-gray-900'>
												{turnover
													? Number(turnover).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})
													: '-'}
											</td>
											<td className='px-2 py-1.5 text-right text-gray-900'>
												{formatPNL(grossPnl)}
											</td>
											<td className='px-2 py-1.5 text-right text-gray-900'>
												{formatPNL(cost)}
											</td>
											<td
												className={`px-2 py-1.5 text-right font-medium ${getPNLClass(netPnl)}`}
											>
												{formatPNL(netPnl)}
											</td>
											<td
												className='px-2 py-1.5 text-gray-900 max-w-[140px] truncate'
												title={String(entry.comments || '')}
											>
												{entry.comments || '-'}
											</td>
											<td className='px-2 py-1.5 text-right'>
												<div className='flex items-center justify-end gap-1'>
													<button
														type='button'
														onClick={() => startEditEntry(entry)}
														className='text-[10px] font-medium text-gray-600 hover:text-gray-900 border border-gray-200 rounded px-1.5 py-0.5 hover:border-gray-400'
													>
														Edit
													</button>
													<button
														type='button'
														onClick={() =>
															handleDeleteEntry(String(entry.id ?? ''))
														}
														disabled={
															!entry.id ||
															deletingEntryId === String(entry.id)
														}
														className='text-[10px] font-medium text-red-600 hover:text-red-800 border border-red-200 rounded px-1.5 py-0.5 hover:border-red-400 disabled:opacity-50 inline-flex items-center gap-0.5'
													>
														{deletingEntryId === String(entry.id) ? (
															<Loader2 className='w-3 h-3 animate-spin' />
														) : (
															<>
																<Trash2 className='w-3 h-3' /> Del
															</>
														)}
													</button>
												</div>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					)}
				</div>
			</div>

			{isAdminView && (
				<div className='mb-6 bg-white border border-gray-200 rounded-lg p-3'>
					<div className='flex items-center justify-between gap-3 flex-wrap mb-3'>
						<div className='flex items-center gap-2'>
							<h4 className='text-sm font-bold text-gray-900'>Brokerwise pnl</h4>
							<span className='text-[10px] text-gray-500 bg-gray-100 px-2 py-1 rounded'>
								{startDate} to {endDate}
							</span>
						</div>
					</div>

					<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3'>
						<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
							<div className='p-2 border-b border-gray-200 bg-gray-50'>
								<span className='text-xs font-bold text-gray-900'>Brokers</span>
							</div>
							<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
								{loadingHierarchicalData ? (
									<div className='text-center py-4 text-gray-500 text-xs flex items-center justify-center gap-2'>
										<Loader2 className='w-3.5 h-3.5 animate-spin' />
										Loading…
									</div>
								) : hierarchicalApiData?.hierarchical_breakdown?.length ? (
									[...hierarchicalApiData.hierarchical_breakdown]
										.sort((a: any, b: any) => (b.net_pnl ?? 0) - (a.net_pnl ?? 0))
										.map((broker: any) => (
											<div
												key={broker.broker}
												onClick={() => {
													setSelectedHierarchyBroker(broker.broker);
													setSelectedHierarchyServer(null);
													setSelectedHierarchyClientCode(null);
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
												<div className='flex items-center gap-2 mt-1 flex-wrap'>
													<span
														className={`font-bold ${
															(broker.net_pnl ?? 0) >= 0
																? 'text-green-600'
																: 'text-red-600'
														}`}
													>
														₹
														{Math.abs(broker.net_pnl ?? 0).toLocaleString('en-IN', {
															maximumFractionDigits: 0,
														})}
													</span>
													<span
														className={`text-[10px] font-medium ${
															(broker.pnl_percentage ?? 0) >= 0
																? 'text-green-600'
																: 'text-red-600'
														}`}
													>
														{(broker.pnl_percentage ?? 0) >= 0 ? '+' : ''}
														{Number(broker.pnl_percentage ?? 0).toFixed(2)}%
													</span>
													<span className='text-[10px] text-gray-500'>
														{broker.total_entries ?? 0} entries
													</span>
												</div>
											</div>
										))
								) : (
									<div className='text-center py-4 text-gray-500 text-xs'>
										No hierarchical data
									</div>
								)}
							</div>
						</div>

						<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
							<div className='p-2 border-b border-gray-200 bg-gray-50'>
								<span className='text-xs font-bold text-gray-900'>Servers</span>
							</div>
							<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
								{!selectedHierarchyBroker ? (
									<div className='text-center py-4 text-gray-500 text-xs'>
										Select a broker first
									</div>
								) : hierarchicalApiData?.hierarchical_breakdown ? (
									(() => {
										const brokerData = hierarchicalApiData.hierarchical_breakdown.find(
											(b: any) => b.broker === selectedHierarchyBroker
										);
										if (!brokerData?.servers?.length) {
											return (
												<div className='text-center py-4 text-gray-500 text-xs'>
													No servers found
												</div>
											);
										}
										return [...brokerData.servers]
											.sort((a: any, b: any) => (b.net_pnl ?? 0) - (a.net_pnl ?? 0))
											.map((server: any) => (
												<div
													key={server.server_id ?? server.server_name}
													onClick={() => {
														setSelectedHierarchyServer(server.server_name);
														setSelectedHierarchyClientCode(null);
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
													<div className='flex items-center gap-2 mt-1 flex-wrap'>
														<span
															className={`font-bold ${
																(server.net_pnl ?? 0) >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															₹
															{Math.abs(server.net_pnl ?? 0).toLocaleString('en-IN', {
																maximumFractionDigits: 0,
															})}
														</span>
														<span
															className={`text-[10px] font-medium ${
																(server.pnl_percentage ?? 0) >= 0
																	? 'text-green-600'
																	: 'text-red-600'
															}`}
														>
															{(server.pnl_percentage ?? 0) >= 0 ? '+' : ''}
															{Number(server.pnl_percentage ?? 0).toFixed(2)}%
														</span>
														<span className='text-[10px] text-gray-500'>
															{server.total_entries ?? 0} entries
														</span>
													</div>
												</div>
											));
									})()
								) : (
									<div className='text-center py-4 text-gray-500 text-xs'>
										No data
									</div>
								)}
							</div>
						</div>

						<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
							<div className='p-2 border-b border-gray-200 bg-gray-50'>
								<span className='text-xs font-bold text-gray-900'>Client Codes</span>
							</div>
							<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
								{!selectedHierarchyServer ? (
									<div className='text-center py-4 text-gray-500 text-xs'>
										Select a server first
									</div>
								) : displayHierarchyClientRows.length === 0 ? (
									<div className='text-center py-4 text-gray-500 text-xs'>
										No client code breakdown for this server (API may only return
										broker/server). Loaded entries in this date range will fill this
										when available.
									</div>
								) : (
									displayHierarchyClientRows.map((row) => (
										<div
											key={row.key}
											onClick={() => setSelectedHierarchyClientCode(row.key)}
											className={`p-2 rounded cursor-pointer transition-all text-xs ${
												selectedHierarchyClientCode === row.key
													? 'bg-gray-100 border border-gray-900 shadow-sm'
													: 'bg-white border border-gray-200 hover:bg-gray-50'
											}`}
										>
											<div className='flex items-center justify-between gap-1'>
												<span className='font-semibold text-gray-900 font-mono text-[10px] truncate'>
													{row.key}
												</span>
												<ChevronRight className='w-3 h-3 text-gray-400 flex-shrink-0' />
											</div>
											<div className='flex items-center gap-2 mt-1'>
												<span
													className={`font-bold ${
														row.net >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													₹
													{Math.abs(row.net).toLocaleString('en-IN', {
														maximumFractionDigits: 0,
													})}
												</span>
												<span className='text-[10px] text-gray-500'>
													{row.count} entries
												</span>
											</div>
										</div>
									))
								)}
							</div>
						</div>

						<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
							<div className='p-2 border-b border-gray-200 bg-gray-50'>
								<span className='text-xs font-bold text-gray-900'>Users</span>
							</div>
							<div className='p-1.5 space-y-1 max-h-64 overflow-y-auto'>
								{!selectedHierarchyClientCode ? (
									<div className='text-center py-4 text-gray-500 text-xs'>
										Select a client code first
									</div>
								) : hierarchyFromEntries.userRows.length === 0 ? (
									<div className='text-center py-4 text-gray-500 text-xs'>
										No user rows for this client code in loaded entries.
									</div>
								) : (
									hierarchyFromEntries.userRows.map((u) => (
										<div
											key={u.key}
											className='p-2 rounded bg-white border border-gray-200 text-xs'
										>
											<div className='flex items-center justify-between'>
												<span className='font-semibold text-gray-900 truncate' title={u.key}>
													{u.key}
												</span>
											</div>
											<div className='flex items-center gap-2 mt-1'>
												<span
													className={`font-bold ${
														u.net >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													₹
													{Math.abs(u.net).toLocaleString('en-IN', {
														maximumFractionDigits: 0,
													})}
												</span>
												<span className='text-[10px] text-gray-500'>
													{u.count} trades
												</span>
											</div>
										</div>
									))
								)}
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Entry Form Modal */}
			{showModal && (
				<div className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-gray-200'>
						<div className='p-3 border-b border-gray-200 bg-gray-50'>
							<div className='flex items-center justify-between'>
								<h2 className='text-sm font-bold text-gray-900'>
									{editingEntryId ? 'Edit Entry' : 'New Trading Entry'}
								</h2>
								<button
									onClick={() => {
										setShowModal(false);
										resetForm();
									}}
									className='p-2 hover:bg-gray-200 rounded-lg transition-colors'
								>
									<X className='w-5 h-5' />
								</button>
							</div>
						</div>
						<form
							onSubmit={handleSubmit}
							className='p-4 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4'
						>
							{/* Row 1: Broker + Server */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Broker *
									</label>
									<select
										value={formData.broker}
										onChange={(e) => {
											const name = e.target.value;
											const broker = brokers.find(
												(b) => (b.name || b.broker_name) === name
											);
											setFormData({
												...formData,
												broker: name,
												brokerId: broker?.id || broker?.broker_id || '',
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
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Broker</option>
										{brokers.map((b) => (
											<option
												key={b.id}
												value={b.name || b.broker_name}
											>
												{b.name || b.broker_name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Server *
									</label>
									<select
										value={formData.serverNo}
										onChange={(e) => {
											const name = e.target.value;
											const server = filteredServers.find(
												(s) => (s.server_name || s.name || s.code) === name
											);
											setFormData({
												...formData,
												serverNo: name,
												serverId: server?.id || server?.server_id || '',
												serverIp: '',
												serverIpId: '',
												userId: '',
												dealerId: '',
												entityMappingId: '',
											});
										}}
										required
										disabled={!formData.broker}
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50'
									>
										<option value=''>Select Server</option>
										{filteredServers.map((s) => (
											<option
												key={s.id}
												value={s.server_name || s.name || s.code}
											>
												{s.server_name || s.name || s.code}
											</option>
										))}
									</select>
								</div>
							</div>

							{/* Row 2: Client Code + User */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Client Code *
									</label>
									<select
										value={formData.serverIp}
										onChange={(e) => {
											const val = e.target.value;
											const ip = filteredServerIps.find(
												(ip) => (ip.ipAddress || ip.client_code) === val
											);
											setFormData({
												...formData,
												serverIp: val,
												serverIpId: ip?.id || ip?.server_ip_id || '',
												userId: '',
												dealerId: '',
												entityMappingId: '',
											});
										}}
										required
										disabled={!formData.serverNo}
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50'
									>
										<option value=''>Select Client Code</option>
										{filteredServerIps.map((ip) => (
											<option
												key={ip.id}
												value={ip.ipAddress || ip.client_code}
											>
												{ip.ipAddress || ip.client_code}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										User ID *
									</label>
									<select
										value={formData.userId}
										onChange={(e) => {
											const selectedUserId = e.target.value;
											const selectedUser = filteredUsers.find(
												(u) =>
													(u.dealer_id ?? u.dealerId ?? u.user_id ?? u.code ?? u.id)?.toString() === selectedUserId
											);
											const userIdToMatch = (
												selectedUser?.dealer_id ??
												selectedUser?.dealerId ??
												selectedUser?.id ??
												selectedUser?.user_id
											)?.toString();
											const serverIpIdToMatch = formData.serverIpId?.toString();
											const mapping = entityMappings.find((m: { dealerId?: string; dealer_id?: string; userId?: string; user_id?: string; serverIpId?: string; server_ip_id?: string }) => {
												const mappingUserId = (m.dealerId ?? m.dealer_id ?? m.userId ?? m.user_id)?.toString();
												const mappingServerIpId = (m.serverIpId ?? m.server_ip_id)?.toString();
												return mappingUserId === userIdToMatch && mappingServerIpId === serverIpIdToMatch;
											});
											setFormData((prev) => ({
												...prev,
												userId: selectedUserId,
												dealerId: selectedUser?.dealer_id ?? selectedUser?.dealerId ?? selectedUser?.id ?? selectedUser?.user_id ?? '',
												entityMappingId: mapping?.id ?? mapping?.entity_mapping_id ?? '',
											}));
										}}
										required
										disabled={!isAdminView || !formData.serverIp || filteredUsers.length === 0}
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50'
									>
										<option value=''>Select User</option>
										{filteredUsers.map((u) => {
											const odUserId = (u.dealer_id ?? u.dealerId ?? u.user_id ?? u.code ?? u.id)?.toString();
											const username = u.username || u.name;
											return (
												<option key={u.id || u.user_id || u.dealer_id} value={odUserId}>
													{odUserId} {username ? `(${username})` : ''}
												</option>
											);
										})}
									</select>
								</div>
							</div>

							{/* Row 3: Exchange + Strategy */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Exchange *
									</label>
									<select
										value={formData.market}
										onChange={(e) =>
											setFormData({ ...formData, market: e.target.value })
										}
										required
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Exchange</option>
										{exchanges.map((ex) => (
											<option
												key={ex.id}
												value={ex.exchange_name || ex.name}
											>
												{ex.exchange_name || ex.name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Strategy *
									</label>
									<select
										value={formData.strategy}
										onChange={(e) =>
											setFormData({ ...formData, strategy: e.target.value })
										}
										required
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Strategy</option>
										{strategies.map((s) => (
											<option
												key={s.id}
												value={s.strategy_name || s.name}
											>
												{s.strategy_name || s.name}
											</option>
										))}
									</select>
								</div>
							</div>

							{/* Row 4: Strategy Type + Instrument */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Strategy Type *
									</label>
									<select
										value={formData.strategyType}
										onChange={(e) =>
											setFormData({ ...formData, strategyType: e.target.value })
										}
										required
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Type</option>
										{strategyTypes.map((st) => (
											<option
												key={st.id}
												value={st.strategytype_name || st.name}
											>
												{st.strategytype_name || st.name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Instrument *
									</label>
									<select
										value={formData.instrument}
										onChange={(e) =>
											setFormData({ ...formData, instrument: e.target.value })
										}
										required
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Instrument</option>
										{instruments.map((i) => (
											<option
												key={i.id}
												value={i.instrument_name || i.name}
											>
												{i.instrument_name || i.name}
											</option>
										))}
									</select>
								</div>
							</div>

							{/* Row 5: Date + Margin */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Date *
									</label>
									<input
										type='date'
										value={formData.date}
										onChange={(e) =>
											setFormData({ ...formData, date: e.target.value })
										}
										required
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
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
										placeholder='Enter margin'
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									/>
								</div>
							</div>

							{/* Row 6: Gross PnL + Cost + Net PnL */}
							<div className='grid grid-cols-3 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Gross P&L *
									</label>
									<input
										type='number'
										value={formData.grossPnl}
										onChange={(e) =>
											setFormData({ ...formData, grossPnl: e.target.value })
										}
										required
										placeholder='0'
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Cost *
									</label>
									<input
										type='number'
										value={formData.cost}
										onChange={(e) =>
											setFormData({ ...formData, cost: e.target.value })
										}
										required
										placeholder='0'
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Net P&L
									</label>
									<input
										type='number'
										value={formData.netPnl}
										readOnly
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 font-semibold'
									/>
								</div>
							</div>

							{/* Row 7: Tag + Turnover */}
							<div className='grid grid-cols-2 gap-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Tag
									</label>
									<select
										value={formData.tag}
										onChange={(e) =>
											setFormData({ ...formData, tag: e.target.value })
										}
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									>
										<option value=''>Select Tag</option>
										{tags.map((t) => (
											<option
												key={t.id}
												value={t.tag_name || t.name}
											>
												{t.tag_name || t.name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Turnover
									</label>
									<input
										type='number'
										value={formData.turnover}
										onChange={(e) =>
											setFormData({ ...formData, turnover: e.target.value })
										}
										placeholder='0'
										className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
									/>
								</div>
							</div>

							{/* Comments */}
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Comments
								</label>
								<textarea
									value={formData.comments}
									onChange={(e) =>
										setFormData({ ...formData, comments: e.target.value })
									}
									rows={2}
									placeholder='Any notes...'
									className='w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500'
								/>
							</div>

							{/* Footer */}
							<div className='p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2'>
								<button
									type='button'
									onClick={() => {
										setShowModal(false);
										resetForm();
									}}
									className='px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-gray-400 hover:shadow-sm'
								>
									Cancel
								</button>
								<button
									type='submit'
									disabled={submitting}
									className='px-4 py-1.5 text-xs font-semibold text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 flex items-center gap-1.5'
								>
								{submitting ? (
									<>
										<Loader2 className='w-4 h-4 animate-spin' />
										Submitting...
									</>
								) : (
									<>
										<Save className='w-4 h-4' />
										{editingEntryId ? 'Save changes' : 'Submit Entry'}
									</>
								)}
							</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Edit/Delete Requests Modal */}
			{showRequestsModal && (
				<div className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-gray-200 flex flex-col'>
						<div className='p-3 border-b border-gray-200 bg-gray-50 flex-shrink-0'>
							<div className='flex items-center justify-between'>
								<h2 className='text-sm font-bold text-gray-900'>
									Edit/Delete Requests
								</h2>
								<button
									onClick={() => setShowRequestsModal(false)}
									className='p-2 hover:bg-gray-200 rounded-lg transition-colors'
								>
									<X className='w-5 h-5' />
								</button>
							</div>
							<p className='text-[10px] text-gray-500 mt-1'>
								Pending items need approve or decline. 
								the API includes snapshots.
							</p>
						</div>
						<div className='p-4 overflow-y-auto flex-1 min-h-0'>
							{requestsLoading ? (
								<div className='flex items-center justify-center py-12 gap-2 text-gray-500'>
									<Loader2 className='w-5 h-5 animate-spin' />
									<span className='text-xs'>Loading requests...</span>
								</div>
							) : requestsError ? (
								<div className='py-4 text-center'>
									<p className='text-xs text-red-600 mb-2'>{requestsError}</p>
									<button
										onClick={fetchDataEntryRequests}
										className='text-xs text-blue-600 hover:underline'
									>
										Retry
									</button>
								</div>
							) : requests.length === 0 ? (
								<p className='text-xs text-gray-500 text-center py-8'>
									No edit or delete requests yet.
								</p>
							) : (
								<div className='space-y-8'>
									<section>
										<div className='flex items-center gap-2 mb-3'>
											<h3 className='text-xs font-bold text-amber-900 uppercase tracking-wide'>
												Needs your action
											</h3>
											<span className='text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-medium'>
												{pendingRequests.length}
											</span>
										</div>
										{pendingRequests.length === 0 ? (
											<p className='text-[10px] text-gray-500 py-2 border border-dashed border-gray-200 rounded-lg px-3'>
												No pending requests — you&apos;re caught up.
											</p>
										) : (
											<ul className='space-y-4'>
												{pendingRequests.map((req: any) => {
													const id = (
														req.id ??
														req.request_id ??
														req.entry_id ??
														''
													).toString();
													const typeRaw =
														req.type ?? req.request_type ?? req.action ?? 'edit';
													const type = String(typeRaw).toLowerCase();
													const requesterName =
														getDataEntryRequesterDisplayName(req) || '—';
													const metaDate =
														req.created_at ?? req.requested_at ?? req.date ?? '';
													const isDelete = type.includes('delete');
													const entryId = getRequestEntryId(req);
													const prevSnap =
														extractPreviousSnapshot(req) ??
														(entryId ? requestEntrySnapshots[entryId] : null);
													const nextSnap = extractProposedSnapshot(req);
													const isActioning = actioningRequestId === id;
													const st = normalizeDataEntryRequestStatus(req);
													const statusLabel =
														(req.status ?? req.state ?? st).toString() || 'pending';
													return (
														<li
															key={`pending-${id}`}
															className='border border-amber-200/80 rounded-lg p-3 bg-amber-50/40 shadow-sm'
														>
															<div className='flex flex-wrap items-start justify-between gap-3 mb-3'>
																<div className='min-w-0 flex-1'>
																	<div className='flex flex-wrap items-center gap-2 mb-1'>
																		<span className='text-xs font-semibold text-gray-900'>
																			{requesterName}
																		</span>
																		<span className='text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 capitalize'>
																			{typeRaw}
																		</span>
																		<span className='text-[10px] px-1.5 py-0.5 rounded bg-white border border-gray-200 text-gray-700'>
																			{statusLabel}
																		</span>
																	</div>
																	<p className='text-[10px] text-gray-500'>
																		{typeof metaDate === 'string'
																			? metaDate.slice(0, 10)
																			: metaDate}
																		{req.broker && ` • ${req.broker}`}
																	</p>
																</div>
																<div className='flex items-center gap-1 flex-shrink-0'>
																	<button
																		type='button'
																		onClick={() => handleApproveRequest(id)}
																		disabled={isActioning}
																		className='p-1.5 text-green-700 hover:bg-green-50 rounded border border-green-200 disabled:opacity-50'
																		title='Approve'
																	>
																		{isActioning ? (
																			<Loader2 className='w-3.5 h-3.5 animate-spin' />
																		) : (
																			<CheckCircle className='w-3.5 h-3.5' />
																		)}
																	</button>
																	<button
																		type='button'
																		onClick={() => handleDeclineRequest(id)}
																		disabled={isActioning}
																		className='p-1.5 text-red-700 hover:bg-red-50 rounded border border-red-200 disabled:opacity-50'
																		title='Decline'
																	>
																		<XCircle className='w-3.5 h-3.5' />
																	</button>
																</div>
															</div>
															{isDelete ? (
																<DataEntryRequestSnapshotTable
																	raw={
																		(prevSnap ??
																			nextSnap ??
																			req) as Record<string, unknown>
																	}
																	title='Entry targeted for deletion'
																/>
															) : (
																<DataEntryRequestEditCompare
																	prevSnap={prevSnap}
																	nextSnap={
																		(nextSnap ??
																			req) as Record<string, unknown>
																	}
																/>
															)}
														</li>
													);
												})}
											</ul>
										)}
									</section>

									{(approvedRequests.length > 0 || declinedRequests.length > 0) && (
										<section className='space-y-6'>
											{approvedRequests.length > 0 && (
												<div>
													<div className='flex items-center gap-2 mb-3'>
														<h3 className='text-xs font-bold text-green-900 uppercase tracking-wide'>
															Approved
														</h3>
														<span className='text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-900 font-medium'>
															{approvedRequests.length}
														</span>
													</div>
													<ul className='space-y-4'>
														{approvedRequests.map((req: any) => {
															const id = (
																req.id ??
																req.request_id ??
																req.entry_id ??
																''
															).toString();
															const typeRaw =
																req.type ?? req.request_type ?? req.action ?? 'edit';
															const type = String(typeRaw).toLowerCase();
															const requesterName =
																getDataEntryRequesterDisplayName(req) || '—';
															const metaDate =
																req.created_at ?? req.requested_at ?? req.date ?? '';
															const isDelete = type.includes('delete');
															const entryId = getRequestEntryId(req);
															const prevSnap =
																extractPreviousSnapshot(req) ??
																(entryId ? requestEntrySnapshots[entryId] : null);
															const nextSnap = extractProposedSnapshot(req);
															return (
																<li
																	key={`approved-${id}`}
																	className='border border-green-200/70 rounded-lg p-3 bg-green-50/30'
																>
																	<div className='flex flex-wrap items-center gap-2 mb-3'>
																		<span className='text-xs font-semibold text-gray-900'>
																			{requesterName}
																		</span>
																		<span className='text-[10px] px-1.5 py-0.5 rounded bg-white border border-gray-200 capitalize'>
																			{typeRaw}
																		</span>
																		<span className='text-[10px] text-gray-500'>
																			{typeof metaDate === 'string'
																				? metaDate.slice(0, 10)
																				: metaDate}
																			{req.broker && ` • ${req.broker}`}
																		</span>
																	</div>
																	{isDelete ? (
																		<DataEntryRequestSnapshotTable
																			raw={
																				(prevSnap ??
																					nextSnap ??
																					req) as Record<string, unknown>
																			}
																			title='Entry (at time of request)'
																		/>
																	) : (
																		<DataEntryRequestEditCompare
																			prevSnap={prevSnap}
																			nextSnap={
																				(nextSnap ??
																					req) as Record<string, unknown>
																			}
																		/>
																	)}
																</li>
															);
														})}
													</ul>
												</div>
											)}
											{declinedRequests.length > 0 && (
												<div>
													<div className='flex items-center gap-2 mb-3'>
														<h3 className='text-xs font-bold text-red-900 uppercase tracking-wide'>
															Declined
														</h3>
														<span className='text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-900 font-medium'>
															{declinedRequests.length}
														</span>
													</div>
													<ul className='space-y-4'>
														{declinedRequests.map((req: any) => {
															const id = (
																req.id ??
																req.request_id ??
																req.entry_id ??
																''
															).toString();
															const typeRaw =
																req.type ?? req.request_type ?? req.action ?? 'edit';
															const type = String(typeRaw).toLowerCase();
															const requesterName =
																getDataEntryRequesterDisplayName(req) || '—';
															const metaDate =
																req.created_at ?? req.requested_at ?? req.date ?? '';
															const isDelete = type.includes('delete');
															const entryId = getRequestEntryId(req);
															const prevSnap =
																extractPreviousSnapshot(req) ??
																(entryId ? requestEntrySnapshots[entryId] : null);
															const nextSnap = extractProposedSnapshot(req);
															return (
																<li
																	key={`declined-${id}`}
																	className='border border-red-200/70 rounded-lg p-3 bg-red-50/20'
																>
																	<div className='flex flex-wrap items-center gap-2 mb-3'>
																		<span className='text-xs font-semibold text-gray-900'>
																			{requesterName}
																		</span>
																		<span className='text-[10px] px-1.5 py-0.5 rounded bg-white border border-gray-200 capitalize'>
																			{typeRaw}
																		</span>
																		<span className='text-[10px] text-gray-500'>
																			{typeof metaDate === 'string'
																				? metaDate.slice(0, 10)
																				: metaDate}
																			{req.broker && ` • ${req.broker}`}
																		</span>
																	</div>
																	{isDelete ? (
																		<DataEntryRequestSnapshotTable
																			raw={
																				(prevSnap ??
																					nextSnap ??
																					req) as Record<string, unknown>
																			}
																			title='Entry (at time of request)'
																		/>
																	) : (
																		<DataEntryRequestEditCompare
																			prevSnap={prevSnap}
																			nextSnap={
																				(nextSnap ??
																					req) as Record<string, unknown>
																			}
																		/>
																	)}
																</li>
															);
														})}
													</ul>
												</div>
											)}
										</section>
									)}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
