import { useState, useEffect, useMemo } from 'react';
import { X, Trash2, Edit2 } from 'lucide-react';

interface HistoryEntry {
	[key: string]: unknown;
	date?: string;
	updated_at?: string;
}

interface EntityData {
	[key: string]: unknown;
	current_state?: Record<string, unknown>;
	history?: HistoryEntry[];
	created_at?: string;
	updated_at?: string;
}

interface EntityHistoryModalProps {
	isOpen: boolean;
	onClose: () => void;
	entityId: string | number | null;
	entityName?: string;
	entityType: 'server' | 'client_code' | 'user';
	apiEndpoint: string;
	fields: {
		key: string;
		label: string;
		format?: 'money' | 'percent' | 'text';
	}[];
	entityData?: EntityData;
}

interface TableRow {
	date: string;
	type: 'current' | 'history' | 'created';
	values: Record<string, string>;
	changes: string;
	historyIndex: number; // index in history array for deletion (-1 for current)
}

const EntityHistoryModal = ({
	isOpen,
	onClose,
	entityId,
	entityName,
	entityType,
	apiEndpoint,
	fields,
	entityData: propEntityData,
}: EntityHistoryModalProps) => {
	const [entityData, setEntityData] = useState<EntityData | null>(
		propEntityData || null
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<number | null>(null);
	const [editingIndex, setEditingIndex] = useState<number | null>(null);
	const [editForm, setEditForm] = useState<Record<string, string> | null>(null);

	const entityLabels: Record<string, string> = {
		server: 'Server',
		client_code: 'Client Code',
		user: 'User',
	};

	const handleDeleteHistoryEntry = async (historyIndex: number) => {
		if (!entityData || historyIndex < 0) return;

		const confirmDelete = window.confirm(
			'Are you sure you want to delete this history entry?'
		);
		if (!confirmDelete) return;

		setDeleting(historyIndex);
		try {
			// Remove the entry from history array
			const updatedHistory = [...(entityData.history || [])];
			updatedHistory.splice(historyIndex, 1);

			let response: Response;

			// client_code uses FormData, others use JSON
			if (entityType === 'client_code') {
				const formData = new FormData();
				const clientCodeData = entityData as Record<string, unknown>;

				// Add all fields from current_state
				if (entityData.current_state) {
					Object.entries(entityData.current_state).forEach(([key, value]) => {
						if (value !== undefined && value !== null) {
							formData.append(key, String(value));
						}
					});
				}

				// Add other entity fields
				if (clientCodeData.server_id) {
					formData.append('server_id', String(clientCodeData.server_id));
				}
				if (
					clientCodeData.ipAddress ||
					clientCodeData.client_code ||
					clientCodeData.code
				) {
					formData.append(
						'ipAddress',
						String(
							clientCodeData.ipAddress ||
								clientCodeData.client_code ||
								clientCodeData.code
						)
					);
				}
				if (clientCodeData.name || clientCodeData.client_name) {
					formData.append(
						'client_name',
						String(clientCodeData.name || clientCodeData.client_name)
					);
				}
				if (
					clientCodeData.client_code ||
					clientCodeData.code ||
					clientCodeData.ipAddress
				) {
					formData.append(
						'client_code',
						String(
							clientCodeData.client_code ||
								clientCodeData.code ||
								clientCodeData.ipAddress
						)
					);
				}
				if (clientCodeData.nismCertNumber) {
					formData.append(
						'nismCertNumber',
						String(clientCodeData.nismCertNumber)
					);
				}

				// Add current_state and history as JSON strings
				if (entityData.current_state) {
					formData.append(
						'current_state',
						JSON.stringify(entityData.current_state)
					);
				}
				formData.append('history', JSON.stringify(updatedHistory));

				response = await fetch(`${apiEndpoint}/${entityId}`, {
					method: 'PUT',
					body: formData,
				});
			} else {
				// For users and servers, use JSON
				response = await fetch(`${apiEndpoint}/${entityId}`, {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						...entityData,
						history: updatedHistory,
					}),
				});
			}

			if (!response.ok) throw new Error('Failed to delete');

			// Update local state
			setEntityData({
				...entityData,
				history: updatedHistory,
			});
		} catch (err) {
			alert(err instanceof Error ? err.message : 'Failed to delete entry');
		} finally {
			setDeleting(null);
		}
	};

	const handleEditHistoryEntry = (historyIndex: number) => {
		if (!entityData || historyIndex < 0) return;

		const historyEntry = entityData.history?.[historyIndex];
		if (!historyEntry) return;

		// Initialize edit form with current values from the history entry
		const formValues: Record<string, string> = {};
		fields.forEach((f) => {
			const value = getFieldValue(
				historyEntry as Record<string, unknown>,
				f.key
			);
			formValues[f.key] =
				value !== undefined && value !== null ? String(value) : '';
		});

		setEditForm(formValues);
		setEditingIndex(historyIndex);
	};

	const handleSaveEdit = async () => {
		if (!entityData || editingIndex === null || !editForm) return;

		try {
			// Update the history entry
			const updatedHistory = [...(entityData.history || [])];
			const entryToUpdate = updatedHistory[editingIndex];

			// Build updated entry with form values
			const updatedEntry: Record<string, unknown> = { ...entryToUpdate };
			fields.forEach((f) => {
				const value = editForm[f.key];
				if (value !== undefined && value !== '') {
					// Parse based on format
					if (f.format === 'money' || f.format === 'percent') {
						updatedEntry[f.key] = parseFloat(value) || 0;
					} else {
						updatedEntry[f.key] = value;
					}
				}
			});
			updatedEntry.updated_at = new Date().toISOString();

			updatedHistory[editingIndex] = updatedEntry as HistoryEntry;

			let response: Response;

			// client_code uses FormData, others use JSON
			if (entityType === 'client_code') {
				const formData = new FormData();
				const clientCodeData = entityData as Record<string, unknown>;

				// Add all fields from current_state
				if (entityData.current_state) {
					Object.entries(entityData.current_state).forEach(([key, value]) => {
						if (value !== undefined && value !== null) {
							formData.append(key, String(value));
						}
					});
				}

				// Add other entity fields
				if (clientCodeData.server_id) {
					formData.append('server_id', String(clientCodeData.server_id));
				}
				if (
					clientCodeData.ipAddress ||
					clientCodeData.client_code ||
					clientCodeData.code
				) {
					formData.append(
						'ipAddress',
						String(
							clientCodeData.ipAddress ||
								clientCodeData.client_code ||
								clientCodeData.code
						)
					);
				}
				if (clientCodeData.name || clientCodeData.client_name) {
					formData.append(
						'client_name',
						String(clientCodeData.name || clientCodeData.client_name)
					);
				}
				if (
					clientCodeData.client_code ||
					clientCodeData.code ||
					clientCodeData.ipAddress
				) {
					formData.append(
						'client_code',
						String(
							clientCodeData.client_code ||
								clientCodeData.code ||
								clientCodeData.ipAddress
						)
					);
				}
				if (clientCodeData.nismCertNumber) {
					formData.append(
						'nismCertNumber',
						String(clientCodeData.nismCertNumber)
					);
				}

				// Add current_state and history as JSON strings
				if (entityData.current_state) {
					formData.append(
						'current_state',
						JSON.stringify(entityData.current_state)
					);
				}
				formData.append('history', JSON.stringify(updatedHistory));

				response = await fetch(`${apiEndpoint}/${entityId}`, {
					method: 'PUT',
					body: formData,
				});
			} else {
				// For users and servers, use JSON
				response = await fetch(`${apiEndpoint}/${entityId}`, {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						...entityData,
						history: updatedHistory,
					}),
				});
			}

			if (!response.ok) throw new Error('Failed to update');

			// Update local state
			setEntityData({
				...entityData,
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
		console.log('EntityHistoryModal useEffect:', {
			isOpen,
			entityId,
			entityType,
			hasPropData: !!propEntityData,
		});
		if (isOpen) {
			// If propEntityData is provided, use it directly
			if (propEntityData) {
				console.log('Using provided entity data');
				setEntityData(propEntityData);
				setLoading(false);
				setError(null);
				return;
			}

			// Otherwise, try to fetch from API
			if (entityId) {
				const fetchHistory = async () => {
					setLoading(true);
					setError(null);
					try {
						const url = `${apiEndpoint}/${entityId}`;
						console.log('Fetching history from:', url);
						const response = await fetch(url);
						if (!response.ok) throw new Error(`Failed to fetch`);
						const data = await response.json();
						console.log('History data received:', data);
						setEntityData(data);
					} catch (err) {
						console.error('Error fetching history:', err);
						setError(err instanceof Error ? err.message : 'Failed to fetch');
					} finally {
						setLoading(false);
					}
				};
				fetchHistory();
			}
		} else {
			setEntityData(null);
			setError(null);
		}
	}, [isOpen, entityId, apiEndpoint, entityType, propEntityData]);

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

	const formatValue = (value: unknown, format?: string): string => {
		if (value === undefined || value === null || value === '') return '-';
		if (format === 'money') return '₹' + Number(value).toLocaleString('en-IN');
		if (format === 'percent') return value + '%';
		return String(value);
	};

	const getFieldValue = (
		obj: Record<string, unknown>,
		key: string
	): unknown => {
		// Handle nested keys like "settings.timezone"
		const keys = key.split('.');
		let value: unknown = obj;
		for (const k of keys) {
			if (value && typeof value === 'object') {
				value = (value as Record<string, unknown>)[k];
			} else {
				return undefined;
			}
		}
		return value;
	};

	const normalizeEntry = (entry: Record<string, unknown>) => {
		const result: Record<string, unknown> = {};
		fields.forEach((f) => {
			result[f.key] = getFieldValue(entry, f.key);
		});
		return result;
	};

	const rows = useMemo((): TableRow[] => {
		if (!entityData) return [];

		const result: TableRow[] = [];
		const historyArray = Array.isArray(entityData.history)
			? entityData.history
			: [];
		const currentState = (entityData.current_state || entityData) as Record<
			string,
			unknown
		>;
		const current = normalizeEntry(currentState);

		// Build timeline - map entries with their original indices before sorting
		const historyWithIndices = historyArray.map((h, idx) => ({
			entry: h,
			originalIndex: idx,
		}));

		const sorted = [...historyWithIndices].sort((a, b) => {
			const dateA = new Date(a.entry.date || a.entry.updated_at || 0).getTime();
			const dateB = new Date(b.entry.date || b.entry.updated_at || 0).getTime();
			return dateB - dateA;
		});

		const timeline = [
			{
				state: current,
				date: entityData.updated_at || '',
				type: 'current' as const,
				historyIndex: -1, // current state, not deletable
			},
			...sorted.map((item, i) => ({
				state: normalizeEntry(item.entry as Record<string, unknown>),
				date: item.entry.date || item.entry.updated_at || '',
				type: (i === sorted.length - 1 ? 'created' : 'history') as
					| 'created'
					| 'history',
				historyIndex: item.originalIndex, // original index in history array
			})),
		];

		if (historyArray.length === 0) {
			timeline[0].type = 'created';
		}

		// Generate rows
		for (let i = 0; i < timeline.length; i++) {
			const entry = timeline[i];
			const prev = i > 0 ? timeline[i - 1] : null;

			const changedFields: string[] = [];
			if (prev) {
				fields.forEach((f) => {
					if (entry.state[f.key] !== prev.state[f.key]) {
						changedFields.push(f.label);
					}
				});
			}

			const values: Record<string, string> = {};
			fields.forEach((f) => {
				values[f.key] = formatValue(entry.state[f.key], f.format);
			});

			result.push({
				date: entry.date,
				type: entry.type,
				values,
				changes:
					changedFields.length > 0 ? `→ ${changedFields.join(', ')}` : '',
				historyIndex: entry.historyIndex,
			});
		}

		return result;
	}, [entityData, fields]);

	if (!isOpen) return null;

	const cellClass = 'px-2 py-1.5 border-r border-gray-200 last:border-r-0';

	return (
		<div className='fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col ring-1 ring-black/5 overflow-hidden'>
				{/* Header */}
				<div className='px-3 py-2 border-b bg-gray-50 rounded-t-lg'>
					<div className='flex items-center justify-between'>
						<span className='text-sm font-medium text-gray-800'>
							{entityName || entityLabels[entityType]} — History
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
						<div className='mt-2 flex flex-wrap items-center gap-3 text-xs bg-blue-50 border border-blue-200 rounded px-2 py-1.5'>
							<span className='text-blue-700 font-semibold'>Current:</span>
							{fields.map((f) => (
								<span
									key={f.key}
									className='text-gray-700'
								>
									<span className='text-gray-500'>{f.label}:</span>{' '}
									{rows[0].values[f.key]}
								</span>
							))}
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
									{fields.map((f) => (
										<th
											key={f.key}
											className={`${cellClass} ${
												f.format === 'money' || f.format === 'percent'
													? 'text-right'
													: 'text-left'
											} font-semibold text-gray-700`}
										>
											{f.label}
										</th>
									))}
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
											{fields.map((f) => (
												<td
													key={f.key}
													className={`${cellClass} ${
														f.format === 'money' || f.format === 'percent'
															? 'text-right'
															: ''
													}`}
												>
													{row.values[f.key]}
												</td>
											))}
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
												{typeof row.historyIndex === 'number' &&
												row.historyIndex >= 0 ? (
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
												) : null}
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
							{fields.map((f) => (
								<div key={f.key}>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										{f.label}
										{f.key === 'name' ||
										f.key === 'client_name' ||
										f.key === 'username'
											? ' *'
											: ''}
									</label>
									{f.format === 'money' || f.format === 'percent' ? (
										<input
											type='number'
											step={f.format === 'percent' ? '0.01' : '0.01'}
											value={editForm[f.key] || ''}
											onChange={(e) =>
												setEditForm({ ...editForm, [f.key]: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
										/>
									) : (
										<input
											type='text'
											value={editForm[f.key] || ''}
											onChange={(e) =>
												setEditForm({ ...editForm, [f.key]: e.target.value })
											}
											className='w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900'
											required={
												f.key === 'name' ||
												f.key === 'client_name' ||
												f.key === 'username'
											}
										/>
									)}
								</div>
							))}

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

export default EntityHistoryModal;
