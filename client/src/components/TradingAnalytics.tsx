import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
	Filter,
	RotateCcw,
	Plus,
	X,
	ChevronDown,
	Trash2,
	Edit2,
	History,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
} from 'recharts';

const TradingAnalytics = () => {
	const [filters, setFilters] = useState({
		broker: '',
		user: '',
		strategy: '',
		instrument: '',
		timeframe: '',
		dateRange: '',
	});

	const [showAddBrokerModal, setShowAddBrokerModal] = useState(false);
	const [showSettingsModal, setShowSettingsModal] = useState(false);
	// Note: showSettingsModal and showAddBrokerModal are kept for modals that may still be referenced
	const [showBrokerHistoryModal, setShowBrokerHistoryModal] = useState(false);
	// const [brokerHistory, setBrokerHistory] = useState<any[]>([]); // Unused for now - using dummy data
	const [loadingHistory, setLoadingHistory] = useState(false);
	const [settingsData, setSettingsData] = useState<{
		serverNumbers: { id: number; value: string; margin: number }[];
		userIds: { id: number; value: string }[];
		strategies: { id: number; value: string }[];
		strategyTypes: { id: number; value: string }[];
		instruments: { id: number; value: string }[];
		exchanges: { id: number; value: string }[];
		brokers: { id: number; value: string }[];
	} | null>(null);
	const [loadingSettings, setLoadingSettings] = useState(false);
	const [loadingBrokerData, _setLoadingBrokerData] = useState(false);
	const [expandedSections, setExpandedSections] = useState<{
		[key: string]: boolean;
	}>({
		brokers: true,
		exchanges: true,
		serverNumbers: true,
		userIds: true,
		strategies: true,
		strategyTypes: true,
		instruments: true,
	});

	// Equity curve data
	const [brokerWiseData, setBrokerWiseData] = useState<any[]>([]);
	const [loadingEquityData, setLoadingEquityData] = useState(false);
	const [equityDateRange, setEquityDateRange] = useState({
		startDate: '',
		endDate: '',
	});
	const [editingItem, setEditingItem] = useState<{
		section: string;
		index: number;
		value: string;
	} | null>(null);
	const [newItemValue, setNewItemValue] = useState<{ [key: string]: string }>({
		brokers: '',
		exchanges: '',
		serverNumbers: '',
		userIds: '',
		strategies: '',
		strategyTypes: '',
		instruments: '',
	});
	const [brokerForm, setBrokerForm] = useState({
		brokerName: '',
		margin: '',
		interest: '',
		costCr: '',
		servers: [] as string[],
		users: [] as string[],
		strategies: [] as string[],
		strategyTypes: [] as string[],
		instruments: [] as string[],
		exchanges: [] as string[],
		brokers: [] as string[],
	});

	// Use data from settingsData if available, otherwise fallback
	const servers = settingsData?.serverNumbers.map((s) => s.value) || [
		'Server 1',
		'Server 2',
		'Server 3',
		'Server 4',
		'Server 5',
	];
	const availableUsers = settingsData?.userIds.map((u) => u.value) || [
		'User 1',
		'User 2',
		'User 3',
		'User 4',
		'User 5',
	];
	const strategies = settingsData?.strategies.map((s) => s.value) || [
		'Strategy 1',
		'Strategy 2',
		'Strategy 3',
	];
	const strategyTypes = settingsData?.strategyTypes.map((t) => t.value) || [
		'Type 1',
		'Type 2',
		'Type 3',
	];
	const exchanges = settingsData?.exchanges.map((e) => e.value) || [
		'BSE',
		'NSE',
	];
	const instruments = settingsData?.instruments.map((i) => i.value) || [
		'Banknifty',
		'Nifty',
		'Sensex',
	];
	const availableBrokers = settingsData?.brokers.map((b) => b.value) || [
		'Broker A',
		'Broker B',
	];

	const handleFilterChange = (key: string, value: string) => {
		setFilters((prev) => ({
			...prev,
			[key]: value,
		}));
	};

	const handleResetFilters = () => {
		setFilters({
			broker: '',
			user: '',
			strategy: '',
			instrument: '',
			timeframe: '',
			dateRange: '',
		});
	};

	const handleApplyFilters = () => {
		console.log('Applying filters:', filters);
		// TODO: Implement filter logic
	};

	const handleBrokerFormChange = (
		key: keyof typeof brokerForm,
		value: string
	) => {
		setBrokerForm((prev) => ({
			...prev,
			[key]: value,
		}));
	};

	const handleServerToggle = (server: string) => {
		setBrokerForm((prev) => ({
			...prev,
			servers: prev.servers.includes(server)
				? prev.servers.filter((s) => s !== server)
				: [...prev.servers, server],
		}));
	};

	const handleUserToggle = (user: string) => {
		setBrokerForm((prev) => ({
			...prev,
			users: prev.users.includes(user)
				? prev.users.filter((u) => u !== user)
				: [...prev.users, user],
		}));
	};

	const handleStrategyToggle = (strategy: string) => {
		setBrokerForm((prev) => ({
			...prev,
			strategies: prev.strategies.includes(strategy)
				? prev.strategies.filter((s) => s !== strategy)
				: [...prev.strategies, strategy],
		}));
	};

	const handleStrategyTypeToggle = (type: string) => {
		setBrokerForm((prev) => ({
			...prev,
			strategyTypes: prev.strategyTypes.includes(type)
				? prev.strategyTypes.filter((t) => t !== type)
				: [...prev.strategyTypes, type],
		}));
	};

	const handleExchangeToggle = (exchange: string) => {
		setBrokerForm((prev) => ({
			...prev,
			exchanges: prev.exchanges.includes(exchange)
				? prev.exchanges.filter((e) => e !== exchange)
				: [...prev.exchanges, exchange],
		}));
	};

	const handleInstrumentToggle = (instrument: string) => {
		setBrokerForm((prev) => ({
			...prev,
			instruments: prev.instruments.includes(instrument)
				? prev.instruments.filter((i) => i !== instrument)
				: [...prev.instruments, instrument],
		}));
	};

	const handleBrokerToggle = (broker: string) => {
		setBrokerForm((prev) => ({
			...prev,
			brokers: prev.brokers.includes(broker)
				? prev.brokers.filter((b) => b !== broker)
				: [...prev.brokers, broker],
		}));
	};

	const handleAddBroker = () => {
		console.log('Adding broker:', brokerForm);
		// TODO: Implement add broker logic
		setBrokerForm({
			brokerName: '',
			margin: '',
			interest: '',
			costCr: '',
			servers: [],
			users: [],
			strategies: [],
			strategyTypes: [],
			instruments: [],
			exchanges: [],
			brokers: [],
		});
		setShowAddBrokerModal(false);
	};

	const fetchSettingsData = async () => {
		setLoadingSettings(true);
		try {
			const response = await axios.get(
				'https://microservice.bullscatch.com/api/data/setting/all'
			);
			console.log('response.data', response.data);
			if (response.data && response.data.data) {
				console.log(response.data);
				setSettingsData(response.data.data);
				return response.data.data; // Return the fresh data
			}
		} catch (error) {
			console.error('Failed to fetch settings data:', error);
		} finally {
			setLoadingSettings(false);
		}
		return null;
	};

	// Commented out - may be used in future
	// const handleOpenSettings = () => {
	// 	setShowSettingsModal(true);
	// 	fetchSettingsData();
	// };

	// Commented out - may be used in future
	// const handleOpenAddBroker = async () => {
	// 	setShowAddBrokerModal(true);
	// 	setLoadingBrokerData(true);
	// 	try {
	// 		const response = await axios.get(
	// 			'https://microservice.bullscatch.com/api/data/setting/all'
	// 		);
	// 		console.log('Add Broker API response:', response.data);
	// 		if (response.data && response.data.data) {
	// 			// Set the settings data so dropdowns populate
	// 			setSettingsData(response.data.data);
	// 		}
	// 	} catch (error) {
	// 		console.error('Failed to fetch broker data:', error);
	// 	} finally {
	// 		setLoadingBrokerData(false);
	// 	}
	// };

	const handleOpenBrokerHistory = async () => {
		setShowBrokerHistoryModal(true);
		setLoadingHistory(true);
		try {
			// const token = localStorage.getItem('token');
			// const response = await axios.get('/trading/settings/broker-history', {
			// 	headers: { Authorization: `Bearer ${token}` },
			// });
			// setBrokerHistory(response.data || []); // Using dummy data for now
		} catch (error) {
			console.error('Failed to fetch broker history:', error);
			// setBrokerHistory([]); // Using dummy data for now
		} finally {
			setLoadingHistory(false);
		}
	};

	// Initialize date range to current month
	useEffect(() => {
		const now = new Date();
		const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
		const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

		setEquityDateRange({
			startDate: firstDay.toISOString().split('T')[0],
			endDate: lastDay.toISOString().split('T')[0],
		});
	}, []);

	// Fetch broker-wise equity data
	const fetchBrokerEquityData = useCallback(async () => {
		if (!equityDateRange.startDate || !equityDateRange.endDate) return;

		setLoadingEquityData(true);
		try {
			const url = new URL(
				'https://microservice.bullscatch.com/api/data/broker/dataentry'
			);
			url.searchParams.append('startDate', equityDateRange.startDate);
			url.searchParams.append('endDate', equityDateRange.endDate);

			const response = await fetch(url.toString());
			if (!response.ok) {
				throw new Error(`Failed to fetch equity data: ${response.statusText}`);
			}
			const data = await response.json();

			if (data && typeof data === 'object' && !Array.isArray(data)) {
				setBrokerWiseData(data.broker_wise_percentage || []);
			} else {
				setBrokerWiseData([]);
			}
		} catch (error) {
			console.error('Error fetching broker equity data:', error);
			setBrokerWiseData([]);
		} finally {
			setLoadingEquityData(false);
		}
	}, [equityDateRange.startDate, equityDateRange.endDate]);

	// Fetch data when date range changes
	useEffect(() => {
		if (equityDateRange.startDate && equityDateRange.endDate) {
			fetchBrokerEquityData();
		}
	}, [
		equityDateRange.startDate,
		equityDateRange.endDate,
		fetchBrokerEquityData,
	]);

	// Process equity curve data
	const equityCurveData = useMemo(() => {
		if (!brokerWiseData.length) return [];

		// Group by broker and date
		const brokerMap = new Map<string, Map<string, any>>();

		brokerWiseData.forEach((item: any) => {
			const broker = item.broker || 'Unknown';
			const date = item.date;

			if (!brokerMap.has(broker)) {
				brokerMap.set(broker, new Map());
			}

			const dateMap = brokerMap.get(broker)!;
			if (!dateMap.has(date)) {
				dateMap.set(date, {
					date,
					total_margin_allocated: 0,
					total_net_pnl: 0,
				});
			}

			const existing = dateMap.get(date)!;
			existing.total_margin_allocated += item.total_margin_allocated || 0;
			existing.total_net_pnl += item.total_net_pnl || 0;
		});

		// Get all unique dates and sort them
		const allDates = new Set<string>();
		brokerMap.forEach((dateMap) => {
			dateMap.forEach((_, date) => allDates.add(date));
		});
		const sortedDates = Array.from(allDates).sort();

		// Build cumulative data for each broker
		const result: any[] = [];
		const cumulativePnl: Record<string, number> = {};
		const cumulativeMargin: Record<string, number> = {};

		sortedDates.forEach((date) => {
			const dataPoint: any = {
				date,
				formattedDate: new Date(date).toLocaleDateString('en-US', {
					month: 'short',
					day: 'numeric',
				}),
			};

			brokerMap.forEach((dateMap, broker) => {
				const dayData = dateMap.get(date);
				if (dayData) {
					if (!cumulativePnl[broker]) cumulativePnl[broker] = 0;
					if (!cumulativeMargin[broker]) cumulativeMargin[broker] = 0;

					cumulativePnl[broker] += dayData.total_net_pnl;
					cumulativeMargin[broker] += dayData.total_margin_allocated;

					dataPoint[`${broker}_pnl`] = cumulativePnl[broker];
					dataPoint[`${broker}_margin`] = cumulativeMargin[broker] / 10000000; // Convert to Cr
				} else {
					// Carry forward previous values
					dataPoint[`${broker}_pnl`] = cumulativePnl[broker] || 0;
					dataPoint[`${broker}_margin`] =
						(cumulativeMargin[broker] || 0) / 10000000;
				}
			});

			result.push(dataPoint);
		});

		return result;
	}, [brokerWiseData]);

	// Get unique brokers
	const uniqueBrokers = useMemo(() => {
		const brokers = new Set<string>();
		brokerWiseData.forEach((item: any) => {
			if (item.broker) brokers.add(item.broker);
		});
		return Array.from(brokers).sort();
	}, [brokerWiseData]);

	// Broker colors
	const brokerColors: Record<string, { pnl: string; margin: string }> = {
		CNB: { pnl: '#3b82f6', margin: '#60a5fa' },
		JAINAM: { pnl: '#10b981', margin: '#34d399' },
		STAR: { pnl: '#f59e0b', margin: '#fbbf24' },
	};

	const getBrokerColor = (broker: string, type: 'pnl' | 'margin') => {
		return (
			brokerColors[broker]?.[type] || (type === 'pnl' ? '#6366f1' : '#a5b4fc')
		);
	};

	const toggleSection = (section: string) => {
		setExpandedSections((prev) => ({
			...prev,
			[section]: !prev[section],
		}));
	};

	// Push latest settings to microservice
	const pushSettingsToMicroservice = async (settings: typeof settingsData) => {
		if (!settings) return;

		try {
			console.log('Pushing latest settings to microservice...');
			await axios.post(
				'https://microservice.bullscatch.com/api/data/setting/sync',
				{ data: settings },
				{ timeout: 10000 }
			);
			console.log('Successfully pushed settings to microservice');
		} catch (error) {
			console.warn('Failed to push settings to microservice:', error);
			// Don't throw error - this is a background sync
		}
	};

	const handleAddItem = async (section: string) => {
		if (!newItemValue[section].trim()) return;

		try {
			const payload = {
				value: newItemValue[section],
				type: section,
				...(section === 'serverNumbers' && { margin: 0 }),
			};

			// Add to primary database
			const response = await axios.post('/trading/settings', payload);

			if (response?.data) {
				// Fetch latest settings and get the fresh data
				const freshSettings = await fetchSettingsData();

				// Push complete settings to microservice
				if (freshSettings) {
					await pushSettingsToMicroservice(freshSettings);
				}
			}
		} catch (error) {
			console.error(`Failed to add item to ${section}:`, error);
			// Fallback to local state update if API fails
			if (settingsData) {
				const newData = { ...settingsData };
				const sectionData = newData[section as keyof typeof newData];
				if (Array.isArray(sectionData)) {
					const maxId =
						sectionData.length > 0
							? Math.max(
									...sectionData.map(
										(item: { id?: number; value?: string }) => item.id || 0
									)
							  )
							: 0;
					const newItem = {
						id: maxId + 1,
						value: newItemValue[section],
						...(section === 'serverNumbers' && { margin: 0 }),
					};
					sectionData.push(newItem as never);
					setSettingsData(newData);
				}
			}
		} finally {
			setNewItemValue((prev) => ({
				...prev,
				[section]: '',
			}));
		}
	};

	const handleDeleteItem = async (section: string, index: number) => {
		if (!settingsData) return;

		const sectionData = settingsData[section as keyof typeof settingsData];
		if (Array.isArray(sectionData)) {
			const item = sectionData[index] as {
				id?: number;
				value?: string;
				margin?: number;
			};

			if (item && item.id) {
				try {
					// Delete from primary database
					const response = await axios.delete(`/trading/settings/${item.id}`);

					if (response?.data) {
						// Fetch latest settings and get the fresh data
						const freshSettings = await fetchSettingsData();

						// Push complete settings to microservice
						if (freshSettings) {
							await pushSettingsToMicroservice(freshSettings);
						}
					}
				} catch (error) {
					console.error(`Failed to delete item from ${section}:`, error);
					// Fallback to local state update if API fails
					const newData = { ...settingsData };
					const sectionData = newData[section as keyof typeof newData];
					if (Array.isArray(sectionData)) {
						sectionData.splice(index, 1);
						setSettingsData(newData);
					}
				}
			}
		}
	};

	const handleEditItem = (section: string, index: number, value: string) => {
		setEditingItem({ section, index, value });
	};

	const handleSaveEdit = async () => {
		if (!editingItem || !settingsData) return;

		const { section, index, value } = editingItem;
		const sectionData = settingsData[section as keyof typeof settingsData];

		if (Array.isArray(sectionData)) {
			const item = sectionData[index] as {
				id?: number;
				value?: string;
				margin?: number;
			};

			if (item && item.id) {
				try {
					const payload = {
						value: value,
						...(section === 'serverNumbers' &&
							item.margin !== undefined && { margin: item.margin }),
					};

					// Update in primary database
					const response = await axios.put(
						`/trading/settings/${item.id}`,
						payload
					);

					if (response?.data) {
						// Fetch latest settings and get the fresh data
						const freshSettings = await fetchSettingsData();

						// Push complete settings to microservice
						if (freshSettings) {
							await pushSettingsToMicroservice(freshSettings);
						}
					}
				} catch (error) {
					console.error(`Failed to update item in ${section}:`, error);
					// Fallback to local state update if API fails
					const newData = { ...settingsData };
					const sectionData = newData[section as keyof typeof newData];
					if (Array.isArray(sectionData)) {
						const item = sectionData[index] as {
							id?: number;
							value?: string;
							margin?: number;
						};
						if (item && typeof item === 'object') {
							item.value = value;
						}
						setSettingsData(newData);
					}
				}
			}
		}
		setEditingItem(null);
	};

	return (
		<div className='min-h-screen bg-gray-50 p-4'>
			{/* Header */}
			<div className='mb-4 flex items-center justify-end'>
				<div className='flex items-center gap-2'>
					<button
						onClick={handleOpenBrokerHistory}
						className='flex items-center gap-2 px-4 py-2 bg-white hover:bg-gray-100 text-black border border-gray-300 text-sm font-semibold rounded transition-all'
						title='View broker change history'
					>
						<History className='w-4 h-4' />
						History
					</button>
				</div>
			</div>

			{/* Filters Card */}
			{settingsData && (
				<div className='bg-white rounded-lg shadow border border-gray-200 p-5 mb-6'>
					<div className='flex items-center gap-2 mb-4'>
						<Filter className='w-4 h-4 text-black' />
						<h2 className='text-sm font-semibold text-black'>Filters</h2>
					</div>

					{/* Filter Grid */}
					<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-4'>
						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Broker
							</label>
							<select
								value={filters.broker}
								onChange={(e) => handleFilterChange('broker', e.target.value)}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select broker</option>
								{availableBrokers.map((broker) => (
									<option
										key={broker}
										value={broker}
									>
										{broker}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								User
							</label>
							<select
								value={filters.user}
								onChange={(e) => handleFilterChange('user', e.target.value)}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select user</option>
								{availableUsers.map((user) => (
									<option
										key={user}
										value={user}
									>
										{user}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Strategy
							</label>
							<select
								value={filters.strategy}
								onChange={(e) => handleFilterChange('strategy', e.target.value)}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select strategy</option>
								{strategies.map((strategy) => (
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
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Exchange
							</label>
							<select
								value={filters.instrument}
								onChange={(e) =>
									handleFilterChange('instrument', e.target.value)
								}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select exchange</option>
								{exchanges.map((exchange) => (
									<option
										key={exchange}
										value={exchange}
									>
										{exchange}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Strategy Type
							</label>
							<select
								value={filters.timeframe}
								onChange={(e) =>
									handleFilterChange('timeframe', e.target.value)
								}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select type</option>
								{strategyTypes.map((type) => (
									<option
										key={type}
										value={type}
									>
										{type}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className='block text-xs font-medium text-gray-700 mb-1'>
								Instrument
							</label>
							<select
								value={filters.dateRange}
								onChange={(e) =>
									handleFilterChange('dateRange', e.target.value)
								}
								className='w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							>
								<option value=''>Select instrument</option>
								{instruments.map((instrument) => (
									<option
										key={instrument}
										value={instrument}
									>
										{instrument}
									</option>
								))}
							</select>
						</div>
					</div>

					{/* Action Buttons */}
					<div className='flex items-center gap-2 pt-3 border-t border-gray-200'>
						<button
							onClick={handleApplyFilters}
							className='flex-1 px-4 py-2 bg-black hover:bg-gray-800 text-white text-sm font-semibold rounded transition-all'
						>
							Apply
						</button>
						<button
							onClick={handleResetFilters}
							className='px-4 py-2 bg-white hover:bg-gray-100 text-black border border-gray-300 text-sm font-semibold rounded transition-all flex items-center gap-1'
						>
							<RotateCcw className='w-3 h-3' />
							Reset
						</button>
					</div>
				</div>
			)}

			{/* Margin vs PNL Equity Curve Section */}
			<div className='bg-white rounded-lg shadow border border-gray-200 p-5 mb-6'>
				<div className='flex items-center justify-between mb-4'>
					<div>
						<h2 className='text-lg font-bold text-black mb-1'>
							Margin vs PNL Equity Curve
						</h2>
					</div>
					{/* <div className='flex items-center gap-3'>
						<div className='flex items-center gap-2'>
							<label className='text-xs font-medium text-gray-700'>
								Start Date:
							</label>
							<input
								type='date'
								value={equityDateRange.startDate}
								onChange={(e) =>
									setEquityDateRange((prev) => ({
										...prev,
										startDate: e.target.value,
									}))
								}
								className='px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							/>
						</div>
						<div className='flex items-center gap-2'>
							<label className='text-xs font-medium text-gray-700'>
								End Date:
							</label>
							<input
								type='date'
								value={equityDateRange.endDate}
								onChange={(e) =>
									setEquityDateRange((prev) => ({
										...prev,
										endDate: e.target.value,
									}))
								}
								className='px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white text-black'
							/>
						</div>
					</div> */}
				</div>

				{loadingEquityData ? (
					<div className='flex items-center justify-center py-12'>
						<div className='text-center'>
							<div className='inline-block animate-spin'>
								<div className='w-8 h-8 border-4 border-gray-300 border-t-black rounded-full'></div>
							</div>
							<p className='mt-3 text-sm text-gray-600'>
								Loading equity data...
							</p>
						</div>
					</div>
				) : equityCurveData.length === 0 ? (
					<div className='flex items-center justify-center py-12'>
						<p className='text-gray-600 text-sm'>
							No data available for the selected date range.
						</p>
					</div>
				) : (
					<div className='space-y-6'>
						{/* Chart */}
						<div className='h-[700px]'>
							<ResponsiveContainer
								width='100%'
								height='100%'
							>
								<LineChart
									data={equityCurveData}
									margin={{ top: 20, right: 50, left: 50, bottom: 100 }}
								>
									<CartesianGrid
										strokeDasharray='3 3'
										stroke='#e5e7eb'
									/>
									<XAxis
										dataKey='formattedDate'
										stroke='#6b7280'
										fontSize={14}
										fontWeight={500}
										angle={-45}
										textAnchor='end'
										height={120}
									/>
									<YAxis
										yAxisId='pnl'
										orientation='left'
										stroke='#6b7280'
										fontSize={14}
										fontWeight={500}
										width={100}
										label={{
											value: 'Cumulative P&L (₹)',
											angle: -90,
											position: 'insideLeft',
											style: { fontSize: '14px', fontWeight: '600' },
										}}
									/>
									<YAxis
										yAxisId='margin'
										orientation='right'
										stroke='#6b7280'
										fontSize={14}
										fontWeight={500}
										width={100}
										label={{
											value: 'Cumulative Margin (Cr)',
											angle: 90,
											position: 'insideRight',
											style: { fontSize: '14px', fontWeight: '600' },
										}}
									/>
									<Tooltip
										contentStyle={{
											backgroundColor: '#1f2937',
											border: '1px solid #374151',
											borderRadius: '8px',
											color: '#fff',
											fontSize: '13px',
											padding: '12px',
										}}
										labelStyle={{
											color: '#d1d5db',
											marginBottom: '6px',
											fontSize: '14px',
											fontWeight: '600',
										}}
										formatter={(value: any, name: string) => {
											if (name.includes('_margin')) {
												return [`₹${Number(value).toFixed(2)} Cr`, 'Margin'];
											}
											return [
												`₹${Number(value).toLocaleString('en-IN', {
													maximumFractionDigits: 2,
												})}`,
												'P&L',
											];
										}}
										labelFormatter={(label) => `Date: ${label}`}
									/>
									{uniqueBrokers.map((broker) => (
										<React.Fragment key={broker}>
											<Line
												yAxisId='pnl'
												type='monotone'
												dataKey={`${broker}_pnl`}
												stroke={getBrokerColor(broker, 'pnl')}
												strokeWidth={3}
												dot={false}
												activeDot={{ r: 6 }}
												name={`${broker} P&L`}
											/>
											<Line
												yAxisId='margin'
												type='monotone'
												dataKey={`${broker}_margin`}
												stroke={getBrokerColor(broker, 'margin')}
												strokeWidth={3}
												strokeDasharray='5 5'
												dot={false}
												activeDot={{ r: 6 }}
												name={`${broker} Margin`}
											/>
										</React.Fragment>
									))}
								</LineChart>
							</ResponsiveContainer>
						</div>

						{/* Legend */}
						<div className='flex flex-wrap gap-6 justify-center pt-6 border-t border-gray-200'>
							{uniqueBrokers.map((broker) => (
								<div
									key={broker}
									className='flex items-center gap-4'
								>
									<div className='flex items-center gap-2'>
										<div
											className='w-6 h-1'
											style={{ backgroundColor: getBrokerColor(broker, 'pnl') }}
										/>
										<span className='text-sm font-medium text-gray-700'>
											{broker} P&L
										</span>
									</div>
									<div className='flex items-center gap-2'>
										<div
											className='w-6 h-1 border-t-2 border-dashed'
											style={{ borderColor: getBrokerColor(broker, 'margin') }}
										/>
										<span className='text-sm font-medium text-gray-700'>
											{broker} Margin
										</span>
									</div>
								</div>
							))}
						</div>
					</div>
				)}
			</div>

			{/* Settings Modal */}
			<AnimatePresence>
				{showSettingsModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={() => setShowSettingsModal(false)}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0, y: 20 }}
							animate={{ scale: 1, opacity: 1, y: 0 }}
							exit={{ scale: 0.9, opacity: 0, y: 20 }}
							className='bg-white rounded-lg shadow-2xl w-[99vw] h-[98vh] overflow-hidden flex flex-col'
							onClick={(e) => e.stopPropagation()}
						>
							{/* Modal Header */}
							<div className='flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white flex-shrink-0'>
								<div>
									<h2 className='text-lg font-bold text-black'>
										Settings Management
									</h2>
								</div>
								<button
									onClick={() => setShowSettingsModal(false)}
									className='p-1.5 hover:bg-gray-200 rounded-lg transition-colors flex-shrink-0'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>

							{/* Modal Body */}
							<div className='flex-1 overflow-y-auto p-5 space-y-3'>
								{loadingSettings ? (
									<div className='flex items-center justify-center py-12'>
										<div className='text-center'>
											<div className='inline-block animate-spin'>
												<div className='w-8 h-8 border-4 border-gray-300 border-t-black rounded-full'></div>
											</div>
											<p className='mt-3 text-sm text-gray-600'>
												Loading settings...
											</p>
										</div>
									</div>
								) : settingsData ? (
									<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3'>
										{/* Editable Section Component */}
										{Object.entries(settingsData).map(([sectionKey, items]) => (
											<div
												key={sectionKey}
												className='border border-gray-300 rounded-lg overflow-hidden bg-white hover:border-black transition-colors'
											>
												{/* Section Header */}
												<button
													onClick={() => toggleSection(sectionKey)}
													className='w-full flex items-center justify-between p-3 bg-gray-50 border-b border-gray-300 hover:bg-gray-100 transition-colors'
												>
													<div className='flex items-center gap-2 min-w-0'>
														<ChevronDown
															className={`w-4 h-4 text-gray-700 transition-transform flex-shrink-0 ${
																expandedSections[sectionKey]
																	? 'rotate-0'
																	: '-rotate-90'
															}`}
														/>
														<div className='w-0.5 h-4 bg-black rounded flex-shrink-0'></div>
														<h3 className='text-xs font-bold text-black uppercase tracking-tight truncate'>
															{sectionKey.replace(/_/g, ' ')}
														</h3>
													</div>
												</button>

												{/* Section Content */}
												{expandedSections[sectionKey] && (
													<div className='p-3 space-y-2 bg-gray-50 max-h-80 overflow-hidden flex flex-col'>
														{/* Items List */}
														<div className='space-y-1.5 overflow-y-auto flex-1 pr-1'>
															{items.map(
																(
																	item: {
																		id?: number;
																		value?: string;
																		margin?: number;
																	},
																	index: number
																) => (
																	<div
																		key={index}
																		className='flex items-center gap-1 p-1.5 bg-white rounded border border-gray-300 hover:border-black transition-colors group text-xs'
																	>
																		{editingItem?.section === sectionKey &&
																		editingItem?.index === index ? (
																			<>
																				<input
																					type='text'
																					value={editingItem.value}
																					onChange={(e) =>
																						setEditingItem({
																							...editingItem,
																							value: e.target.value,
																						})
																					}
																					className='flex-1 px-1.5 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black'
																					autoFocus
																				/>
																				<button
																					onClick={handleSaveEdit}
																					className='px-1.5 py-0.5 text-xs bg-black text-white rounded hover:bg-gray-800 transition-colors font-semibold'
																				>
																					✓
																				</button>
																				<button
																					onClick={() => setEditingItem(null)}
																					className='px-1.5 py-0.5 text-xs bg-gray-300 text-black rounded hover:bg-gray-400 transition-colors font-semibold'
																				>
																					✕
																				</button>
																			</>
																		) : (
																			<>
																				<span className='flex-1 text-xs font-medium text-gray-900 truncate'>
																					{item?.value || String(item)}
																				</span>
																				<button
																					onClick={() =>
																						handleEditItem(
																							sectionKey,
																							index,
																							item?.value || String(item)
																						)
																					}
																					className='p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded opacity-0 group-hover:opacity-100 transition-all'
																					title='Edit'
																				>
																					<Edit2 className='w-3 h-3' />
																				</button>
																				<button
																					onClick={() =>
																						handleDeleteItem(sectionKey, index)
																					}
																					className='p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all'
																					title='Delete'
																				>
																					<Trash2 className='w-3 h-3' />
																				</button>
																			</>
																		)}
																	</div>
																)
															)}
														</div>

														{/* Add New Item */}
														<div className='flex gap-1 pt-2 border-t border-gray-300 mt-auto'>
															<input
																type='text'
																value={newItemValue[sectionKey] || ''}
																onChange={(e) =>
																	setNewItemValue((prev) => ({
																		...prev,
																		[sectionKey]: e.target.value,
																	}))
																}
																placeholder={`Add...`}
																className='flex-1 px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black'
															/>
															<button
																onClick={() => handleAddItem(sectionKey)}
																className='px-2 py-1 text-xs bg-black text-white rounded hover:bg-gray-800 transition-colors flex items-center justify-center flex-shrink-0 font-semibold'
																title='Add new item'
															>
																<Plus className='w-3 h-3' />
															</button>
														</div>
													</div>
												)}
											</div>
										))}
									</div>
								) : (
									<div className='flex items-center justify-center h-64'>
										<p className='text-gray-600 text-sm'>
											Failed to load settings. Please try again.
										</p>
									</div>
								)}
							</div>

							{/* Modal Footer */}
							<div className='flex items-center justify-end gap-2 p-4 border-t border-gray-300 bg-gray-50 flex-shrink-0'>
								<button
									onClick={() => setShowSettingsModal(false)}
									className='px-4 py-1.5 text-xs font-semibold text-black bg-white border border-gray-300 hover:bg-gray-100 rounded transition-colors'
								>
									Close
								</button>
								<button
									onClick={() => setShowSettingsModal(false)}
									className='px-4 py-1.5 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
								>
									Save
								</button>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Add Broker Modal */}
			<AnimatePresence>
				{showAddBrokerModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={() => setShowAddBrokerModal(false)}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0, y: 20 }}
							animate={{ scale: 1, opacity: 1, y: 0 }}
							exit={{ scale: 0.9, opacity: 0, y: 20 }}
							className='bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto'
							onClick={(e) => e.stopPropagation()}
						>
							{/* Modal Header */}
							<div className='flex items-center justify-between p-5 border-b border-gray-200 sticky top-0 bg-gradient-to-r from-gray-50 to-white'>
								<div>
									<h2 className='text-lg font-bold text-black'>
										Add New Broker
									</h2>
								</div>
								<button
									onClick={() => setShowAddBrokerModal(false)}
									className='p-1 hover:bg-gray-200 rounded transition-colors'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>

							{/* Modal Body */}
							<div className='p-6 space-y-6'>
								{loadingBrokerData ? (
									<div className='flex items-center justify-center py-12'>
										<div className='text-center'>
											<div className='inline-block animate-spin'>
												<div className='w-8 h-8 border-4 border-gray-300 border-t-black rounded-full'></div>
											</div>
											<p className='mt-3 text-sm text-gray-600'>
												Loading available servers and users...
											</p>
										</div>
									</div>
								) : (
									<>
										{/* Basic Details Section */}
										<div>
											<div className='flex items-center gap-2 mb-3'>
												<div className='w-0.5 h-5 bg-black rounded'></div>
												<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
													Basic Details
												</h3>
											</div>
											<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3'>
												{/* Broker Name */}
												<div>
													<label className='block text-xs font-semibold text-black mb-1.5'>
														Broker Name <span className='text-red-500'>*</span>
													</label>
													<input
														type='text'
														value={brokerForm.brokerName}
														onChange={(e) =>
															handleBrokerFormChange(
																'brokerName',
																e.target.value
															)
														}
														placeholder='e.g., Zerodha'
														className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent bg-white text-sm text-black placeholder-gray-400 transition-all'
													/>
												</div>

												{/* Margin */}
												<div>
													<label className='block text-xs font-semibold text-black mb-1.5'>
														Margin (%) <span className='text-red-500'>*</span>
													</label>
													<input
														type='number'
														value={brokerForm.margin}
														onChange={(e) =>
															handleBrokerFormChange('margin', e.target.value)
														}
														placeholder='e.g., 5'
														className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent bg-white text-sm text-black placeholder-gray-400 transition-all'
													/>
												</div>

												{/* Interest */}
												<div>
													<label className='block text-xs font-semibold text-black mb-1.5'>
														Interest <span className='text-red-500'>*</span>
													</label>
													<input
														type='number'
														value={brokerForm.interest}
														onChange={(e) =>
															handleBrokerFormChange('interest', e.target.value)
														}
														placeholder='e.g., 0.08'
														className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent bg-white text-sm text-black placeholder-gray-400 transition-all'
													/>
												</div>

												{/* Cost / CR */}
												<div>
													<label className='block text-xs font-semibold text-black mb-1.5'>
														Cost / CR <span className='text-red-500'>*</span>
													</label>
													<input
														type='number'
														value={brokerForm.costCr}
														onChange={(e) =>
															handleBrokerFormChange('costCr', e.target.value)
														}
														placeholder='e.g., 0.05'
														className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent bg-white text-sm text-black placeholder-gray-400 transition-all'
													/>
												</div>
											</div>
										</div>

										{/* Server & User Selection Grid */}
										<div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
											{/* Servers Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Servers
													</h3>
													{brokerForm.servers.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.servers.length}/{servers.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{servers.map((server) => (
														<label
															key={server}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.servers.includes(server)}
																onChange={() => handleServerToggle(server)}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{server}
															</span>
															{brokerForm.servers.includes(server) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>

											{/* Users Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Users
													</h3>
													{brokerForm.users.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.users.length}/{availableUsers.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{availableUsers.map((user) => (
														<label
															key={user}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.users.includes(user)}
																onChange={() => handleUserToggle(user)}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{user}
															</span>
															{brokerForm.users.includes(user) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>
										</div>

										{/* Strategies & Types Grid */}
										<div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
											{/* Strategies Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Strategies
													</h3>
													{brokerForm.strategies.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.strategies.length}/{strategies.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{strategies.map((strategy) => (
														<label
															key={strategy}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.strategies.includes(
																	strategy
																)}
																onChange={() => handleStrategyToggle(strategy)}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{strategy}
															</span>
															{brokerForm.strategies.includes(strategy) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>

											{/* Strategy Types Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Strategy Types
													</h3>
													{brokerForm.strategyTypes.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.strategyTypes.length}/
															{strategyTypes.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{strategyTypes.map((type) => (
														<label
															key={type}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.strategyTypes.includes(
																	type
																)}
																onChange={() => handleStrategyTypeToggle(type)}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{type}
															</span>
															{brokerForm.strategyTypes.includes(type) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>
										</div>

										{/* Exchanges & Instruments Grid */}
										<div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
											{/* Exchanges Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Exchanges
													</h3>
													{brokerForm.exchanges.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.exchanges.length}/{exchanges.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{exchanges.map((exchange) => (
														<label
															key={exchange}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.exchanges.includes(
																	exchange
																)}
																onChange={() => handleExchangeToggle(exchange)}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{exchange}
															</span>
															{brokerForm.exchanges.includes(exchange) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>

											{/* Instruments Section */}
											<div>
												<div className='flex items-center gap-2 mb-3'>
													<div className='w-0.5 h-5 bg-black rounded'></div>
													<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
														Instruments
													</h3>
													{brokerForm.instruments.length > 0 && (
														<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
															{brokerForm.instruments.length}/
															{instruments.length}
														</span>
													)}
												</div>
												<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
													{instruments.map((instrument) => (
														<label
															key={instrument}
															className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
														>
															<input
																type='checkbox'
																checked={brokerForm.instruments.includes(
																	instrument
																)}
																onChange={() =>
																	handleInstrumentToggle(instrument)
																}
																className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
															/>
															<span className='text-xs font-medium text-gray-800 flex-1'>
																{instrument}
															</span>
															{brokerForm.instruments.includes(instrument) && (
																<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
															)}
														</label>
													))}
												</div>
											</div>
										</div>

										{/* Brokers Section */}
										<div>
											<div className='flex items-center gap-2 mb-3'>
												<div className='w-0.5 h-5 bg-black rounded'></div>
												<h3 className='text-sm font-bold text-black uppercase tracking-tight'>
													Brokers
												</h3>
												{brokerForm.brokers.length > 0 && (
													<span className='ml-auto inline-block px-2 py-0.5 bg-black text-white text-xs font-bold rounded-full'>
														{brokerForm.brokers.length}/
														{availableBrokers.length}
													</span>
												)}
											</div>
											<div className='bg-gray-50 rounded-lg border border-gray-200 p-3 space-y-2 max-h-48 overflow-y-auto'>
												{availableBrokers.map((broker) => (
													<label
														key={broker}
														className='flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white transition-colors'
													>
														<input
															type='checkbox'
															checked={brokerForm.brokers.includes(broker)}
															onChange={() => handleBrokerToggle(broker)}
															className='w-4 h-4 rounded border-gray-400 text-black accent-black cursor-pointer'
														/>
														<span className='text-xs font-medium text-gray-800 flex-1'>
															{broker}
														</span>
														{brokerForm.brokers.includes(broker) && (
															<div className='w-1.5 h-1.5 bg-black rounded-full'></div>
														)}
													</label>
												))}
											</div>
										</div>
									</>
								)}
							</div>

							{/* Modal Footer */}
							<div className='flex items-center gap-3 p-5 border-t border-gray-200 bg-gray-50 rounded-b-lg sticky bottom-0'>
								<button
									onClick={() => setShowAddBrokerModal(false)}
									className='px-6 py-2 text-sm font-semibold text-black bg-white border border-gray-300 hover:bg-gray-100 rounded transition-colors'
								>
									Cancel
								</button>
								<button
									onClick={handleAddBroker}
									className='flex-1 px-6 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
								>
									Add Broker
								</button>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Broker History Modal */}
			<AnimatePresence>
				{showBrokerHistoryModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={() => setShowBrokerHistoryModal(false)}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-lg shadow-xl w-[95vw] h-[95vh] flex flex-col overflow-hidden'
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
											Change History Report
										</h2>
										<p className='text-xs text-gray-600 mt-0.5'>
											Track all changes made to Brokers, Servers, Server-IPs,
											and Users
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

							{/* Modal Body - 4 Detailed Tables */}
							<div className='flex-1 overflow-y-auto p-5 space-y-6'>
								{loadingHistory ? (
									<div className='flex items-center justify-center h-full'>
										<div className='text-gray-500 text-sm'>
											Loading history...
										</div>
									</div>
								) : (
									<>
										{/* BROKERS TABLE */}
										<div className='bg-white border border-gray-300 overflow-hidden'>
											<div className='bg-gray-100 px-3 py-2 border-b border-gray-300'>
												<h3 className='text-sm font-semibold text-gray-700'>
													Brokers
												</h3>
											</div>
											<div className='overflow-x-auto'>
												<table className='w-full text-xs border-collapse'>
													<thead className='bg-gray-50 border-b border-gray-300'>
														<tr>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Action
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Broker Name
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Details
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Timestamp
															</th>
															<th className='px-3 py-2 text-center font-medium text-gray-700'>
																View Changes
															</th>
														</tr>
													</thead>
													<tbody>
														{/* Dummy Broker History Data */}
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Created
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																CNB
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Margin: ₹10,00,00,000 • Interest: 20% • Broker
																Sharing: 12%
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 15, 2025 10:30 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Edited
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																STAR
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Margin: ₹10,00,00,000 → ₹12,00,00,000
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 18, 2025 02:15 PM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Deleted
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																OLD_BROKER
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Margin: ₹5,00,00,000 • Interest: 15%
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 20, 2025 09:45 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>

										{/* SERVERS TABLE */}
										<div className='bg-white border border-gray-300 overflow-hidden'>
											<div className='bg-gray-100 px-3 py-2 border-b border-gray-300'>
												<h3 className='text-sm font-semibold text-gray-700'>
													Servers
												</h3>
											</div>
											<div className='overflow-x-auto'>
												<table className='w-full text-xs border-collapse'>
													<thead className='bg-gray-50 border-b border-gray-300'>
														<tr>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Action
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Server Name
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Broker
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Details
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Timestamp
															</th>
															<th className='px-3 py-2 text-center font-medium text-gray-700'>
																View Changes
															</th>
														</tr>
													</thead>
													<tbody>
														{/* Dummy Server History Data */}
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Created
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																SERVER-01
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																CNB
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Code: S01 • Exchange: NSE • Server Rent: ₹50,000
																• Line Charge: ₹1,000 • Rack Charge: ₹2,000
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 16, 2025 11:20 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Edited
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																SERVER-02
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																STAR
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Server Rent: ₹45,000 → ₹55,000 • Exchange: NSE →
																BSE
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 17, 2025 03:45 PM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>

										{/* SERVER-IPS / CLIENT CODES TABLE */}
										<div className='bg-white border border-gray-300 overflow-hidden'>
											<div className='bg-gray-100 px-3 py-2 border-b border-gray-300'>
												<h3 className='text-sm font-semibold text-gray-700'>
													Server-IPs / Client Codes
												</h3>
											</div>
											<div className='overflow-x-auto'>
												<table className='w-full text-xs border-collapse'>
													<thead className='bg-gray-50 border-b border-gray-300'>
														<tr>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Action
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Client Code
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Client Name
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Server
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Details
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Timestamp
															</th>
															<th className='px-3 py-2 text-center font-medium text-gray-700'>
																View Changes
															</th>
														</tr>
													</thead>
													<tbody>
														{/* Dummy Server-IP History Data */}
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Created
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																CC01 - R01
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																RITESH
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																SERVER-01
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																NISM Cert: NISM-12345
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 16, 2025 01:30 PM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Edited
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																CC02 - P01
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																PRIYANKA
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																SERVER-02
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Client Name: PRIYA → PRIYANKA • NISM Cert:
																NISM-12345 → NISM-67890
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 18, 2025 04:20 PM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>

										{/* USERS TABLE */}
										<div className='bg-white border border-gray-300 overflow-hidden'>
											<div className='bg-gray-100 px-3 py-2 border-b border-gray-300'>
												<h3 className='text-sm font-semibold text-gray-700'>
													Users
												</h3>
											</div>
											<div className='overflow-x-auto'>
												<table className='w-full text-xs border-collapse'>
													<thead className='bg-gray-50 border-b border-gray-300'>
														<tr>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Action
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																User ID
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Username
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Server IP
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Details
															</th>
															<th className='px-3 py-2 text-left font-medium text-gray-700 border-r border-gray-300'>
																Timestamp
															</th>
															<th className='px-3 py-2 text-center font-medium text-gray-700'>
																View Changes
															</th>
														</tr>
													</thead>
													<tbody>
														{/* Dummy User History Data */}
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Created
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																D18
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Dealer18
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																CC01 - R01
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																User ID: D18 • Username: Dealer18
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 17, 2025 10:15 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Edited
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																D16
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Dealer16
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																CC04 - S09
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Username: Dealer16 → Dealer16_Updated
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 19, 2025 11:50 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
														<tr className='border-b border-gray-200 hover:bg-gray-50'>
															<td className='px-3 py-2 border-r border-gray-200'>
																<span className='px-2 py-0.5 bg-gray-200 text-gray-700 text-[10px] font-medium uppercase'>
																	Deleted
																</span>
															</td>
															<td className='px-3 py-2 border-r border-gray-200 font-medium text-gray-900'>
																D9
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																Dealer9
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																CC03 - R02
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-600'>
																User ID: D9 • Username: Dealer9
															</td>
															<td className='px-3 py-2 border-r border-gray-200 text-gray-500 font-mono text-[10px]'>
																Dec 20, 2025 08:30 AM
															</td>
															<td className='px-3 py-2 text-center'>
																<button className='text-gray-600 hover:text-gray-900 text-[10px] font-medium underline'>
																	View
																</button>
															</td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>
									</>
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
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export default TradingAnalytics;
