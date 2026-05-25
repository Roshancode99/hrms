import { useState, useEffect, useMemo } from 'react';
import { X, Trash2, Edit2 } from 'lucide-react';

interface HistoryEntry {
	name?: string;
	margin?: number;
	margin_rate?: number;
	interest?: number;
	interest_rate?: number;
	broker_sharing?: number;
	date?: string;
	updated_at?: string;
}

interface CurrentState {
	name?: string;
	margin?: number;
	margin_rate?: number;
	interest?: number;
	interest_rate?: number;
	broker_sharing?: number;
}

interface BrokerData {
	id?: number;
	broker_id?: number;
	name?: string;
	margin?: number;
	margin_rate?: number;
	interest?: number;
	interest_rate?: number;
	broker_sharing?: number;
	current_state?: CurrentState;
	history?: HistoryEntry[];
	created_at?: string;
	updated_at?: string;
}

interface BrokerHistoryModalProps {
	isOpen: boolean;
	onClose: () => void;
	brokerId: string | number | null;
	brokerName?: string;
}

interface TableRow {
	date: string;
	type: 'current' | 'history' | 'created';
	name: string;
	margin: string;
	interest: string;
	sharing: string;
	changes: string; // short description of what changed
	historyIndex: number; // index in the history array for deletion (-1 for current)
}

