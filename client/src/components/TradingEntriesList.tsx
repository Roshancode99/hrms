import { useState, useEffect } from 'react';
import {
	Edit,
	Trash2,
	Calendar,
	Filter,
	RefreshCw,
	FileText,
	TrendingUp,
	ArrowUpDown,
	X,
	Server,
	User,
	Target,
	DollarSign,
	BarChart,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';

interface TradingEntry {
	id: string;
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
	screenshot?: string;
	createdAt: string;
}

interface Pagination {
	page: number;
	limit: number;
	total: number;
	pages: number;
}

const TradingEntriesList = () => {
	const { toast } = useToast();
	const [entries, setEntries] = useState<TradingEntry[]>([]);
	const [loading, setLoading] = useState(false);
	const [pagination, setPagination] = useState<Pagination>({
		page: 1,
		limit: 10,
		total: 0,
		pages: 0,
	});

	const [filters, setFilters] = useState({
		startDate: '',
		endDate: '',
		strategy: '',
		instrument: '',
		serverNo: '',
	});

	const [sortBy, setSortBy] = useState<keyof TradingEntry>('date');
	const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

	// Edit functionality state
	const [showEditModal, setShowEditModal] = useState(false);
	const [editingEntry, setEditingEntry] = useState<TradingEntry | null>(null);
	const [settingsData, setSettingsData] = useState<{
		serverNumbers: Array<{ value: string; margin: number }>;
		userIds: string[];
		strategies: string[];
		strategyTypes: string[];
		instruments: string[];
		tags: Array<string | { value: string; color: string }>;
	}>({
		serverNumbers: [],
		userIds: [],
		strategies: [],
		strategyTypes: [],
		instruments: [],
		tags: [],
	});
	const [dataEntryForm, setDataEntryForm] = useState({
		serverNo: '',
		userId: '',
		strategy: '',
		strategyType: '',
		marginAllocated: '',
		instrument: '',
		tag: '',
		date: '',
		high: '',
		low: '',
		grossPnl: '',
		cost: '',
		netPnl: '',
	});
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});
	const [isSubmitting, setIsSubmitting] = useState(false);

	const fetchEntries = async () => {
		setLoading(true);
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			const params = new URLSearchParams({
				page: pagination.page.toString(),
				limit: pagination.limit.toString(),
				sortBy,
				sortOrder,
			});

			// Add filters if they exist
			Object.entries(filters).forEach(([key, value]) => {
				if (value) params.append(key, value);
			});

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

	useEffect(() => {
		fetchEntries();
		fetchSettings();
	}, [pagination.page, sortBy, sortOrder, fetchEntries, fetchSettings]);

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

	const handleEditEntry = (entry: TradingEntry) => {
		setEditingEntry(entry);
		setDataEntryForm({
			serverNo: entry.serverNo,
			userId: entry.userId,
			strategy: entry.strategy,
			strategyType: entry.strategyType,
			marginAllocated: entry.marginAllocated.toString(),
			instrument: entry.instrument,
			tag: entry.tag || '',
			date: new Date(entry.date).toISOString().split('T')[0],
			high: entry.high?.toString() || '',
			low: entry.low?.toString() || '',
			grossPnl: entry.grossPnl.toString(),
			cost: entry.cost.toString(),
			netPnl: entry.netPnl.toString(),
		});
		setShowEditModal(true);
	};

	const validateForm = () => {
		const errors: Record<string, string> = {};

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
		if (!dataEntryForm.high) {
			errors.high = 'High/Max is required';
		} else if (!/^-?\d*\.?\d+$/.test(dataEntryForm.high)) {
			errors.high = 'High/Max must be a valid number';
		}
		if (!dataEntryForm.low) {
			errors.low = 'Low/Min is required';
		} else if (!/^-?\d*\.?\d+$/.test(dataEntryForm.low)) {
			errors.low = 'Low/Min must be a valid number';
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

			if (editingEntry) {
				// Update existing entry
				await api.put(
					`/trading/data-entries/${editingEntry.id}`,
					{
						...dataEntryForm,
						marginAllocated: parseFloat(dataEntryForm.marginAllocated),
						grossPnl: parseFloat(dataEntryForm.grossPnl),
						cost: parseFloat(dataEntryForm.cost),
						netPnl: parseFloat(dataEntryForm.netPnl),
					},
					{
						headers: { Authorization: `Bearer ${token}` },
					}
				);
			}

			// Reset form
			setDataEntryForm({
				serverNo: '',
				userId: '',
				strategy: '',
				strategyType: '',
				marginAllocated: '',
				instrument: '',
				tag: '',
				date: '',
				high: '',
				low: '',
				grossPnl: '',
				cost: '',
				netPnl: '',
			});
			setFormErrors({});
			setShowEditModal(false);
			setEditingEntry(null);

			// Refresh entries list
			await fetchEntries();

			toast({
				title: 'Entry updated successfully!',
				variant: 'success',
			});
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to update entry',
				variant: 'destructive',
			});
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleFilterChange = (key: string, value: string) => {
		setFilters((prev) => ({ ...prev, [key]: value }));
	};

	const applyFilters = () => {
		setPagination((prev) => ({ ...prev, page: 1 }));
		fetchEntries();
	};

	const clearFilters = () => {
		setFilters({
			startDate: '',
			endDate: '',
			strategy: '',
			instrument: '',
			serverNo: '',
		});
		setPagination((prev) => ({ ...prev, page: 1 }));
		setTimeout(fetchEntries, 100);
	};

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
			{/* Header */}
			<div className='mb-3'>
				{/* Quick Actions */}
				<div className='flex items-center gap-3'>
					<button
						onClick={fetchEntries}
						disabled={loading}
						className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:bg-gray-400 transition-colors text-xs'
					>
						<RefreshCw
							className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
						/>
						Refresh
					</button>

					<div className='flex items-center gap-1.5 text-xs text-gray-600'>
						<TrendingUp className='w-3.5 h-3.5' />
						{pagination.total} total entries
					</div>
				</div>
			</div>

			{/* Filters */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='p-6 border-b border-gray-100'>
					<div className='flex items-center gap-2 mb-4'>
						<Filter className='w-5 h-5 text-gray-600' />
						<h3 className='text-lg font-semibold text-gray-900'>Filters</h3>
					</div>

					<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4'>
						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Start Date
							</label>
							<input
								type='date'
								value={filters.startDate}
								onChange={(e) =>
									handleFilterChange('startDate', e.target.value)
								}
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900'
							/>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								End Date
							</label>
							<input
								type='date'
								value={filters.endDate}
								onChange={(e) => handleFilterChange('endDate', e.target.value)}
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900'
							/>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Strategy
							</label>
							<input
								type='text'
								value={filters.strategy}
								onChange={(e) => handleFilterChange('strategy', e.target.value)}
								placeholder='Filter by strategy'
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900'
							/>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Instrument
							</label>
							<input
								type='text'
								value={filters.instrument}
								onChange={(e) =>
									handleFilterChange('instrument', e.target.value)
								}
								placeholder='Filter by instrument'
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900'
							/>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Server No
							</label>
							<input
								type='text'
								value={filters.serverNo}
								onChange={(e) => handleFilterChange('serverNo', e.target.value)}
								placeholder='Filter by server'
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900'
							/>
						</div>
					</div>

					<div className='flex items-center gap-3 mt-4'>
						<button
							onClick={applyFilters}
							className='px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors'
						>
							Apply Filters
						</button>
						<button
							onClick={clearFilters}
							className='px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors'
						>
							Clear All
						</button>
					</div>
				</div>
			</div>

			{/* Entries Table */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h3 className='text-lg font-semibold text-gray-900'>
						Trading Records
					</h3>
				</div>

				{loading ? (
					<div className='flex justify-center py-12'>
						<div className='animate-spin rounded-full h-8 w-8 border-2 border-gray-900 border-t-transparent'></div>
					</div>
				) : entries.length === 0 ? (
					<div className='text-center py-12'>
						<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
						<h3 className='text-lg font-medium text-gray-900 mb-2'>
							No entries found
						</h3>
						<p className='text-gray-500'>
							No trading entries match your current filters
						</p>
					</div>
				) : (
					<>
						<div className='overflow-x-auto'>
							<table className='w-full text-xs'>
								<thead className='bg-gray-50 border-b border-gray-200'>
									<tr>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='date'>Date</SortButton>
										</th>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='serverNo'>Server</SortButton>
										</th>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='userId'>User ID</SortButton>
										</th>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='strategy'>Strategy</SortButton>
										</th>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='instrument'>Instrument</SortButton>
										</th>
										<th className='text-left py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='tag'>Tag</SortButton>
										</th>
										<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='marginAllocated'>Margin</SortButton>
										</th>
										<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='grossPnl'>Gross PnL</SortButton>
										</th>
										<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='cost'>Cost</SortButton>
										</th>
										<th className='text-center py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='dte'>DTE</SortButton>
										</th>
										<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='turnover'>Turnover</SortButton>
										</th>
										<th className='text-right py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											<SortButton column='netPnl'>Net PnL</SortButton>
										</th>
										<th className='text-center py-1.5 px-2 font-semibold text-gray-900 text-xs'>
											Actions
										</th>
									</tr>
								</thead>
								<tbody className='divide-y divide-gray-100'>
									{entries.map((entry) => (
										<tr
											key={entry.id}
											className='hover:bg-gray-50 transition-colors'
										>
											<td className='py-2 px-3 text-xs'>
												<div className='flex items-center gap-2'>
													<Calendar className='w-3.5 h-3.5 text-gray-400' />
													{new Date(entry.date).toLocaleDateString()}
													{entry.screenshot && (
														<button
															onClick={() => {
																const imageUrl = `${
																	import.meta.env.VITE_API_URL ||
																	'http://localhost:3001'
																}/api/trading/uploads/${entry.screenshot}`;
																window.open(imageUrl, '_blank');
															}}
															className='text-xs font-medium text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded hover:bg-blue-200 transition-colors'
														>
															IMG
														</button>
													)}
													{entry.tag && (
														<div className='flex items-center gap-1'>
															<div className='w-2 h-2 rounded-full bg-blue-500 border border-gray-300'></div>
															<span className='text-xs font-medium text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded'>
																TAG
															</span>
														</div>
													)}
												</div>
											</td>
											<td className='py-2 px-3 text-xs font-medium text-gray-900'>
												{entry.serverNo}
											</td>
											<td className='py-2 px-3 text-xs font-medium text-gray-900'>
												{entry.userId}
											</td>
											<td className='py-2 px-3 text-xs'>
												<div>
													<div className='font-medium text-gray-900 flex items-center gap-2'>
														{entry.strategy}
														{entry.tag && (
															<div className='flex items-center gap-1'>
																<div className='w-2 h-2 rounded-full bg-blue-500 border border-gray-300'></div>
																<span className='text-xs font-medium text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded'>
																	{entry.tag}
																</span>
															</div>
														)}
													</div>
													<div className='text-xs text-gray-500'>
														{entry.strategyType}
													</div>
												</div>
											</td>
											<td className='py-2 px-3 text-xs font-medium'>
												{entry.instrument}
											</td>
											<td className='py-2 px-3 text-xs font-medium'>
												{entry.tag ? (
													<div className='flex items-center gap-2'>
														{(() => {
															const tagData = settingsData.tags?.find(
																(tag) =>
																	(typeof tag === 'string'
																		? tag
																		: tag.value) === entry.tag
															);
															if (tagData && typeof tagData === 'object') {
																return (
																	<div
																		className='w-2.5 h-2.5 rounded-full border border-gray-300 flex-shrink-0'
																		style={{ backgroundColor: tagData.color }}
																	></div>
																);
															}
															return null;
														})()}
														<span className='truncate'>{entry.tag}</span>
													</div>
												) : (
													'-'
												)}
											</td>
											<td className='py-2 px-3 text-xs text-right font-medium'>
												₹{entry.marginAllocated?.toLocaleString()}
											</td>
											<td className='py-2 px-3 text-xs text-right font-semibold'>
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
											<td className='py-2 px-3 text-xs text-right font-medium'>
												₹{entry.cost?.toLocaleString()}
											</td>
											<td className='py-2 px-3 text-xs text-center font-medium'>
												{entry.dte !== null ? entry.dte : '-'}
											</td>
											<td className='py-2 px-3 text-xs text-right font-medium'>
												{entry.turnover
													? `₹${entry.turnover.toLocaleString()}`
													: '-'}
											</td>
											<td className='py-2 px-3 text-xs text-right font-bold'>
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
											<td className='py-2 px-3 text-xs'>
												<div className='flex justify-center gap-2'>
													<button
														onClick={() => handleEditEntry(entry)}
														className='p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors'
														title='Edit Entry'
													>
														<Edit className='w-3.5 h-3.5' />
													</button>
													<button
														onClick={() => handleDeleteEntry(entry.id)}
														className='p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors'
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

						{/* Pagination */}
						{pagination.pages > 1 && (
							<div className='p-6 border-t border-gray-100'>
								<div className='flex justify-between items-center'>
									<div className='text-xs text-gray-600'>
										Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
										{Math.min(
											pagination.page * pagination.limit,
											pagination.total
										)}{' '}
										of {pagination.total} entries
									</div>
									<div className='flex items-center gap-2'>
										<button
											onClick={() =>
												setPagination((prev) => ({
													...prev,
													page: prev.page - 1,
												}))
											}
											disabled={pagination.page === 1}
											className='px-3 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
										>
											Previous
										</button>
										<span className='px-4 py-2 text-gray-700'>
											Page {pagination.page} of {pagination.pages}
										</span>
										<button
											onClick={() =>
												setPagination((prev) => ({
													...prev,
													page: prev.page + 1,
												}))
											}
											disabled={pagination.page === pagination.pages}
											className='px-3 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
										>
											Next
										</button>
									</div>
								</div>
							</div>
						)}
					</>
				)}
			</div>

			{/* Edit Entry Modal */}
			{showEditModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
						<div className='p-6 border-b border-gray-100'>
							<div className='flex items-center justify-between'>
								<h2 className='text-xl font-semibold text-gray-900'>
									Edit Trading Entry
								</h2>
								<button
									onClick={() => {
										setShowEditModal(false);
										setEditingEntry(null);
										setDataEntryForm({
											serverNo: '',
											userId: '',
											strategy: '',
											strategyType: '',
											marginAllocated: '',
											instrument: '',
											tag: '',
											date: '',
											high: '',
											low: '',
											grossPnl: '',
											cost: '',
											netPnl: '',
										});
										setFormErrors({});
									}}
									className='p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors'
								>
									<X className='w-5 h-5' />
								</button>
							</div>
							<p className='text-gray-600 mt-1'>
								Update the details for this trading entry
							</p>
						</div>

						<form
							onSubmit={handleFormSubmit}
							className='p-6 space-y-6'
						>
							{/* Trading Information Grid */}
							<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
								{/* Server No Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<Server className='w-3.5 h-3.5 inline mr-2' />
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
								</div>

								{/* User ID Dropdown */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-2'>
										<User className='w-3.5 h-3.5 inline mr-2' />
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
										<Target className='w-3.5 h-3.5 inline mr-2' />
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
										<Target className='w-3.5 h-3.5 inline mr-2' />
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
										<DollarSign className='w-3.5 h-3.5 inline mr-2' />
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
										placeholder='Enter margin amount'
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
										<BarChart className='w-3.5 h-3.5 inline mr-2' />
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
										<Target className='w-3.5 h-3.5 inline mr-2' />
										Tag
									</label>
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
								</div>
							</div>

							{/* Date Picker */}
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-2'>
									<Calendar className='w-3.5 h-3.5 inline mr-2' />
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
								<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
									{/* High/Max Field */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											High/Max *
										</label>
										<input
											type='number'
											step='0.01'
											value={dataEntryForm.high}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													high: e.target.value,
												}))
											}
											placeholder='Enter high/max value'
											className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
												formErrors.high ? 'border-red-500' : 'border-gray-300'
											}`}
										/>
										{formErrors.high && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.high}
											</p>
										)}
									</div>

									{/* Low/Min Field */}
									<div>
										<label className='block text-xs font-medium text-gray-700 mb-2'>
											Low/Min *
										</label>
										<input
											type='number'
											step='0.01'
											value={dataEntryForm.low}
											onChange={(e) =>
												setDataEntryForm((prev) => ({
													...prev,
													low: e.target.value,
												}))
											}
											placeholder='Enter low/min value'
											className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
												formErrors.low ? 'border-red-500' : 'border-gray-300'
											}`}
										/>
										{formErrors.low && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.low}
											</p>
										)}
									</div>
								</div>
							</div>

							{/* PNL Section */}
							<div className='border-t pt-6'>
								<h3 className='text-lg font-medium text-gray-900 mb-4'>
									PNL Breakdown
								</h3>
								<div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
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
								</div>
							</div>

							{/* Submit Button */}
							<div className='pt-6'>
								<button
									type='submit'
									disabled={isSubmitting}
									className='w-full md:w-auto px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2 font-medium'
								>
									{isSubmitting ? 'Updating...' : 'Update Entry'}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
};

export default TradingEntriesList;
