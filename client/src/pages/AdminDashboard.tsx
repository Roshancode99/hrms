import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useDispatch } from 'react-redux';
import { logout } from '../redux/authSlice';
import {
	Users,
	Calendar,
	FileText,
	Plus,
	AlertCircle,
	Clock,
	X,
	Save,
	Edit,
	Trash2,
} from 'lucide-react';

interface Stats {
	totalEmployees: number;
	pendingLeaves?: number;
	activeEmployees?: number;
	recentHires?: number;
	leaveApprovalRate?: number;
	avgLeaveDuration?: number;
}

interface DataEntryForm {
	serverNo: string;
	userId: string;
	strategy: string;
	strategyType: string;
	marginAllocated: string;
	instrument: string;
	date: string;
	high: string;
	low: string;
	grossPnl: string;
	cost: string;
	netPnl: string;
}

interface SettingsData {
	serverNumbers: Array<{ value: string; margin: number }>;
	userIds: string[];
	strategies: string[];
	strategyTypes: string[];
	instruments: string[];
}
interface ActionCardProps {
	icon: React.ReactNode;
	title: string;
	description: string;
	to?: string;
	onClick?: () => void;
}
const AdminDashboard = () => {
	const dispatch = useDispatch();
	const [stats, setStats] = useState<Stats>({
		totalEmployees: 0,
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [userData, setUserData] = useState<any>(null);

	// Trading Journal Modal State
	const [showTradingJournal, setShowTradingJournal] = useState(false);
	const [activeJournalTab, setActiveJournalTab] = useState<
		'entry' | 'settings' | 'entries'
	>('entry');

	// Data Entry Form States
	const [dataEntryForm, setDataEntryForm] = useState<DataEntryForm>({
		serverNo: '',
		userId: '',
		strategy: '',
		strategyType: '',
		marginAllocated: '',
		instrument: '',
		date: '',
		high: '',
		low: '',
		grossPnl: '',
		cost: '',
		netPnl: '',
	});
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Settings States
	const [settingsData, setSettingsData] = useState<SettingsData>({
		serverNumbers: [],
		userIds: [],
		strategies: [],
		strategyTypes: [],
		instruments: [],
	});
	const [newValue, setNewValue] = useState('');
	const [newMargin, setNewMargin] = useState('');
	const [editingItem, setEditingItem] = useState<{
		type: string;
		index: number;
		value: string;
		margin?: string;
	} | null>(null);
	const [selectedServerMargin, setSelectedServerMargin] = useState<
		number | null
	>(null);

	// Trading Entries State
	const [tradingEntries, setTradingEntries] = useState<any[]>([]);
	const [entriesLoading, setEntriesLoading] = useState(false);
	const [entriesPagination, setEntriesPagination] = useState({
		page: 1,
		limit: 10,
		total: 0,
		pages: 0,
	});
	const [editingEntry, setEditingEntry] = useState<any | null>(null);
	const [isEditingEntry, setIsEditingEntry] = useState(false);

	// Check if user is Tarun
	const isTarunUser = userData?.email === 'tarun@bullscatchsecurities.com';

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

	// Fetch trading entries when entries tab is selected
	useEffect(() => {
		if (activeJournalTab === 'entries' && showTradingJournal) {
			fetchTradingEntries();
		}
	}, [activeJournalTab, showTradingJournal]);

	useEffect(() => {
		const storedUserData = localStorage.getItem('userData');
		if (storedUserData) {
			const userData = JSON.parse(storedUserData);
			setUserData(userData);
		} else {
			dispatch(logout());
		}
	}, [dispatch]);

	// Fetch settings data from API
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
		}
	};

	// Fetch trading entries
	const fetchTradingEntries = async (page = 1) => {
		try {
			setEntriesLoading(true);
			const token = localStorage.getItem('token');
			if (!token) return;

			const response = await api.get(
				`/trading/data-entries?page=${page}&limit=10`,
				{
					headers: { Authorization: `Bearer ${token}` },
				}
			);

			setTradingEntries(response.data.entries);
			setEntriesPagination(response.data.pagination);
		} catch (error) {
			console.error('Failed to fetch trading entries:', error);
		} finally {
			setEntriesLoading(false);
		}
	};

	const handleEditEntry = (entry: any) => {
		setEditingEntry({
			...entry,
			date: new Date(entry.date).toISOString().split('T')[0], // Format for date input
			marginAllocated: entry.marginAllocated.toString(),
			grossPnl: entry.grossPnl.toString(),
			cost: entry.cost.toString(),
			netPnl: entry.netPnl.toString(),
		});
		setIsEditingEntry(true);
	};

	// Update trading entry
	const handleUpdateEntry = async () => {
		try {
			const token = localStorage.getItem('token');
			if (!token || !editingEntry) return;

			await api.put(`/trading/data-entries/${editingEntry.id}`, editingEntry, {
				headers: { Authorization: `Bearer ${token}` },
			});

			// Refresh entries list
			await fetchTradingEntries(entriesPagination.page);
			setEditingEntry(null);
			setIsEditingEntry(false);
			alert('Entry updated successfully!');
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to update entry');
		}
	};

	const handleDeleteEntry = async (entryId: string) => {
		if (!confirm('Are you sure you want to delete this entry?')) return;

		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			await api.delete(`/trading/data-entries/${entryId}`, {
				headers: { Authorization: `Bearer ${token}` },
			});

			// Refresh entries list
			await fetchTradingEntries(entriesPagination.page);
			// alert('Entry deleted successfully!');
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to delete entry');
		}
	};

	useEffect(() => {
		const fetchStats = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem('token');
				if (!token) throw new Error('No authentication token found');

				const [employeesRes] = await Promise.all([
					api.get('/employees', {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				const totalEmployees = employeesRes.data.length;

				setStats({
					totalEmployees,
				});

				// Fetch settings data
				await fetchSettings();
			} catch (err: any) {
				setError(
					err.response?.data?.message || 'Failed to fetch dashboard data'
				);
			} finally {
				setLoading(false);
			}
		};

		fetchStats();
	}, []);

	// Form validation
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
		} else if (!/^\d*\.?\d+$/.test(dataEntryForm.high)) {
			errors.high = 'High/Max must be a positive number';
		}
		if (!dataEntryForm.low) {
			errors.low = 'Low/Min is required';
		} else if (!/^\d*\.?\d+$/.test(dataEntryForm.low)) {
			errors.low = 'Low/Min must be a positive number';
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

	// Handle form submission
	const handleFormSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!validateForm()) return;

		setIsSubmitting(true);
		try {
			const token = localStorage.getItem('token');
			await api.post(
				'/trading/data-entries',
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

			// Reset form and switch to entries tab
			setDataEntryForm({
				serverNo: '',
				userId: '',
				strategy: '',
				strategyType: '',
				marginAllocated: '',
				instrument: '',
				date: '',
				high: '',
				low: '',
				grossPnl: '',
				cost: '',
				netPnl: '',
			});
			setFormErrors({});

			// Switch to entries tab to show the new entry
			setActiveJournalTab('entries');
			await fetchTradingEntries();

			alert('Data entry submitted successfully!');
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to submit data entry');
		} finally {
			setIsSubmitting(false);
		}
	};

	// Settings CRUD operations
	const addSettingValue = async (type: keyof SettingsData) => {
		if (!newValue.trim()) return;

		// For server numbers, margin is required
		if (
			type === 'serverNumbers' &&
			(!newMargin || parseFloat(newMargin) <= 0)
		) {
			alert('Server margin is required and must be greater than 0');
			return;
		}

		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);

			const requestData: any = {
				type: settingType,
				value: newValue.trim(),
			};

			if (type === 'serverNumbers') {
				requestData.margin = parseFloat(newMargin);
			}

			await api.post('/trading/settings', requestData, {
				headers: { Authorization: `Bearer ${token}` },
			});

			// Refresh settings data
			await fetchSettings();
			setNewValue('');
			setNewMargin('');
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to add setting');
		}
	};

	const updateSettingValue = async (
		type: keyof SettingsData,
		index: number,
		value: string
	) => {
		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);
			const oldValue =
				type === 'serverNumbers'
					? (settingsData[type][index] as any).value
					: (settingsData[type][index] as string);

			// Find the setting ID by type and old value
			const allSettingsResponse = await api.get('/trading/settings/all', {
				headers: { Authorization: `Bearer ${token}` },
			});

			const setting = allSettingsResponse.data.find(
				(s: any) => s.type === settingType && s.value === oldValue
			);

			if (setting && setting.id) {
				const updateData: any = { value: value.trim() };

				// For server numbers, include margin if provided
				if (type === 'serverNumbers' && editingItem?.margin) {
					const marginValue = parseFloat(editingItem.margin);
					if (marginValue <= 0) {
						alert('Server margin must be greater than 0');
						return;
					}
					updateData.margin = marginValue;
				}

				await api.put(`/trading/settings/${setting.id}`, updateData, {
					headers: { Authorization: `Bearer ${token}` },
				});

				// Refresh settings data
				await fetchSettings();
			}
			setEditingItem(null);
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to update setting');
			setEditingItem(null);
		}
	};

	const deleteSettingValue = async (
		type: keyof SettingsData,
		index: number
	) => {
		try {
			const token = localStorage.getItem('token');
			const settingType = getSettingTypeForKey(type);
			const valueToDelete =
				type === 'serverNumbers'
					? (settingsData[type][index] as any).value
					: (settingsData[type][index] as string);

			// Get all settings with IDs from the new endpoint
			const allSettingsResponse = await api.get('/trading/settings/all', {
				headers: { Authorization: `Bearer ${token}` },
			});

			const setting = allSettingsResponse.data.find(
				(s: any) => s.type === settingType && s.value === valueToDelete
			);

			if (setting && setting.id) {
				await api.delete(`/trading/settings/${setting.id}`, {
					headers: { Authorization: `Bearer ${token}` },
				});

				// Refresh settings data
				await fetchSettings();
				alert('Setting deleted successfully!');
			} else {
				alert('Setting not found!');
			}
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to delete setting');
		}
	};

	// Helper function to map frontend keys to backend enum values
	const getSettingTypeForKey = (key: keyof SettingsData): string => {
		const mapping = {
			serverNumbers: 'SERVER_NUMBER',
			userIds: 'USER_ID',
			strategies: 'STRATEGY',
			strategyTypes: 'STRATEGY_TYPE',
			instruments: 'INSTRUMENT',
		};
		return mapping[key];
	};

	if (loading) {
		return (
			<div className='flex justify-center items-center h-64'>
				<div className='animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500'></div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='bg-red-50 border-l-4 border-red-500 p-4 mb-4 rounded'>
				<div className='flex'>
					<div className='flex-shrink-0'>
						<X className='h-5 w-5 text-red-500' />
					</div>
					<div className='ml-3'>
						<p className='text-sm text-red-700'>{error}</p>
					</div>
				</div>
			</div>
		);
	}

	const StatCard = ({
		icon,
		title,
		value,
		change,
		isPositive,
	}: {
		icon: React.ReactNode;
		title: string;
		value: number | string;
		change?: string;
		isPositive?: boolean;
	}) => (
		<div className='p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200'>
			<div className='flex items-center gap-3 mb-3'>
				<div className='p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'>
					{icon}
				</div>
				<h3 className='text-lg font-semibold text-gray-800 dark:text-gray-200'>
					{title}
				</h3>
			</div>
			<div className='flex justify-between items-end'>
				<p className='text-3xl font-bold text-gray-900 dark:text-gray-100'>
					{value}
				</p>
				{change && (
					<span
						className={`text-sm ${
							isPositive
								? 'text-green-600 dark:text-green-400'
								: 'text-red-600 dark:text-red-400'
						}`}
					>
						{change}
					</span>
				)}
			</div>
		</div>
	);

	const ActionCard: React.FC<ActionCardProps> = ({
		icon,
		title,
		description,
		to,
		onClick,
	}) => {
		const baseClasses =
			'group p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition-all duration-200 flex flex-col cursor-pointer';

		const content = (
			<>
				<div className='w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/30 transition-colors text-blue-600 dark:text-blue-400'>
					{icon}
				</div>
				<h3 className='font-medium text-gray-800 dark:text-gray-100 mb-2'>
					{title}
				</h3>
				<p className='text-sm text-gray-500 dark:text-gray-400'>
					{description}
				</p>
			</>
		);

		if (to) {
			return (
				<Link
					to={to}
					className={baseClasses}
				>
					{content}
				</Link>
			);
		}

		return (
			<div
				onClick={onClick}
				className={baseClasses}
			>
				{content}
			</div>
		);
	};

	const renderServerSettingsSection = (
		title: string,
		type: keyof SettingsData,
		data: Array<{ value: string; margin: number }>
	) => (
		<div>
			<h4 className='font-medium text-gray-900 dark:text-gray-100 mb-3'>
				{title}
			</h4>
			<div className='space-y-2 mb-3'>
				<input
					type='text'
					value={newValue}
					onChange={(e) => setNewValue(e.target.value)}
					placeholder='Add new server number'
					className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
				/>
				<input
					type='number'
					value={newMargin}
					onChange={(e) => setNewMargin(e.target.value)}
					placeholder='Server margin (e.g., 100000)'
					className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
				/>
				<button
					onClick={() => addSettingValue(type)}
					className='w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors'
				>
					Add Server
				</button>
			</div>
			<div className='space-y-2 max-h-40 overflow-y-auto'>
				{data.map((item, index) => (
					<div
						key={index}
						className='flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700 rounded'
					>
						{editingItem?.type === type && editingItem.index === index ? (
							<>
								<input
									type='text'
									value={editingItem.value}
									onChange={(e) =>
										setEditingItem((prev) =>
											prev ? { ...prev, value: e.target.value } : null
										)
									}
									className='flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-600 dark:text-gray-100'
								/>
								<input
									type='number'
									value={editingItem.margin || ''}
									onChange={(e) =>
										setEditingItem((prev) =>
											prev ? { ...prev, margin: e.target.value } : null
										)
									}
									placeholder='Margin'
									className='w-24 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-600 dark:text-gray-100'
								/>
								<button
									onClick={() =>
										updateSettingValue(type, index, editingItem.value)
									}
									className='p-1 bg-green-600 text-white rounded hover:bg-green-700'
								>
									<Save className='w-3 h-3' />
								</button>
								<button
									onClick={() => setEditingItem(null)}
									className='p-1 bg-gray-600 text-white rounded hover:bg-gray-700'
								>
									<X className='w-3 h-3' />
								</button>
							</>
						) : (
							<>
								<span className='flex-1 text-sm text-gray-700 dark:text-gray-300'>
									{item.value} (₹{item.margin?.toLocaleString()})
								</span>
								<button
									onClick={() =>
										setEditingItem({
											type,
											index,
											value: item.value,
											margin: item.margin?.toString(),
										})
									}
									className='p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded'
								>
									<Edit className='w-3 h-3' />
								</button>
								<button
									onClick={() => deleteSettingValue(type, index)}
									className='p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded'
								>
									<Trash2 className='w-3 h-3' />
								</button>
							</>
						)}
					</div>
				))}
			</div>
		</div>
	);

	const renderSettingsSection = (
		title: string,
		type: keyof SettingsData,
		data: string[]
	) => (
		<div>
			<h4 className='font-medium text-gray-900 dark:text-gray-100 mb-3'>
				{title}
			</h4>
			<div className='flex gap-2 mb-3'>
				<input
					type='text'
					value={newValue}
					onChange={(e) => setNewValue(e.target.value)}
					placeholder={`Add new ${title.toLowerCase()}`}
					className='flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
				/>
				<button
					onClick={() => addSettingValue(type)}
					className='px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors'
				>
					Add
				</button>
			</div>
			<div className='space-y-2 max-h-40 overflow-y-auto'>
				{data.map((item, index) => (
					<div
						key={index}
						className='flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700 rounded'
					>
						{editingItem?.type === type && editingItem.index === index ? (
							<>
								<input
									type='text'
									value={editingItem.value}
									onChange={(e) =>
										setEditingItem((prev) =>
											prev ? { ...prev, value: e.target.value } : null
										)
									}
									className='flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-600 dark:text-gray-100'
								/>
								<button
									onClick={() =>
										updateSettingValue(type, index, editingItem.value)
									}
									className='p-1 bg-green-600 text-white rounded hover:bg-green-700'
								>
									<Save className='w-3 h-3' />
								</button>
								<button
									onClick={() => setEditingItem(null)}
									className='p-1 bg-gray-600 text-white rounded hover:bg-gray-700'
								>
									<X className='w-3 h-3' />
								</button>
							</>
						) : (
							<>
								<span className='flex-1 text-sm text-gray-700 dark:text-gray-300'>
									{item}
								</span>
								<button
									onClick={() => setEditingItem({ type, index, value: item })}
									className='p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded'
								>
									<Edit className='w-3 h-3' />
								</button>
								<button
									onClick={() => deleteSettingValue(type, index)}
									className='p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded'
								>
									<Trash2 className='w-3 h-3' />
								</button>
							</>
						)}
					</div>
				))}
			</div>
		</div>
	);

	return (
		<div className='max-w-6xl mx-auto p-4 sm:p-6'>
			<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4'>
				<div>
					<h2 className='text-2xl md:text-3xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-3'>
						<div className='p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'>
							<Users className='w-6 h-6' />
						</div>
						Admin Dashboard
					</h2>
					<p className='text-gray-500 dark:text-gray-400 mt-2'>
						Welcome Back, <span className='font-medium'>{userData?.name}</span>
					</p>
				</div>

				{/* Special actions moved to Quick Actions section */}
			</div>

			{/* Stats Grid */}
			<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8'>
				<StatCard
					icon={<Users className='w-5 h-5' />}
					title='Total Employees'
					value={stats.totalEmployees}
				/>
			</div>

			{/* Quick Actions */}
			<h3 className='text-xl font-semibold text-gray-800 dark:text-gray-200 mb-5 flex items-center gap-2'>
				<AlertCircle className='w-5 h-5 text-blue-600 dark:text-blue-400' />
				Quick Actions
			</h3>
			<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8'>
				<ActionCard
					icon={<Users className='w-5 h-5' />}
					title='Manage Employees'
					description='View and manage all employees'
					to='/employees'
				/>
				<ActionCard
					icon={<Calendar className='w-5 h-5' />}
					title='Leave Requests'
					description='Review pending leave applications'
					to='/leaves/admin'
				/>
				<ActionCard
					icon={<Plus className='w-5 h-5' />}
					title='Add Employee'
					description='Onboard a new team member'
					to='/employees/new'
				/>
				<ActionCard
					icon={<FileText className='w-5 h-5' />}
					title='Employee Reports'
					description='View performance and attendance'
					to='/reports/admin'
				/>
				<ActionCard
					icon={<Clock className='w-5 h-5' />}
					title='Attendance Report'
					description='View daily attendance status'
					to='/attendance/report'
				/>
				{isTarunUser && (
					<ActionCard
						icon={<FileText className='w-5 h-5' />}
						title='Trading Journal'
						description='Enter trades and manage settings'
						to='/trading'
					/>
				)}
			</div>

			{/* Trading Journal Modal (Data Entry + Settings tabs) */}
			{showTradingJournal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2'>
					<div className='bg-white dark:bg-gray-800 rounded-xl shadow-xl w-[99%] h-[99%] overflow-y-auto'>
						<div className='p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center'>
							<h3 className='text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2'>
								Trading Journal
							</h3>
							<button
								onClick={() => {
									setShowTradingJournal(false);
									setFormErrors({});
								}}
								className='text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='px-6 pt-4'>
							<div className='flex gap-2 border-b border-gray-200 dark:border-gray-700 mb-4'>
								<button
									className={`px-4 py-2 rounded-t-lg ${
										activeJournalTab === 'entry'
											? 'bg-blue-600 text-white'
											: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
									}`}
									onClick={() => setActiveJournalTab('entry')}
								>
									Data Entry
								</button>
								<button
									className={`px-4 py-2 rounded-t-lg ${
										activeJournalTab === 'settings'
											? 'bg-blue-600 text-white'
											: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
									}`}
									onClick={() => setActiveJournalTab('settings')}
								>
									Settings
								</button>
								<button
									className={`px-4 py-2 rounded-t-lg ${
										activeJournalTab === 'entries'
											? 'bg-blue-600 text-white'
											: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
									}`}
									onClick={() => setActiveJournalTab('entries')}
								>
									View Entries
								</button>
							</div>
						</div>

						{activeJournalTab === 'entry' ? (
							<form
								onSubmit={handleFormSubmit}
								className='p-6 space-y-4'
							>
								<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
									{/* Server No Dropdown */}
									<div>
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
												formErrors.serverNo
													? 'border-red-500'
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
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
											<p className='text-sm text-green-600 dark:text-green-400 mt-1'>
												Allocated Margin: ₹
												{selectedServerMargin.toLocaleString()}
											</p>
										)}
									</div>

									{/* User ID Dropdown */}
									<div>
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
												formErrors.userId
													? 'border-red-500'
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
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
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
												formErrors.strategy
													? 'border-red-500'
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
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
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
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
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
										/>
										{formErrors.marginAllocated && (
											<p className='text-red-500 text-xs mt-1'>
												{formErrors.marginAllocated}
											</p>
										)}
									</div>

									{/* Instrument/Script Dropdown */}
									<div>
										<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
													: 'border-gray-300 dark:border-gray-600'
											} dark:bg-gray-700 dark:text-gray-100`}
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
								</div>

								{/* Date Picker */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
											formErrors.date
												? 'border-red-500'
												: 'border-gray-300 dark:border-gray-600'
										} dark:bg-gray-700 dark:text-gray-100`}
									/>
									{formErrors.date && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.date}
										</p>
									)}
								</div>

								{/* High/Max Field */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
										placeholder='Enter high/max value (e.g., 18500.50)'
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.high
												? 'border-red-500'
												: 'border-gray-300 dark:border-gray-600'
										} dark:bg-gray-700 dark:text-gray-100`}
									/>
									{formErrors.high && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.high}
										</p>
									)}
								</div>

								{/* Low/Min Field */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
										placeholder='Enter low/min value (e.g., 18400.25)'
										className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
											formErrors.low
												? 'border-red-500'
												: 'border-gray-300 dark:border-gray-600'
										} dark:bg-gray-700 dark:text-gray-100`}
									/>
									{formErrors.low && (
										<p className='text-red-500 text-xs mt-1'>
											{formErrors.low}
										</p>
									)}
								</div>

								{/* PNL Section */}
								<div className='border-t pt-4'>
									<h4 className='text-lg font-medium text-gray-900 dark:text-gray-100 mb-4'>
										PNL Breakdown
									</h4>

									<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
										{/* Gross PNL */}
										<div>
											<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
												placeholder='Enter gross PNL (e.g., 2500.50)'
												className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
													formErrors.grossPnl
														? 'border-red-500'
														: 'border-gray-300 dark:border-gray-600'
												} dark:bg-gray-700 dark:text-gray-100`}
											/>
											{formErrors.grossPnl && (
												<p className='text-red-500 text-xs mt-1'>
													{formErrors.grossPnl}
												</p>
											)}
										</div>

										{/* Cost */}
										<div>
											<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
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
												placeholder='Enter cost (e.g., 125.75)'
												className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
													formErrors.cost
														? 'border-red-500'
														: 'border-gray-300 dark:border-gray-600'
												} dark:bg-gray-700 dark:text-gray-100`}
											/>
											{formErrors.cost && (
												<p className='text-red-500 text-xs mt-1'>
													{formErrors.cost}
												</p>
											)}
										</div>

										{/* Net PNL (Auto-calculated) */}
										<div>
											<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
												Net PNL (Auto-calculated)
											</label>
											<input
												type='text'
												value={dataEntryForm.netPnl}
												readOnly
												placeholder='Gross - Cost'
												className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-600 dark:text-gray-300 cursor-not-allowed'
											/>
										</div>
									</div>
								</div>

								<div className='flex gap-3 pt-4'>
									<button
										type='button'
										onClick={() => {
											setShowTradingJournal(false);
											setFormErrors({});
										}}
										className='flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
									>
										Cancel
									</button>
									<button
										type='submit'
										disabled={isSubmitting}
										className='flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors flex items-center justify-center gap-2'
									>
										{isSubmitting ? (
											<div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin' />
										) : (
											<Save className='w-4 h-4' />
										)}
										{isSubmitting ? 'Submitting...' : 'Submit Entry'}
									</button>
								</div>
							</form>
						) : activeJournalTab === 'settings' ? (
							<div className='p-6'>
								<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
									{renderServerSettingsSection(
										'Server Numbers',
										'serverNumbers',
										settingsData.serverNumbers
									)}
									{renderSettingsSection(
										'User IDs',
										'userIds',
										settingsData.userIds
									)}
									{renderSettingsSection(
										'Strategies',
										'strategies',
										settingsData.strategies
									)}
									{renderSettingsSection(
										'Strategy Types',
										'strategyTypes',
										settingsData.strategyTypes
									)}
									{renderSettingsSection(
										'Instruments',
										'instruments',
										settingsData.instruments
									)}
								</div>
								<div className='pt-6'>
									<button
										onClick={() => setShowTradingJournal(false)}
										className='w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
									>
										Close
									</button>
								</div>
							</div>
						) : (
							<div className='p-6'>
								<div className='flex justify-between items-center mb-6'>
									<h4 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
										Trading Entries
									</h4>
									<button
										onClick={() => fetchTradingEntries(entriesPagination.page)}
										className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
									>
										Refresh
									</button>
								</div>

								{entriesLoading ? (
									<div className='flex justify-center py-8'>
										<div className='animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent'></div>
									</div>
								) : tradingEntries.length === 0 ? (
									<div className='text-center py-8 text-gray-500 dark:text-gray-400'>
										No trading entries found. Add your first entry in the Data
										Entry tab!
									</div>
								) : (
									<>
										<div className='overflow-x-auto'>
											<table className='w-full text-sm text-left text-gray-500 dark:text-gray-400'>
												<thead className='text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400'>
													<tr>
														<th className='px-6 py-3'>Date</th>
														<th className='px-6 py-3'>Server No</th>
														<th className='px-6 py-3'>Strategy</th>
														<th className='px-6 py-3'>Instrument</th>
														<th className='px-6 py-3'>High</th>
														<th className='px-6 py-3'>Low</th>
														<th className='px-6 py-3'>Margin</th>
														<th className='px-6 py-3'>Gross PNL</th>
														<th className='px-6 py-3'>Cost</th>
														<th className='px-6 py-3'>Net PNL</th>
														<th className='px-6 py-3'>Actions</th>
													</tr>
												</thead>
												<tbody>
													{tradingEntries.map((entry, index) => (
														<tr
															key={entry.id || index}
															className='bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600'
														>
															<td className='px-6 py-4'>
																{new Date(entry.date).toLocaleDateString()}
															</td>
															<td className='px-6 py-4 font-medium'>
																{entry.serverNo}
															</td>
															<td className='px-6 py-4'>
																{entry.strategy} ({entry.strategyType})
															</td>
															<td className='px-6 py-4'>{entry.instrument}</td>
															<td className='px-6 py-4'>
																{entry.high?.toLocaleString() || 'N/A'}
															</td>
															<td className='px-6 py-4'>
																{entry.low?.toLocaleString() || 'N/A'}
															</td>
															<td className='px-6 py-4'>
																₹{entry.marginAllocated?.toLocaleString()}
															</td>
															<td className='px-6 py-4'>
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
															<td className='px-6 py-4'>
																₹{entry.cost?.toLocaleString()}
															</td>
															<td className='px-6 py-4 font-semibold'>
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
															<td className='px-6 py-4'>
																<div className='flex gap-2'>
																	<button
																		onClick={() => handleEditEntry(entry)}
																		className='p-2 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-colors'
																		title='Edit Entry'
																	>
																		<Edit className='w-4 h-4' />
																	</button>
																	<button
																		onClick={() => handleDeleteEntry(entry.id)}
																		className='p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors'
																		title='Delete Entry'
																	>
																		<Trash2 className='w-4 h-4' />
																	</button>
																</div>
															</td>
														</tr>
													))}
												</tbody>
											</table>
										</div>

										{/* Pagination */}
										{entriesPagination.pages > 1 && (
											<div className='flex justify-center items-center mt-6 gap-2'>
												<button
													onClick={() =>
														fetchTradingEntries(entriesPagination.page - 1)
													}
													disabled={entriesPagination.page === 1}
													className='px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
												>
													Previous
												</button>
												<span className='px-4 py-2 text-gray-700 dark:text-gray-300'>
													Page {entriesPagination.page} of{' '}
													{entriesPagination.pages}
												</span>
												<button
													onClick={() =>
														fetchTradingEntries(entriesPagination.page + 1)
													}
													disabled={
														entriesPagination.page === entriesPagination.pages
													}
													className='px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
												>
													Next
												</button>
											</div>
										)}
									</>
								)}

								<div className='pt-6'>
									<button
										onClick={() => setShowTradingJournal(false)}
										className='w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
									>
										Close
									</button>
								</div>
							</div>
						)}
					</div>
				</div>
			)}

			{/* Edit Entry Modal */}
			{isEditingEntry && editingEntry && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
						<div className='p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center'>
							<h3 className='text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2'>
								Edit Trading Entry
							</h3>
							<button
								onClick={() => {
									setIsEditingEntry(false);
									setEditingEntry(null);
								}}
								className='text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='p-6'>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								{/* Server No */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Server No *
									</label>
									<select
										value={editingEntry.serverNo}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												serverNo: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
									>
										<option value=''>Select Server</option>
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
								</div>

								{/* User ID */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										User ID *
									</label>
									<select
										value={editingEntry.userId}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												userId: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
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
								</div>

								{/* Strategy */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Strategy *
									</label>
									<select
										value={editingEntry.strategy}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												strategy: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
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
								</div>

								{/* Strategy Type */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Strategy Type *
									</label>
									<select
										value={editingEntry.strategyType}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												strategyType: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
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
								</div>

								{/* Margin Allocated */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Margin Allocated *
									</label>
									<input
										type='number'
										step='0.01'
										value={editingEntry.marginAllocated}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												marginAllocated: e.target.value,
											}))
										}
										placeholder='Enter margin allocated'
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
									/>
								</div>

								{/* Instrument */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Instrument/Script *
									</label>
									<select
										value={editingEntry.instrument}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												instrument: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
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
								</div>

								{/* Date */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Date *
									</label>
									<input
										type='date'
										value={editingEntry.date}
										onChange={(e) =>
											setEditingEntry((prev: any) => ({
												...prev,
												date: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
									/>
								</div>

								{/* Gross PNL */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Gross PNL *
									</label>
									<input
										type='number'
										step='0.01'
										value={editingEntry.grossPnl}
										onChange={(e) => {
											const grossPnl = e.target.value;
											const cost = editingEntry.cost || '0';
											const netPnl = (
												parseFloat(grossPnl) - parseFloat(cost)
											).toFixed(2);
											setEditingEntry((prev: any) => ({
												...prev,
												grossPnl,
												netPnl: isNaN(parseFloat(netPnl)) ? '0' : netPnl,
											}));
										}}
										placeholder='Enter gross PNL'
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
									/>
								</div>

								{/* Cost */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Cost *
									</label>
									<input
										type='number'
										step='0.01'
										value={editingEntry.cost}
										onChange={(e) => {
											const cost = e.target.value;
											const grossPnl = editingEntry.grossPnl || '0';
											const netPnl = (
												parseFloat(grossPnl) - parseFloat(cost)
											).toFixed(2);
											setEditingEntry((prev: any) => ({
												...prev,
												cost,
												netPnl: isNaN(parseFloat(netPnl)) ? '0' : netPnl,
											}));
										}}
										placeholder='Enter cost'
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
									/>
								</div>

								{/* Net PNL (Auto-calculated) */}
								<div>
									<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Net PNL (Auto-calculated)
									</label>
									<input
										type='text'
										value={editingEntry.netPnl}
										readOnly
										placeholder='Gross - Cost'
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-600 dark:text-gray-300 cursor-not-allowed'
									/>
								</div>
							</div>

							<div className='flex gap-3 pt-6'>
								<button
									type='button'
									onClick={() => {
										setIsEditingEntry(false);
										setEditingEntry(null);
									}}
									className='flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
								>
									Cancel
								</button>
								<button
									type='button'
									onClick={handleUpdateEntry}
									className='flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2'
								>
									<Save className='w-4 h-4' />
									Update Entry
								</button>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Old Settings Modal removed - now part of Trading Journal */}
		</div>
	);
};

export default AdminDashboard;
