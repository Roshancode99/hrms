import { useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import {
	Plus,
	Edit,
	Trash2,
	Save,
	X,
	Server,
	User,
	Target,
	BarChart,
	Eye,
	History,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';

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

type SettingType = keyof SettingsData;

const TradingSettings = () => {
	const { toast } = useToast();
	const [settingsData, setSettingsData] = useState<SettingsData>({
		brokers: [],
		serverNumbers: [],
		userIds: [],
		strategies: [],
		strategyTypes: [],
		instruments: [],
		tags: [],
	});

	const [newValue, setNewValue] = useState('');
	const [newMargin, setNewMargin] = useState('');
	const [newColor, setNewColor] = useState('#3B82F6');
	const [editingItem, setEditingItem] = useState<{
		type: SettingType;
		index: number;
		value: string;
		margin?: string;
		color?: string;
	} | null>(null);

	// Broker modal state
	const [showBrokerModal, setShowBrokerModal] = useState(false);
	const [editingBrokerId, setEditingBrokerId] = useState<string | null>(null);
	const [brokerForm, setBrokerForm] = useState({
		brokerName: '',
		margin: '',
		interest: '',
		costPerCr: '',
		rackCharge: '',
		lineCharge: '',
		serverCost: '',
		cardCost: '',
		otherCost: '',
		comment: '',
	});

	// Preview modal state
	const [showPreviewModal, setShowPreviewModal] = useState(false);
	const [previewBroker, setPreviewBroker] = useState<{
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
	} | null>(null);

	// Broker History modal state
	const [showBrokerHistoryModal, setShowBrokerHistoryModal] = useState(false);
	const [brokerHistory, setBrokerHistory] = useState<any[]>([]);
	const [loadingHistory, setLoadingHistory] = useState(false);

	const fetchSettings = useCallback(async () => {
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			const response = await api.get('/trading/settings', {
				headers: { Authorization: `Bearer ${token}` },
			});

			setSettingsData(response.data);
			return response.data; // Return the fetched data
		} catch (error) {
			console.error('Failed to fetch settings:', error);
		}
		return null;
	}, []);

	// Push complete settings to microservice
	const pushSettingsToMicroservice = async (settings: SettingsData) => {
		console.log('🔵 pushSettingsToMicroservice called with:', settings);

		if (!settings) {
			console.warn(
				'❌ Settings is null/undefined, not pushing to microservice'
			);
			return;
		}

		try {
			console.log('📤 Pushing latest settings to microservice...');
			const response = await api.post(
				'https://microservice.bullscatch.com/api/data/setting/sync',
				{ data: settings },
				{ timeout: 10000 }
			);
			console.log(
				'Successfully pushed settings to microservice:',
				response.data
			);
		} catch (error) {
			console.error('❌ Failed to push settings to microservice:', error);
			// Don't throw error - this is a background sync
		}
	};

	useEffect(() => {
		fetchSettings();
	}, [fetchSettings]);

	const addSettingValue = async (type: SettingType) => {
		if (!newValue.trim()) return;

		// For brokers and server numbers, margin is required
		if (
			(type === 'brokers' || type === 'serverNumbers') &&
			(!newMargin || parseFloat(newMargin) <= 0)
		) {
			toast({
				title: 'Margin is required and must be greater than 0',
				variant: 'destructive',
			});
			return;
		}

		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);

			const requestData: {
				type: string;
				value: string;
				margin?: number;
				color?: string;
			} = {
				type: settingType,
				value: newValue.trim(),
			};

			if (type === 'brokers' || type === 'serverNumbers') {
				requestData.margin = parseFloat(newMargin);
			}

			if (type === 'tags') {
				requestData.color = newColor;
			}

			await api.post('/trading/settings', requestData, {
				headers: { Authorization: `Bearer ${token}` },
			});

			console.log('Add successful, fetching fresh settings...');
			const freshSettings = await fetchSettings();
			console.log('📦 Fresh settings received:', freshSettings);

			// Push complete settings to microservice
			if (freshSettings) {
				console.log('🚀 Calling pushSettingsToMicroservice');
				await pushSettingsToMicroservice(freshSettings);
			}

			setNewValue('');
			setNewMargin('');
			setNewColor('#3B82F6');

			toast({
				title: 'Setting added successfully',
				variant: 'success',
			});
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to add setting',
				variant: 'destructive',
			});
		}
	};

	const updateSettingValue = async (
		type: SettingType,
		index: number,
		value: string
	) => {
		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);
			const oldValue =
				type === 'brokers' || type === 'serverNumbers'
					? (settingsData[type][index] as { value: string; margin: number })
							.value
					: type === 'tags'
					? (settingsData[type][index] as { value: string; color: string })
							.value
					: (settingsData[type][index] as string);

			// Find the setting ID by type and old value
			const allSettingsResponse = await api.get('/trading/settings/all', {
				headers: { Authorization: `Bearer ${token}` },
			});

			const setting = allSettingsResponse.data.find(
				(s: { type: string; value: string; id: string }) =>
					s.type === settingType && s.value === oldValue
			);

			if (setting && setting.id) {
				const updateData: { value: string; margin?: number; color?: string } = {
					value: value.trim(),
				};

				// For brokers and server numbers, include margin if provided
				if (
					(type === 'brokers' || type === 'serverNumbers') &&
					editingItem?.margin
				) {
					const marginValue = parseFloat(editingItem.margin);
					if (marginValue <= 0) {
						toast({
							title: 'Margin must be greater than 0',
							variant: 'destructive',
						});
						return;
					}
					updateData.margin = marginValue;
				}

				// For tags, include color if provided
				if (type === 'tags' && editingItem?.color) {
					updateData.color = editingItem.color;
				}

				await api.put(`/trading/settings/${setting.id}`, updateData, {
					headers: { Authorization: `Bearer ${token}` },
				});

				console.log('Update successful, fetching fresh settings...');
				const freshSettings = await fetchSettings();
				console.log('📦 Fresh settings received:', freshSettings);

				// Push complete settings to microservice
				if (freshSettings) {
					console.log('🚀 Calling pushSettingsToMicroservice');
					await pushSettingsToMicroservice(freshSettings);
				}

				toast({
					title:
						'Setting updated successfully. All associated trading entries have been updated.',
					variant: 'success',
				});
			}
			setEditingItem(null);
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to update setting',
				variant: 'destructive',
			});
			setEditingItem(null);
		}
	};

	const deleteSettingValue = async (type: SettingType, index: number) => {
		if (
			!confirm(
				'Are you sure you want to delete this setting? Associated trading entries will be preserved with their historical names.'
			)
		)
			return;

		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);
			const valueToDelete =
				type === 'brokers' || type === 'serverNumbers'
					? (settingsData[type][index] as { value: string; margin: number })
							.value
					: type === 'tags'
					? (settingsData[type][index] as { value: string; color: string })
							.value
					: (settingsData[type][index] as string);

			const allSettingsResponse = await api.get('/trading/settings/all', {
				headers: { Authorization: `Bearer ${token}` },
			});

			const setting = allSettingsResponse.data.find(
				(s: { type: string; value: string; id: string }) =>
					s.type === settingType && s.value === valueToDelete
			);

			if (setting && setting.id) {
				const response = await api.delete(`/trading/settings/${setting.id}`, {
					headers: { Authorization: `Bearer ${token}` },
				});

				console.log('Delete successful, fetching fresh settings...');
				const freshSettings = await fetchSettings();
				console.log('📦 Fresh settings received:', freshSettings);

				// Push complete settings to microservice
				if (freshSettings) {
					console.log('🚀 Calling pushSettingsToMicroservice');
					await pushSettingsToMicroservice(freshSettings);
				}

				// Show appropriate message based on response
				if (response.data.preservedEntries > 0) {
					toast({
						title: 'Setting deleted successfully',
						description: `${response.data.preservedEntries} trading entries preserved with historical names`,
						variant: 'success',
					});
				} else {
					toast({
						title: 'Setting deleted successfully',
						variant: 'success',
					});
				}
			}
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to delete setting',
				variant: 'destructive',
			});
		}
	};

	const getSettingTypeForKey = (key: SettingType): string => {
		const mapping = {
			serverNumbers: 'SERVER_NUMBER',
			userIds: 'USER_ID',
			strategies: 'STRATEGY',
			strategyTypes: 'STRATEGY_TYPE',
			instruments: 'INSTRUMENT',
			brokers: 'BROKER',
			tags: 'TAG',
		};
		return mapping[key];
	};

	const handleBrokerFormChange = (
		field: keyof typeof brokerForm,
		value: string
	) => {
		setBrokerForm((prev) => ({ ...prev, [field]: value }));
	};

	const openBrokerModal = (
		broker?: {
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
		},
		index?: number
	) => {
		if (broker && index !== undefined) {
			// Editing existing broker - populate all fields
			setBrokerForm({
				brokerName: broker.value,
				margin: broker.margin.toString(),
				interest: broker.interest?.toString() || '',
				costPerCr: broker.costPerCr?.toString() || '',
				rackCharge: broker.rackCharge?.toString() || '',
				lineCharge: broker.lineCharge?.toString() || '',
				serverCost: broker.serverCost?.toString() || '',
				cardCost: broker.cardCost?.toString() || '',
				otherCost: broker.otherCost?.toString() || '',
				comment: broker.comment || '',
			});
			setEditingBrokerId(broker.id);
		} else {
			// Adding new broker
			setBrokerForm({
				brokerName: '',
				margin: '',
				interest: '',
				costPerCr: '',
				rackCharge: '',
				lineCharge: '',
				serverCost: '',
				cardCost: '',
				otherCost: '',
				comment: '',
			});
			setEditingBrokerId(null);
		}
		setShowBrokerModal(true);
	};

	const handleSaveBroker = async () => {
		// Validation
		if (!brokerForm.brokerName.trim()) {
			toast({
				title: 'Broker name is required',
				variant: 'destructive',
			});
			return;
		}

		if (!brokerForm.margin || parseFloat(brokerForm.margin) <= 0) {
			toast({
				title: 'Margin is required and must be greater than 0',
				variant: 'destructive',
			});
			return;
		}

		try {
			const token = localStorage.getItem('token');

			// Prepare the request data with all fields
			const requestData = {
				type: 'BROKER',
				value: brokerForm.brokerName.trim(),
				margin: parseFloat(brokerForm.margin),
				interest: brokerForm.interest
					? parseFloat(brokerForm.interest)
					: undefined,
				costPerCr: brokerForm.costPerCr
					? parseFloat(brokerForm.costPerCr)
					: undefined,
				rackCharge: brokerForm.rackCharge
					? parseFloat(brokerForm.rackCharge)
					: undefined,
				lineCharge: brokerForm.lineCharge
					? parseFloat(brokerForm.lineCharge)
					: undefined,
				serverCost: brokerForm.serverCost
					? parseFloat(brokerForm.serverCost)
					: undefined,
				cardCost: brokerForm.cardCost
					? parseFloat(brokerForm.cardCost)
					: undefined,
				otherCost: brokerForm.otherCost
					? parseFloat(brokerForm.otherCost)
					: undefined,
				comment: brokerForm.comment ? brokerForm.comment.trim() : undefined,
			};

			if (editingBrokerId) {
				// Update existing broker
				console.log('Updating broker:', editingBrokerId, requestData);
				await api.put(`/trading/settings/${editingBrokerId}`, requestData, {
					headers: { Authorization: `Bearer ${token}` },
				});

				console.log('✅ Update successful, fetching fresh settings...');
				const freshSettings = await fetchSettings();
				console.log('📦 Fresh settings received:', freshSettings);

				// Push complete settings to microservice
				if (freshSettings) {
					console.log('🚀 Calling pushSettingsToMicroservice');
					await pushSettingsToMicroservice(freshSettings);
				}

				toast({
					title: 'Broker updated successfully',
					variant: 'success',
				});
			} else {
				// Add new broker
				console.log('Adding broker:', requestData);
				await api.post('/trading/settings', requestData, {
					headers: { Authorization: `Bearer ${token}` },
				});

				console.log('✅ Add successful, fetching fresh settings...');
				const freshSettings = await fetchSettings();
				console.log('📦 Fresh settings received:', freshSettings);

				// Push complete settings to microservice
				if (freshSettings) {
					console.log('🚀 Calling pushSettingsToMicroservice');
					await pushSettingsToMicroservice(freshSettings);
				}

				toast({
					title: 'Broker added successfully',
					variant: 'success',
				});
			}

			// Reset form and close modal
			setBrokerForm({
				brokerName: '',
				margin: '',
				interest: '',
				costPerCr: '',
				rackCharge: '',
				lineCharge: '',
				serverCost: '',
				cardCost: '',
				otherCost: '',
				comment: '',
			});
			setEditingBrokerId(null);
			setShowBrokerModal(false);
		} catch (error: unknown) {
			toast({
				title:
					(error as { response?: { data?: { message?: string } } })?.response
						?.data?.message || 'Failed to save broker',
				variant: 'destructive',
			});
		}
	};

	const renderSettingItem = (
		item:
			| string
			| { value: string; margin: number }
			| { value: string; color: string },
		index: number,
		type: SettingType
	): ReactNode => {
		const itemValue = typeof item === 'string' ? item : item.value;
		const isEditing = editingItem?.type === type && editingItem.index === index;

		return (
			<div
				key={index}
				className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
			>
				{isEditing ? (
					<div className='flex items-center gap-1.5 flex-1'>
						<input
							type='text'
							value={editingItem.value}
							onChange={(e) =>
								setEditingItem((prev) =>
									prev ? { ...prev, value: e.target.value } : null
								)
							}
							className='flex-1 px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-black'
						/>
						{(type === 'brokers' || type === 'serverNumbers') && (
							<input
								type='number'
								value={editingItem.margin || ''}
								onChange={(e) =>
									setEditingItem((prev) =>
										prev ? { ...prev, margin: e.target.value } : null
									)
								}
								placeholder='Margin'
								className='w-20 px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-black'
							/>
						)}
						{type === 'tags' && (
							<input
								type='color'
								value={
									editingItem.color ||
									(item as { value: string; color: string }).color
								}
								onChange={(e) =>
									setEditingItem((prev) =>
										prev ? { ...prev, color: e.target.value } : null
									)
								}
								className='w-8 h-6 border border-gray-300 rounded cursor-pointer'
							/>
						)}
						<div className='flex gap-1'>
							<button
								onClick={() =>
									updateSettingValue(type, index, editingItem.value)
								}
								className='p-1 bg-green-600 text-white rounded hover:bg-green-700'
								title='Save'
							>
								<Save className='w-3 h-3' />
							</button>
							<button
								onClick={() => setEditingItem(null)}
								className='p-1 bg-gray-600 text-white rounded hover:bg-gray-700'
								title='Cancel'
							>
								<X className='w-3 h-3' />
							</button>
						</div>
					</div>
				) : (
					<>
						<div className='flex items-center gap-2 flex-1'>
							{type === 'tags' && (
								<div
									className='w-3 h-3 rounded-full border border-gray-300'
									style={{
										backgroundColor: (item as { value: string; color: string })
											.color,
									}}
								></div>
							)}
							<span className='font-medium text-gray-900'>
								{itemValue}
								{(type === 'brokers' || type === 'serverNumbers') && (
									<span className='text-gray-600 text-xs ml-2'>
										(₹
										{(
											item as { value: string; margin: number }
										).margin?.toLocaleString()}
										)
									</span>
								)}
							</span>
						</div>
						<div className='flex gap-1'>
							{type === 'brokers' && (
								<button
									onClick={() =>
										handlePreviewBroker(
											item as {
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
											}
										)
									}
									className='p-1 text-gray-600 hover:bg-gray-100 rounded'
									title='Preview'
								>
									<Eye className='w-3 h-3' />
								</button>
							)}
							<button
								onClick={() => {
									if (type === 'brokers') {
										openBrokerModal(
											item as {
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
											},
											index
										);
									} else {
										setEditingItem({
											type,
											index,
											value: itemValue,
											margin:
												type === 'serverNumbers'
													? (
															item as { value: string; margin: number }
													  ).margin?.toString()
													: undefined,
											color:
												type === 'tags'
													? (item as { value: string; color: string }).color
													: undefined,
										});
									}
								}}
								className='p-1 text-blue-600 hover:bg-blue-100 rounded'
								title='Edit'
							>
								<Edit className='w-3 h-3' />
							</button>
							<button
								onClick={() => deleteSettingValue(type, index)}
								className='p-1 text-red-600 hover:bg-red-100 rounded'
								title='Delete'
							>
								<Trash2 className='w-3 h-3' />
							</button>
						</div>
					</>
				)}
			</div>
		);
	};

	const handlePreviewBroker = (broker: {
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
	}) => {
		setPreviewBroker(broker);
		setShowPreviewModal(true);
	};

	const handleOpenBrokerHistory = async () => {
		setShowBrokerHistoryModal(true);
		setLoadingHistory(true);
		try {
			const token = localStorage.getItem('token');
			const response = await api.get('/trading/settings/broker-history', {
				headers: { Authorization: `Bearer ${token}` },
			});
			setBrokerHistory(response.data || []);
		} catch (error) {
			console.error('Failed to fetch broker history:', error);
			setBrokerHistory([]);
		} finally {
			setLoadingHistory(false);
		}
	};

	const renderSection = (
		title: string,
		type: SettingType,
		data: (
			| string
			| { value: string; margin: number }
			| { value: string; color: string }
		)[],
		icon: React.ComponentType<{ className?: string }>,
		hasMargin = false,
		hasColor = false
	): ReactNode => {
		const Icon = icon;

		return (
			<div className='bg-white rounded border border-gray-200 overflow-hidden'>
				{/* Header */}
				<div className='p-3 border-b border-gray-200 bg-gray-50'>
					<div className='flex items-center gap-2'>
						<div className='p-1 bg-black rounded'>
							<Icon className='w-3 h-3 text-white' />
						</div>
						<h3 className='text-sm font-bold text-black'>{title}</h3>
						<span className='ml-auto text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded'>
							{data?.length || 0}
						</span>
					</div>
				</div>

				{/* Add Form */}
				<div className='p-3 border-b border-gray-200 bg-gray-50'>
					{type === 'brokers' ? (
						<button
							onClick={() => openBrokerModal()}
							className='w-full px-3 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors flex items-center justify-center gap-1'
						>
							<Plus className='w-3 h-3' />
							Add Broker
						</button>
					) : (
						<div className='flex gap-1.5'>
							<input
								type='text'
								value={newValue}
								onChange={(e) => setNewValue(e.target.value)}
								placeholder={`Add ${title.toLowerCase()}`}
								className='flex-1 px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black'
							/>
							{hasMargin && (
								<input
									type='number'
									value={newMargin}
									onChange={(e) => setNewMargin(e.target.value)}
									placeholder='Margin'
									className='w-24 px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black'
								/>
							)}
							{hasColor && (
								<input
									type='color'
									value={newColor}
									onChange={(e) => setNewColor(e.target.value)}
									className='w-10 h-7 border border-gray-300 rounded cursor-pointer'
									title='Color'
								/>
							)}
							<button
								onClick={() => addSettingValue(type)}
								className='px-3 py-1.5 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors flex items-center gap-1'
							>
								<Plus className='w-3 h-3' />
								Add
							</button>
						</div>
					)}
				</div>

				{/* List */}
				<div className='p-2 space-y-1.5 max-h-56 overflow-y-auto'>
					{data && data.length > 0 ? (
						data.map((item, index) => renderSettingItem(item, index, type))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No {title.toLowerCase()} configured yet
						</div>
					)}
				</div>
			</div>
		);
	};

	return (
		<div className='p-4 bg-gray-50 min-h-screen'>
			{/* Header */}
			<div className='mb-6 flex items-center justify-between'>
				<div className='flex items-center gap-2'>
					<div className='p-1.5 bg-black rounded-lg'>
						<BarChart className='w-5 h-5 text-white' />
					</div>
					<h1 className='text-2xl font-bold text-black'>Trading Settings</h1>
				</div>
				<button
					onClick={handleOpenBrokerHistory}
					className='flex items-center gap-2 px-4 py-2 bg-white hover:bg-gray-100 text-black border border-gray-300 text-sm font-semibold rounded transition-all'
					title='View broker change history'
				>
					<History className='w-4 h-4' />
					Broker History
				</button>
			</div>

			{/* Settings Grid */}
			<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
				{renderSection(
					'Brokers',
					'brokers',
					settingsData.brokers,
					Server,
					true
				)}

				{renderSection(
					'Server Numbers',
					'serverNumbers',
					settingsData.serverNumbers,
					Server,
					true
				)}

				{renderSection('User IDs', 'userIds', settingsData.userIds, User)}

				{renderSection(
					'Strategies',
					'strategies',
					settingsData.strategies,
					Target
				)}

				{renderSection(
					'Strategy Types',
					'strategyTypes',
					settingsData.strategyTypes,
					Target
				)}

				{renderSection(
					'Instruments',
					'instruments',
					settingsData.instruments,
					BarChart
				)}

				{renderSection('Tags', 'tags', settingsData.tags, Target, false, true)}
			</div>

			{/* Add Broker Modal */}
			{showBrokerModal && (
				<div className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'>
					<div
						className='bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'
						onClick={(e) => e.stopPropagation()}
					>
						{/* Modal Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white'>
							<h2 className='text-lg font-bold text-black'>
								{editingBrokerId ? 'Edit Broker' : 'Add New Broker'}
							</h2>
							<button
								onClick={() => {
									setShowBrokerModal(false);
									setEditingBrokerId(null);
								}}
								className='p-1 hover:bg-gray-200 rounded transition-colors'
							>
								<X className='w-5 h-5 text-gray-600' />
							</button>
						</div>

						{/* Modal Body */}
						<div className='p-4 space-y-4'>
							{/* Basic Information Section */}
							<div className='pb-3 border-b border-gray-200'>
								<h3 className='text-sm font-bold text-black mb-3'>
									Basic Information
								</h3>
								<div className='space-y-4'>
									{/* Broker Name */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Broker Name <span className='text-red-500'>*</span>
										</label>
										<input
											type='text'
											value={brokerForm.brokerName}
											onChange={(e) =>
												handleBrokerFormChange('brokerName', e.target.value)
											}
											placeholder='e.g., ZERODHA'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Margin */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Margin (₹) <span className='text-red-500'>*</span>
										</label>
										<input
											type='number'
											value={brokerForm.margin}
											onChange={(e) =>
												handleBrokerFormChange('margin', e.target.value)
											}
											placeholder='e.g., 10000000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Interest */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Interest (%)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.interest}
											onChange={(e) =>
												handleBrokerFormChange('interest', e.target.value)
											}
											placeholder='e.g., 0.08'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Cost per CR */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Cost / CR (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.costPerCr}
											onChange={(e) =>
												handleBrokerFormChange('costPerCr', e.target.value)
											}
											placeholder='e.g., 0.05'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>
								</div>
							</div>

							{/* Costs Section */}
							<div className='pb-3 border-b border-gray-200'>
								<h3 className='text-sm font-bold text-black mb-3'>
									Additional Costs
								</h3>
								<div className='grid grid-cols-2 gap-3'>
									{/* Rack Charge */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Rack Charge (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.rackCharge}
											onChange={(e) =>
												handleBrokerFormChange('rackCharge', e.target.value)
											}
											placeholder='e.g., 5000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Line Charge */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Line Charge (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.lineCharge}
											onChange={(e) =>
												handleBrokerFormChange('lineCharge', e.target.value)
											}
											placeholder='e.g., 3000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Server Cost */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Server Cost (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.serverCost}
											onChange={(e) =>
												handleBrokerFormChange('serverCost', e.target.value)
											}
											placeholder='e.g., 10000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Card Cost */}
									<div>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Card Cost (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.cardCost}
											onChange={(e) =>
												handleBrokerFormChange('cardCost', e.target.value)
											}
											placeholder='e.g., 2000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>

									{/* Other Cost */}
									<div className='col-span-2'>
										<label className='block text-xs font-semibold text-black mb-1.5'>
											Other Cost (₹)
										</label>
										<input
											type='number'
											step='0.01'
											value={brokerForm.otherCost}
											onChange={(e) =>
												handleBrokerFormChange('otherCost', e.target.value)
											}
											placeholder='e.g., 1000'
											className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
										/>
									</div>
								</div>
							</div>

							{/* Comment */}
							<div>
								<label className='block text-xs font-semibold text-black mb-1.5'>
									Comment
								</label>
								<textarea
									value={brokerForm.comment}
									onChange={(e) =>
										handleBrokerFormChange('comment', e.target.value)
									}
									placeholder='Any additional notes...'
									rows={3}
									className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm resize-none'
								/>
							</div>
						</div>

						{/* Modal Footer */}
						<div className='flex items-center gap-3 p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0'>
							<button
								onClick={() => {
									setShowBrokerModal(false);
									setEditingBrokerId(null);
								}}
								className='px-4 py-2 text-sm font-semibold text-black bg-white border border-gray-300 hover:bg-gray-100 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveBroker}
								className='flex-1 px-4 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingBrokerId ? 'Update Broker' : 'Add Broker'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Preview Broker Modal */}
			{showPreviewModal && previewBroker && (
				<div
					className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
					onClick={() => setShowPreviewModal(false)}
				>
					<div
						className='bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'
						onClick={(e) => e.stopPropagation()}
					>
						{/* Modal Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white'>
							<h2 className='text-lg font-bold text-black'>
								Broker Details - {previewBroker.value}
							</h2>
							<button
								onClick={() => setShowPreviewModal(false)}
								className='p-1 hover:bg-gray-200 rounded transition-colors'
							>
								<X className='w-5 h-5 text-gray-600' />
							</button>
						</div>

						{/* Modal Body */}
						<div className='p-4 space-y-4'>
							{/* Basic Information Section */}
							<div className='pb-3 border-b border-gray-200'>
								<h3 className='text-sm font-bold text-black mb-3'>
									Basic Information
								</h3>
								<div className='space-y-3'>
									{/* Broker Name */}
									<div className='bg-gray-50 p-3 rounded-lg'>
										<label className='block text-xs font-semibold text-gray-600 mb-1'>
											Broker Name
										</label>
										<div className='text-sm font-medium text-black'>
											{previewBroker.value}
										</div>
									</div>

									{/* Margin */}
									<div className='bg-gray-50 p-3 rounded-lg'>
										<label className='block text-xs font-semibold text-gray-600 mb-1'>
											Margin (₹)
										</label>
										<div className='text-sm font-medium text-black'>
											{previewBroker.margin.toLocaleString()}
										</div>
									</div>

									{/* Interest */}
									{previewBroker.interest && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Interest (%)
											</label>
											<div className='text-sm font-medium text-black'>
												{previewBroker.interest}%
											</div>
										</div>
									)}

									{/* Cost per CR */}
									{previewBroker.costPerCr && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Cost / CR (₹)
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.costPerCr}
											</div>
										</div>
									)}
								</div>
							</div>

							{/* Costs Section */}
							<div className='pb-3 border-b border-gray-200'>
								<h3 className='text-sm font-bold text-black mb-3'>
									Additional Costs
								</h3>
								<div className='grid grid-cols-2 gap-3'>
									{/* Rack Charge */}
									{previewBroker.rackCharge && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Rack Charge
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.rackCharge.toLocaleString()}
											</div>
										</div>
									)}

									{/* Line Charge */}
									{previewBroker.lineCharge && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Line Charge
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.lineCharge.toLocaleString()}
											</div>
										</div>
									)}

									{/* Server Cost */}
									{previewBroker.serverCost && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Server Cost
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.serverCost.toLocaleString()}
											</div>
										</div>
									)}

									{/* Card Cost */}
									{previewBroker.cardCost && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Card Cost
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.cardCost.toLocaleString()}
											</div>
										</div>
									)}

									{/* Other Cost */}
									{previewBroker.otherCost && (
										<div className='bg-gray-50 p-3 rounded-lg col-span-2'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Other Cost
											</label>
											<div className='text-sm font-medium text-black'>
												₹{previewBroker.otherCost.toLocaleString()}
											</div>
										</div>
									)}
								</div>

								{!previewBroker.rackCharge &&
									!previewBroker.lineCharge &&
									!previewBroker.serverCost &&
									!previewBroker.cardCost &&
									!previewBroker.otherCost && (
										<div className='text-center text-gray-500 text-sm py-3'>
											No additional costs recorded
										</div>
									)}
							</div>

							{/* Comment Section */}
							{previewBroker.comment && (
								<div>
									<h3 className='text-sm font-bold text-black mb-2'>Comment</h3>
									<div className='bg-gray-50 p-3 rounded-lg'>
										<div className='text-sm text-gray-700 whitespace-pre-wrap'>
											{previewBroker.comment}
										</div>
									</div>
								</div>
							)}
						</div>

						{/* Modal Footer */}
						<div className='flex items-center justify-end gap-3 p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0'>
							<button
								onClick={() => setShowPreviewModal(false)}
								className='px-4 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Broker History Modal */}
			{showBrokerHistoryModal && (
				<div
					className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
					onClick={() => setShowBrokerHistoryModal(false)}
				>
					<div
						className='bg-white rounded-lg shadow-xl w-[60vw] h-[95vh] flex flex-col overflow-hidden'
						onClick={(e) => e.stopPropagation()}
					>
						{/* Modal Header */}
						<div className='flex items-center justify-between p-5 border-b border-gray-200 bg-gray-50'>
							<div className='flex items-center gap-3'>
								<div className='p-2 bg-black rounded-lg'>
									<History className='w-5 h-5 text-white' />
								</div>
								<div>
									<h2 className='text-xl font-bold text-black'>
										Broker Change History
									</h2>
									<p className='text-xs text-gray-600 mt-0.5'>
										All changes made to broker settings
									</p>
								</div>
							</div>
							<button
								onClick={() => setShowBrokerHistoryModal(false)}
								className='p-2 hover:bg-gray-200 rounded transition-colors'
							>
								<X className='w-5 h-5 text-gray-600' />
							</button>
						</div>

						{/* Modal Body */}
						<div className='flex-1 overflow-y-auto p-3'>
							{loadingHistory ? (
								<div className='flex items-center justify-center h-full'>
									<div className='text-gray-500 text-sm'>
										Loading history...
									</div>
								</div>
							) : brokerHistory.length === 0 ? (
								<div className='flex items-center justify-center h-full'>
									<div className='text-center'>
										<History className='w-12 h-12 text-gray-300 mx-auto mb-3' />
										<div className='text-gray-500 text-sm'>
											No broker changes recorded yet
										</div>
									</div>
								</div>
							) : (
								<div className='space-y-2'>
									{brokerHistory.map((change) => {
										const isAdd = change.changeType === 'ADD';
										const isEdit = change.changeType === 'EDIT';
										const isDelete = change.changeType === 'DELETE';

										const oldData = change.oldData || {};
										const newData = change.newData || {};

										const formatValue = (val: any, field: string) => {
											if (val === null || val === undefined) return '—';
											if (typeof val === 'number') {
												if (field === 'interest') return `${val}%`;
												if (field === 'costPerCr') return `₹${val}`;
												return `₹${val.toLocaleString()}`;
											}
											return String(val);
										};

										const formatDate = (date: string) => {
											const d = new Date(date);
											return (
												d.toLocaleDateString('en-US', {
													month: 'short',
													day: 'numeric',
													year: 'numeric',
												}) +
												' ' +
												d.toLocaleTimeString('en-US', {
													hour: '2-digit',
													minute: '2-digit',
												})
											);
										};

										return (
											<div
												key={change.id}
												className='bg-white border-l-4 rounded border-gray-200 hover:border-opacity-100 transition-all p-2.5'
												style={{
													borderLeftColor: isAdd
														? '#10b981'
														: isEdit
														? '#3b82f6'
														: '#ef4444',
												}}
											>
												{/* Compact Header Row */}
												<div className='flex items-center justify-between mb-1.5'>
													<div className='flex items-center gap-2'>
														<span
															className='px-2 py-0.5 text-[12px] font-bold rounded text-white uppercase tracking-wide'
															style={{
																backgroundColor: isAdd
																	? '#10b981'
																	: isEdit
																	? '#3b82f6'
																	: '#ef4444',
															}}
														>
															{change.changeType}
														</span>
														<span className='text-sm font-semibold text-black'>
															{change.brokerName}
														</span>
														<span className='text-[14px] text-gray-500'>
															by {change.changedBy.split('@')[0]}
														</span>
													</div>
													<div className='text-[14px] text-gray-500 font-mono'>
														{formatDate(change.changedAt)}
													</div>
												</div>

												{/* ADD - Compact inline display */}
												{isAdd && newData && (
													<div className='mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[14px]'>
														{newData.margin && (
															<span>
																<span className='text-gray-500'>Margin:</span>{' '}
																<span className='font-semibold text-black'>
																	₹{Number(newData.margin).toLocaleString()}
																</span>
															</span>
														)}
														{newData.interest !== null &&
															newData.interest !== undefined && (
																<span>
																	<span className='text-gray-500'>
																		Interest:
																	</span>{' '}
																	<span className='font-semibold text-black'>
																		{newData.interest}%
																	</span>
																</span>
															)}
														{newData.costPerCr !== null &&
															newData.costPerCr !== undefined && (
																<span>
																	<span className='text-gray-500'>
																		Cost/CR:
																	</span>{' '}
																	<span className='font-semibold text-black'>
																		₹{newData.costPerCr}
																	</span>
																</span>
															)}
														{newData.rackCharge !== null &&
															newData.rackCharge !== undefined && (
																<span>
																	<span className='text-gray-500'>Rack:</span>{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			newData.rackCharge
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{newData.lineCharge !== null &&
															newData.lineCharge !== undefined && (
																<span>
																	<span className='text-gray-500'>Line:</span>{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			newData.lineCharge
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{newData.serverCost !== null &&
															newData.serverCost !== undefined && (
																<span>
																	<span className='text-gray-500'>Server:</span>{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			newData.serverCost
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{newData.cardCost !== null &&
															newData.cardCost !== undefined && (
																<span>
																	<span className='text-gray-500'>Card:</span>{' '}
																	<span className='font-semibold text-black'>
																		₹{Number(newData.cardCost).toLocaleString()}
																	</span>
																</span>
															)}
														{newData.otherCost !== null &&
															newData.otherCost !== undefined && (
																<span>
																	<span className='text-gray-500'>Other:</span>{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(newData.otherCost).toLocaleString()}
																	</span>
																</span>
															)}
														{newData.comment && (
															<span className='w-full'>
																<span className='text-gray-500'>Comment:</span>{' '}
																<span className='font-semibold text-black text-[10px]'>
																	{newData.comment}
																</span>
															</span>
														)}
													</div>
												)}

												{/* EDIT - Compact inline diffs */}
												{isEdit &&
													change.changedFields &&
													change.changedFields.length > 0 && (
														<div className='mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5'>
															{change.changedFields.map((field: string) => {
																const oldVal =
																	oldData[field as keyof typeof oldData];
																const newVal =
																	newData[field as keyof typeof newData];
																const fieldLabel = field
																	.replace(/([A-Z])/g, ' $1')
																	.trim()
																	.replace(/Per Cr/i, '/CR');

																return (
																	<div
																		key={field}
																		className='flex items-center gap-1.5 text-[11px] bg-blue-50 px-2 py-0.5 rounded border border-blue-200'
																	>
																		<span className='text-blue-700 font-semibold capitalize'>
																			{fieldLabel}:
																		</span>
																		<span className='text-red-700 font-mono line-through text-[13px]'>
																			{formatValue(oldVal, field)}
																		</span>
																		<span className='text-gray-400'>→</span>
																		<span className='text-green-700 font-mono font-bold text-[13px]'>
																			{formatValue(newVal, field)}
																		</span>
																	</div>
																);
															})}
														</div>
													)}

												{/* DELETE - Compact inline display */}
												{isDelete && oldData && (
													<div className='mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600'>
														{oldData.margin && (
															<span>
																Margin:{' '}
																<span className='font-semibold text-black'>
																	₹{Number(oldData.margin).toLocaleString()}
																</span>
															</span>
														)}
														{oldData.interest !== null &&
															oldData.interest !== undefined && (
																<span>
																	Interest:{' '}
																	<span className='font-semibold text-black'>
																		{oldData.interest}%
																	</span>
																</span>
															)}
														{oldData.costPerCr !== null &&
															oldData.costPerCr !== undefined && (
																<span>
																	Cost/CR:{' '}
																	<span className='font-semibold text-black'>
																		₹{oldData.costPerCr}
																	</span>
																</span>
															)}
														{oldData.rackCharge !== null &&
															oldData.rackCharge !== undefined && (
																<span>
																	Rack:{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			oldData.rackCharge
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{oldData.lineCharge !== null &&
															oldData.lineCharge !== undefined && (
																<span>
																	Line:{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			oldData.lineCharge
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{oldData.serverCost !== null &&
															oldData.serverCost !== undefined && (
																<span>
																	Server:{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(
																			oldData.serverCost
																		).toLocaleString()}
																	</span>
																</span>
															)}
														{oldData.cardCost !== null &&
															oldData.cardCost !== undefined && (
																<span>
																	Card:{' '}
																	<span className='font-semibold text-black'>
																		₹{Number(oldData.cardCost).toLocaleString()}
																	</span>
																</span>
															)}
														{oldData.otherCost !== null &&
															oldData.otherCost !== undefined && (
																<span>
																	Other:{' '}
																	<span className='font-semibold text-black'>
																		₹
																		{Number(oldData.otherCost).toLocaleString()}
																	</span>
																</span>
															)}
														{oldData.comment && (
															<span className='w-full'>
																Comment:{' '}
																<span className='font-semibold text-black text-[10px]'>
																	{oldData.comment}
																</span>
															</span>
														)}
													</div>
												)}
											</div>
										);
									})}
								</div>
							)}
						</div>

						{/* Modal Footer */}
						<div className='flex items-center justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50'>
							<button
								onClick={() => setShowBrokerHistoryModal(false)}
								className='px-6 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default TradingSettings;