const BrokerHistoryModal = ({
	isOpen,
	onClose,
	brokerId,
	brokerName,
}: BrokerHistoryModalProps) => {
	const [brokerData, setBrokerData] = useState<BrokerData | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<number | null>(null);
	const [editingIndex, setEditingIndex] = useState<number | null>(null);
	const [editForm, setEditForm] = useState<{
		name: string;
		margin: string;
		interest: string;
		sharing: string;
	} | null>(null);

	const API_BASE_URL =
		'https://microservice.bullscatch.com/api/data/broker_hierarchy';

	const handleDeleteHistoryEntry = async (historyIndex: number) => {
		if (!brokerData || historyIndex < 0) return;

		const confirmDelete = window.confirm(
			'Are you sure you want to delete this history entry?'
		);
		if (!confirmDelete) return;

		setDeleting(historyIndex);
		try {
			// Remove the entry from history array
			const updatedHistory = [...(brokerData.history || [])];
			updatedHistory.splice(historyIndex, 1);

			// Update broker with new history
			const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					...brokerData,
					history: updatedHistory,
				}),
			});

			if (!response.ok) throw new Error('Failed to delete');

			// Update local state
			setBrokerData({
				...brokerData,
				history: updatedHistory,
			});
		} catch (err) {
			alert(err instanceof Error ? err.message : 'Failed to delete entry');
		} finally {
			setDeleting(null);
		}
	};

	const handleEditHistoryEntry = (historyIndex: number) => {
		if (!brokerData || historyIndex < 0) return;

		const historyEntry = brokerData.history?.[historyIndex];
		if (!historyEntry) return;

		// Initialize edit form with current values
		setEditForm({
			name: historyEntry.name || '',
			margin: (historyEntry.margin ?? historyEntry.margin_rate ?? 0).toString(),
			interest: (
				historyEntry.interest ??
				historyEntry.interest_rate ??
				0
			).toString(),
			sharing: (historyEntry.broker_sharing ?? 0).toString(),
		});
		setEditingIndex(historyIndex);
	};

	const handleSaveEdit = async () => {
		if (!brokerData || editingIndex === null || !editForm) return;

		try {
			// Update the history entry
			const updatedHistory = [...(brokerData.history || [])];
			const entryToUpdate = updatedHistory[editingIndex];

			updatedHistory[editingIndex] = {
				...entryToUpdate,
				name: editForm.name.trim(),
				margin: parseFloat(editForm.margin) || 0,
				margin_rate: parseFloat(editForm.margin) || 0,
				interest: parseFloat(editForm.interest) || 0,
				interest_rate: parseFloat(editForm.interest) || 0,
				broker_sharing: parseFloat(editForm.sharing) || 0,
				updated_at: new Date().toISOString(),
			};

			// Update broker with modified history
			const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					...brokerData,
					history: updatedHistory,
				}),
			});

			if (!response.ok) throw new Error('Failed to update');

			// Update local state
			setBrokerData({
				...brokerData,
				history: updatedHistory,
			});

			// Close edit form
			setEditingIndex(null);
			setEditForm(null);
		} catch (err) {
			alert(err instanceof Error ? err.message : 'Failed to update entry');
		}
	};

	const handleCancelEdit = () => {
		setEditingIndex(null);
		setEditForm(null);
	};

	useEffect(() => {
		if (isOpen && brokerId) {
			const fetchBrokerHistory = async () => {
				setLoading(true);
				setError(null);
				try {
					const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`);
					if (!response.ok) throw new Error(`Failed to fetch`);
					setBrokerData(await response.json());
				} catch (err) {
					setError(err instanceof Error ? err.message : 'Failed to fetch');
				} finally {
					setLoading(false);
				}
			};
			fetchBrokerHistory();
		} else {
			setBrokerData(null);
			setError(null);
		}
	}, [isOpen, brokerId]);

	const formatDate = (dateString?: string) => {
		if (!dateString) return '-';
		try {
			const d = new Date(dateString);
			const day = d.getDate().toString().padStart(2, '0');
			const mon = d.toLocaleString('en', { month: 'short' });
			const yr = d.getFullYear().toString().slice(-2);
			const hr = d.getHours().toString().padStart(2, '0');
			const min = d.getMinutes().toString().padStart(2, '0');
			return `${day}-${mon}-${yr} ${hr}:${min}`;
		} catch {
			return dateString;
		}
	};

	const formatMoney = (v?: number | null) =>
		v != null ? '₹' + v.toLocaleString('en-IN') : '-';

	const formatPct = (v?: number | null) => (v != null ? v + '%' : '-');

	const normalizeEntry = (entry: HistoryEntry | CurrentState | BrokerData) => ({
		name: entry.name || '',
		margin: entry.margin ?? (entry as HistoryEntry).margin_rate ?? 0,
		interest: entry.interest ?? (entry as HistoryEntry).interest_rate ?? 0,
		sharing: entry.broker_sharing ?? 0,
	});

	const rows = useMemo((): TableRow[] => {
		if (!brokerData) return [];

		const result: TableRow[] = [];
		const historyArray = Array.isArray(brokerData.history)
			? brokerData.history
			: [];
		const currentState = brokerData.current_state || brokerData;
		const current = normalizeEntry(currentState);

		// Build timeline: current first, then history sorted newest to oldest
		const sorted = [...historyArray].sort((a, b) => {
			const dateA = new Date(a.date || a.updated_at || 0).getTime();
			const dateB = new Date(b.date || b.updated_at || 0).getTime();
			return dateB - dateA;
		});

		const timeline = [
			{
				state: current,
				date: brokerData.updated_at || '',
				type: 'current' as const,
				historyIndex: -1, // current state, not deletable
			},
			...sorted.map((h, i) => ({
				state: normalizeEntry(h),
				date: h.date || h.updated_at || '',
				type: (i === sorted.length - 1 ? 'created' : 'history') as
					| 'created'
					| 'history',
				historyIndex: historyArray.indexOf(h), // original index in history array
			})),
		];

		// If no history, mark current as created too
		if (historyArray.length === 0) {
			timeline[0].type = 'created';
		}

		// Generate rows with change detection
		for (let i = 0; i < timeline.length; i++) {
			const entry = timeline[i];
			const prev = i > 0 ? timeline[i - 1] : null;

			// Build changes string
			const changedFields: string[] = [];
			if (prev) {
				if (entry.state.name !== prev.state.name) changedFields.push('Name');
				if (entry.state.margin !== prev.state.margin) {
					const marginChange = formatMoney(entry.state.margin);
					changedFields.push(`Margin (${marginChange})`);
				}
				if (entry.state.interest !== prev.state.interest)
					changedFields.push('Interest');
				if (entry.state.sharing !== prev.state.sharing)
					changedFields.push('Sharing');
			}

			result.push({
				date: entry.date,
				type: entry.type,
				name: entry.state.name || brokerName || '-',
				margin: formatMoney(entry.state.margin),
				interest: formatPct(entry.state.interest),
				sharing: formatPct(entry.state.sharing),
				changes:
					changedFields.length > 0 ? `→ ${changedFields.join(', ')}` : '',
				historyIndex: entry.historyIndex,
			});
		}

		return result;
	}, [brokerData, brokerName]);

	if (!isOpen) return null;

	const cellClass = 'px-2 py-1.5 border-r border-gray-200 last:border-r-0 ';

	return (
		<div className='fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col ring-1 ring-black/5 overflow-hidden'>
				{/* Header */}
				<div className='px-3 py-2 border-b bg-gray-50 rounded-t-lg'>
					<div className='flex items-center justify-between'>
						<span className='text-sm font-medium text-gray-800'>
							{brokerName || 'Broker'} — History
						</span>
						<button
							onClick={onClose}
							className='p-1 hover:bg-gray-200 rounded'
						>
							<X className='w-4 h-4 text-gray-500' />
						</button>
					</div>
					{/* Current State Summary */}
					{rows.length > 0 && rows[0].type === 'current' && (
						<div className='mt-2 flex items-center gap-3 text-xs bg-blue-50 border border-blue-200 rounded px-2 py-1.5'>
							<span className='text-blue-700 font-semibold'>Current:</span>
							<span className='text-gray-700'>
								<span className='text-gray-500'>Name:</span> {rows[0].name}
							</span>
							<span className='text-gray-700'>
								<span className='text-gray-500'>Margin:</span> {rows[0].margin}
							</span>
							<span className='text-gray-700'>
								<span className='text-gray-500'>Interest:</span>{' '}
								{rows[0].interest}
							</span>
							<span className='text-gray-700'>
								<span className='text-gray-500'>Sharing:</span>{' '}
								{rows[0].sharing}
							</span>
						</div>
					)}
				</div>

				{/* Content */}
				<div className='flex-1 overflow-auto'>
					{loading ? (
						<div className='text-center py-8 text-gray-500 text-xs'>
							Loading...
						</div>
					) : error ? (
						<div className='text-center py-8 text-red-500 text-xs'>{error}</div>
					) : rows.filter((r) => r.type !== 'current').length === 0 ? (
						<div className='text-center py-8 text-gray-500 text-xs'>
							No history entries yet
						</div>
					) : (
						<table className='w-full text-xs border-collapse'>
							<thead>
								<tr className='bg-gray-100 border-b border-gray-300'>
									<th
										className={`${cellClass} text-center font-semibold text-gray-700 w-10`}
									>
										#
									</th>
									<th
										className={`${cellClass} text-left font-semibold text-gray-700 w-28`}
									>
										Date
									</th>
									<th
										className={`${cellClass} text-left font-semibold text-gray-700`}
									>
										Name
									</th>
									<th
										className={`${cellClass} text-right font-semibold text-gray-700 w-24`}
									>
										Margin
									</th>
									<th
										className={`${cellClass} text-right font-semibold text-gray-700 w-14`}
									>
										Interest
									</th>
									<th
										className={`${cellClass} text-right font-semibold text-gray-700 w-14`}
									>
										Sharing
									</th>
									<th
										className={`${cellClass} text-left font-semibold text-gray-700 w-24`}
									>
										Changed
									</th>
									<th
										className={`${cellClass} text-center font-semibold text-gray-700 w-20`}
									>
										Actions
									</th>
								</tr>
							</thead>
							<tbody>
								{rows
									.filter((row) => row.type !== 'current')
									.map((row, i) => (
										<tr
											key={i}
											className={`border-b border-gray-200 ${
												row.type === 'created'
													? 'bg-gray-50'
													: 'bg-white hover:bg-gray-50'
											}`}
										>
											<td className={`${cellClass} text-center text-gray-400`}>
												{i + 1}
											</td>
											<td className={`${cellClass} text-gray-500`}>
												{row.type === 'created' ? (
													<span className='text-gray-600'>
														{formatDate(row.date)}
													</span>
												) : (
													formatDate(row.date)
												)}
											</td>
											<td className={cellClass}>{row.name}</td>
											<td className={`${cellClass} text-right`}>
												{row.margin}
											</td>
											<td className={`${cellClass} text-right`}>
												{row.interest}
											</td>
											<td className={`${cellClass} text-right`}>
												{row.sharing}
											</td>
											<td className={`${cellClass} text-gray-400 text-[10px]`}>
												{row.type === 'created' ? (
													<span className='text-green-600'>Created</span>
												) : row.changes ? (
													<span className='text-orange-500'>{row.changes}</span>
												) : (
													'-'
												)}
											</td>
											<td className={`${cellClass} text-center`}>
												{row.historyIndex >= 0 && (
													<div className='flex items-center justify-center gap-1'>
														<button
															onClick={() =>
																handleEditHistoryEntry(row.historyIndex)
															}
															disabled={deleting === row.historyIndex}
															className='p-1 text-blue-500 hover:bg-blue-100 rounded disabled:opacity-50 disabled:cursor-not-allowed'
															title='Edit this entry'
														>
															<Edit2 className='w-3 h-3' />
														</button>
														<button
															onClick={() =>
																handleDeleteHistoryEntry(row.historyIndex)
															}
															disabled={deleting === row.historyIndex}
															className='p-1 text-red-500 hover:bg-red-100 rounded disabled:opacity-50 disabled:cursor-not-allowed'
															title='Delete this entry'
														>
															<Trash2 className='w-3 h-3' />
														</button>
													</div>
												)}
											</td>
										</tr>
									))}
							</tbody>
						</table>
					)}
				</div>
			</div>

			{/* Edit Modal */}
			{editingIndex !== null && editForm && (
				<div className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md'>
						{/* Header */}
						<div className='flex items-center justify-between px-4 py-3 border-b border-gray-200'>
							<h3 className='text-sm font-semibold text-gray-900'>
								Edit History Entry
							</h3>
							<button
								onClick={handleCancelEdit}
								className='p-1 hover:bg-gray-100 rounded'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>

						{/* Form */}
						<div className='p-4 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Name *
								</label>
								<input
									type='text'
									value={editForm.name}
									onChange={(e) =>
										setEditForm({ ...editForm, name: e.target.value })
									}
									className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
									required
								/>
							</div>

							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Margin
								</label>
								<input
									type='number'
									value={editForm.margin}
									onChange={(e) =>
										setEditForm({ ...editForm, margin: e.target.value })
									}
									className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
								/>
							</div>

							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Interest (%)
								</label>
								<input
									type='number'
									step='0.01'
									value={editForm.interest}
									onChange={(e) =>
										setEditForm({ ...editForm, interest: e.target.value })
									}
									className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
								/>
							</div>

							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Sharing (%)
								</label>
								<input
									type='number'
									step='0.01'
									value={editForm.sharing}
									onChange={(e) =>
										setEditForm({ ...editForm, sharing: e.target.value })
									}
									className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
								/>
							</div>

							{/* Actions */}
							<div className='flex items-center justify-end gap-2 pt-2 border-t border-gray-200'>
								<button
									onClick={handleCancelEdit}
									className='px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
								>
									Cancel
								</button>
								<button
									onClick={handleSaveEdit}
									className='px-3 py-1.5 text-xs font-medium text-white bg-gray-900 hover:bg-gray-800 rounded transition-colors'
								>
									Save Changes
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default BrokerHistoryModal;
