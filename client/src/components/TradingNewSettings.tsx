import { useState, useEffect } from 'react';
import { Edit, Trash2, Eye, BarChart, Server, MapPin, Building2, User, Target, Tag } from 'lucide-react';
import type {
	Broker,
	ServerEntry,
	Code,
	Exchange,
	UserEntry,
	Strategy,
	StrategyType,
	TagEntry,
} from '../types/trading-settings';
import SettingsSectionCard from './SettingsSectionCard';
import BrokerPreviewModal from './BrokerPreviewModal';
import {
	BrokerModal,
	ServerModal,
	CodeModal,
	ExchangeModal,
	UserModal,
	StrategyModal,
	StrategyTypeModal,
	TagModal,
} from './trading-settings';

const API_BASE_URL =
	'https://microservice.bullscatch.com/api/data/broker_hierarchy';

const TradingNewSettings = () => {
	const [brokers, setBrokers] = useState<Broker[]>([]);
	const [loadingBrokers, setLoadingBrokers] = useState(true);
	const [brokerError, setBrokerError] = useState<string | null>(null);
	const [servers, setServers] = useState<ServerEntry[]>([]);
	const [loadingServers, setLoadingServers] = useState(true);
	const [serverError, setServerError] = useState<string | null>(null);
	const [codes, setCodes] = useState<Code[]>([
		{ id: '1', code: '192.168.1.50' },
		{ id: '2', code: '192.168.1.51' },
		{ id: '3', code: '10.0.0.100' },
	]);
	const [exchanges, setExchanges] = useState<Exchange[]>([
		{ id: '1', name: 'NSE' },
		{ id: '2', name: 'BSE' },
		{ id: '3', name: 'MCX' },
	]);
	const dummyEmployees = [
		'barack obama',
		'denzel washington',
		'donald trump',
		'hillary clinton',
		'barack obama',
		'elon musk',
		'jack ma',
	];

	const [users, setUsers] = useState<UserEntry[]>(
		Array.from({ length: 20 }, (_, i) => ({
			id: (i + 1).toString(),
			name: `User ${i + 1}`,
			userId: `UID-${String(i + 1).padStart(3, '0')}`,
			employeeName: dummyEmployees[i % dummyEmployees.length],
		}))
	);
	const [strategies, setStrategies] = useState<Strategy[]>([
		{ id: '1', name: 'BOX' },
		{ id: '2', name: 'BUTTERFLY' },
		{ id: '3', name: 'CORE DELTA LITE' },
		{ id: '4', name: 'CORE VANILA' },
		{ id: '5', name: 'HFT' },
	]);
	const [strategyTypes, setStrategyTypes] = useState<StrategyType[]>([
		{ id: '1', name: 'Expiry day 2 PM' },
		{ id: '2', name: 'Expiry day full' },
		{ id: '3', name: 'Expiry day morning' },
		{ id: '4', name: 'Monthly' },
		{ id: '5', name: 'Weekly' },
	]);
	const [tags, setTags] = useState<TagEntry[]>([
		{ id: '1', value: 'buy', color: '#10B981' },
		{ id: '2', value: 'sell', color: '#EF4444' },
	]);
	const [showBrokerModal, setShowBrokerModal] = useState(false);
	const [showServerModal, setShowServerModal] = useState(false);
	const [showCodeModal, setShowCodeModal] = useState(false);
	const [showExchangeModal, setShowExchangeModal] = useState(false);
	const [showUserModal, setShowUserModal] = useState(false);
	const [showStrategyModal, setShowStrategyModal] = useState(false);
	const [showStrategyTypeModal, setShowStrategyTypeModal] = useState(false);
	const [showTagModal, setShowTagModal] = useState(false);
	const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
	const [editingExchangeId, setEditingExchangeId] = useState<string | null>(null);
	const [editingUserId, setEditingUserId] = useState<string | null>(null);
	const [showPreviewModal, setShowPreviewModal] = useState(false);
	const [previewBroker, setPreviewBroker] = useState<Broker | null>(null);
	const [editingBrokerId, setEditingBrokerId] = useState<number | null>(null);
	const [brokerForm, setBrokerForm] = useState({
		name: '',
		margin_rate: '',
		interest_rate: '',
		line_charge: '',
		card_cost: '',
		server_cost_default: '',
	});
	const [serverForm, setServerForm] = useState({
		exchange_id: '',
		server_name: '',
		server_cost: '',
		capacity: '',
	});
	const [editingServerId, setEditingServerId] = useState<number | null>(null);
	const [codeForm, setCodeForm] = useState({ code: '', server: '' });
	const [exchangeForm, setExchangeForm] = useState({ name: '' });
	const [userForm, setUserForm] = useState({
		name: '',
		userId: '',
		employeeName: '',
		clientCode: '',
	});
	const [strategyForm, setStrategyForm] = useState({ name: '' });
	const [strategyTypeForm, setStrategyTypeForm] = useState({ name: '' });
	const [tagForm, setTagForm] = useState({ value: '', color: '#3B82F6' });
	const [editingStrategyId, setEditingStrategyId] = useState<string | null>(null);
	const [editingStrategyTypeId, setEditingStrategyTypeId] = useState<string | null>(null);
	const [editingTagId, setEditingTagId] = useState<string | null>(null);

	useEffect(() => {
		const fetchBrokers = async () => {
			try {
				setLoadingBrokers(true);
				setBrokerError(null);
				const response = await fetch(`${API_BASE_URL}/brokers`);
				if (!response.ok) {
					throw new Error(`Failed to fetch brokers: ${response.statusText}`);
				}
				const data = await response.json();
				const brokersData = Array.isArray(data) ? data : data.data || [];
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				const normalizedBrokers = brokersData.map((broker: any) => ({
					...broker,
					broker_id:
						typeof broker.broker_id === 'string'
							? parseInt(broker.broker_id, 10)
							: broker.broker_id,
					margin_rate:
						typeof broker.margin_rate === 'string'
							? parseFloat(broker.margin_rate)
							: broker.margin_rate,
					interest_rate:
						typeof broker.interest_rate === 'string'
							? parseFloat(broker.interest_rate)
							: broker.interest_rate,
					line_charge:
						typeof broker.line_charge === 'string'
							? parseFloat(broker.line_charge)
							: broker.line_charge,
					card_cost:
						typeof broker.card_cost === 'string'
							? parseFloat(broker.card_cost)
							: broker.card_cost,
					server_cost_default:
						typeof broker.server_cost_default === 'string'
							? parseFloat(broker.server_cost_default)
							: broker.server_cost_default,
				}));
				setBrokers(normalizedBrokers);
			} catch (error) {
				console.error('Error fetching brokers:', error);
				setBrokerError(
					error instanceof Error ? error.message : 'Failed to fetch brokers'
				);
			} finally {
				setLoadingBrokers(false);
			}
		};
		fetchBrokers();
	}, []);

	useEffect(() => {
		const fetchServers = async () => {
			try {
				setLoadingServers(true);
				setServerError(null);
				const response = await fetch(`${API_BASE_URL}/servers`);
				if (!response.ok) {
					throw new Error(`Failed to fetch servers: ${response.statusText}`);
				}
				const data = await response.json();
				const serversData = Array.isArray(data) ? data : data.data || [];
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				const normalizedServers = serversData.map((server: any) => ({
					...server,
					server_id:
						typeof server.server_id === 'string'
							? parseInt(server.server_id, 10)
							: server.server_id,
					exchange_id:
						typeof server.exchange_id === 'string'
							? parseInt(server.exchange_id, 10)
							: server.exchange_id,
					server_cost:
						typeof server.server_cost === 'string'
							? parseFloat(server.server_cost)
							: server.server_cost,
					capacity:
						typeof server.capacity === 'string'
							? parseInt(server.capacity, 10)
							: server.capacity,
				}));
				setServers(normalizedServers);
			} catch (error) {
				console.error('Error fetching servers:', error);
				setServerError(
					error instanceof Error ? error.message : 'Failed to fetch servers'
				);
			} finally {
				setLoadingServers(false);
			}
		};
		fetchServers();
	}, []);

	const handleBrokerFormChange = (
		field: keyof typeof brokerForm,
		value: string
	) => {
		setBrokerForm((prev) => ({ ...prev, [field]: value }));
	};

	const handleSaveBroker = async () => {
		if (!brokerForm.name.trim() || !brokerForm.margin_rate) {
			alert('Broker name and margin rate are required');
			return;
		}
		try {
			const payload = {
				name: brokerForm.name.trim(),
				margin_rate: parseFloat(brokerForm.margin_rate),
				interest_rate: brokerForm.interest_rate
					? parseFloat(brokerForm.interest_rate)
					: undefined,
				line_charge: brokerForm.line_charge
					? parseFloat(brokerForm.line_charge)
					: undefined,
				card_cost: brokerForm.card_cost
					? parseFloat(brokerForm.card_cost)
					: undefined,
				server_cost_default: brokerForm.server_cost_default
					? parseFloat(brokerForm.server_cost_default)
					: undefined,
				settings: { timezone: 'IST', currency: 'INR' },
			};
			const url = editingBrokerId
				? `${API_BASE_URL}/brokers/${editingBrokerId}`
				: `${API_BASE_URL}/brokers`;
			const method = editingBrokerId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingBrokerId ? 'update' : 'save'} broker: ${response.statusText}`
				);
			}
			const savedBroker = await response.json();
			const normalizedBroker = {
				...savedBroker,
				broker_id:
					typeof savedBroker.broker_id === 'string'
						? parseInt(savedBroker.broker_id, 10)
						: savedBroker.broker_id,
				margin_rate:
					typeof savedBroker.margin_rate === 'string'
						? parseFloat(savedBroker.margin_rate)
						: savedBroker.margin_rate,
				interest_rate:
					typeof savedBroker.interest_rate === 'string'
						? parseFloat(savedBroker.interest_rate)
						: savedBroker.interest_rate,
				line_charge:
					typeof savedBroker.line_charge === 'string'
						? parseFloat(savedBroker.line_charge)
						: savedBroker.line_charge,
				card_cost:
					typeof savedBroker.card_cost === 'string'
						? parseFloat(savedBroker.card_cost)
						: savedBroker.card_cost,
				server_cost_default:
					typeof savedBroker.server_cost_default === 'string'
						? parseFloat(savedBroker.server_cost_default)
						: savedBroker.server_cost_default,
			};
			if (editingBrokerId) {
				setBrokers(
					brokers.map((b) => {
						const bId =
							typeof b.broker_id === 'string'
								? parseInt(b.broker_id, 10)
								: b.broker_id;
						return bId === editingBrokerId ? normalizedBroker : b;
					})
				);
			} else {
				setBrokers([...brokers, normalizedBroker]);
			}
			setBrokerForm({
				name: '',
				margin_rate: '',
				interest_rate: '',
				line_charge: '',
				card_cost: '',
				server_cost_default: '',
			});
			setEditingBrokerId(null);
			setShowBrokerModal(false);
		} catch (error) {
			console.error('Error saving broker:', error);
			alert(error instanceof Error ? error.message : 'Failed to save broker');
		}
	};

	const handleDeleteBroker = async (id: number | string | undefined) => {
		if (!id) {
			alert('Cannot delete broker: Invalid ID');
			return;
		}
		if (confirm('Are you sure you want to delete this broker?')) {
			try {
				const brokerId = typeof id === 'string' ? parseInt(id, 10) : id;
				if (isNaN(brokerId)) throw new Error('Invalid broker ID');
				const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`, {
					method: 'DELETE',
				});
				if (!response.ok) {
					throw new Error(`Failed to delete broker: ${response.statusText}`);
				}
				setBrokers(
					brokers.filter((b) => {
						const bId =
							typeof b.broker_id === 'string'
								? parseInt(b.broker_id, 10)
								: b.broker_id;
						return bId !== brokerId;
					})
				);
			} catch (error) {
				console.error('Error deleting broker:', error);
				alert(
					error instanceof Error ? error.message : 'Failed to delete broker'
				);
			}
		}
	};

	const handlePreviewBroker = (broker: Broker) => {
		setPreviewBroker(broker);
		setShowPreviewModal(true);
	};

	const openBrokerModal = (broker?: Broker) => {
		if (broker) {
			setBrokerForm({
				name: broker.name,
				margin_rate: broker.margin_rate?.toString() || '',
				interest_rate: broker.interest_rate?.toString() || '',
				line_charge: broker.line_charge?.toString() || '',
				card_cost: broker.card_cost?.toString() || '',
				server_cost_default: broker.server_cost_default?.toString() || '',
			});
			setEditingBrokerId(broker.broker_id);
		} else {
			setBrokerForm({
				name: '',
				margin_rate: '',
				interest_rate: '',
				line_charge: '',
				card_cost: '',
				server_cost_default: '',
			});
			setEditingBrokerId(null);
		}
		setShowBrokerModal(true);
	};

	const closeBrokerModal = () => {
		setShowBrokerModal(false);
		setEditingBrokerId(null);
		setBrokerForm({
			name: '',
			margin_rate: '',
			interest_rate: '',
			line_charge: '',
			card_cost: '',
			server_cost_default: '',
		});
	};

	const handleServerFormChange = (
		field: keyof typeof serverForm,
		value: string
	) => {
		setServerForm((prev) => ({ ...prev, [field]: value }));
	};

	const openServerModal = (server?: ServerEntry) => {
		if (server) {
			setServerForm({
				exchange_id: server.exchange_id.toString(),
				server_name: server.server_name,
				server_cost: server.server_cost?.toString() || '',
				capacity: server.capacity?.toString() || '',
			});
			setEditingServerId(server.server_id);
		} else {
			setServerForm({
				exchange_id: '',
				server_name: '',
				server_cost: '',
				capacity: '',
			});
			setEditingServerId(null);
		}
		setShowServerModal(true);
	};

	const closeServerModal = () => {
		setShowServerModal(false);
		setEditingServerId(null);
		setServerForm({
			exchange_id: '',
			server_name: '',
			server_cost: '',
			capacity: '',
		});
	};

	const handleSaveServer = async () => {
		if (!serverForm.exchange_id || !serverForm.server_name.trim()) {
			alert('Exchange and Server Name are required');
			return;
		}
		try {
			const payload = {
				exchange_id: parseInt(serverForm.exchange_id, 10),
				server_name: serverForm.server_name.trim(),
				server_cost: serverForm.server_cost
					? parseFloat(serverForm.server_cost)
					: undefined,
				capacity: serverForm.capacity
					? parseInt(serverForm.capacity, 10)
					: undefined,
			};
			const url = editingServerId
				? `${API_BASE_URL}/servers/${editingServerId}`
				: `${API_BASE_URL}/servers`;
			const method = editingServerId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingServerId ? 'update' : 'save'} server: ${response.statusText}`
				);
			}
			const savedServer = await response.json();
			const normalizedServer = {
				...savedServer,
				server_id:
					typeof savedServer.server_id === 'string'
						? parseInt(savedServer.server_id, 10)
						: savedServer.server_id,
				exchange_id:
					typeof savedServer.exchange_id === 'string'
						? parseInt(savedServer.exchange_id, 10)
						: savedServer.exchange_id,
				server_cost:
					typeof savedServer.server_cost === 'string'
						? parseFloat(savedServer.server_cost)
						: savedServer.server_cost,
				capacity:
					typeof savedServer.capacity === 'string'
						? parseInt(savedServer.capacity, 10)
						: savedServer.capacity,
			};
			if (editingServerId) {
				setServers(
					servers.map((s) => {
						const sId =
							typeof s.server_id === 'string'
								? parseInt(s.server_id, 10)
								: s.server_id;
						return sId === editingServerId ? normalizedServer : s;
					})
				);
			} else {
				setServers([...servers, normalizedServer]);
			}
			setServerForm({
				exchange_id: '',
				server_name: '',
				server_cost: '',
				capacity: '',
			});
			setEditingServerId(null);
			setShowServerModal(false);
		} catch (error) {
			console.error('Error saving server:', error);
			alert(error instanceof Error ? error.message : 'Failed to save server');
		}
	};

	const handleDeleteServer = async (id: number | string | undefined) => {
		if (!id) {
			alert('Cannot delete server: Invalid ID');
			return;
		}
		if (confirm('Are you sure you want to delete this server?')) {
			try {
				const serverId = typeof id === 'string' ? parseInt(id, 10) : id;
				if (isNaN(serverId)) throw new Error('Invalid server ID');
				const response = await fetch(`${API_BASE_URL}/servers/${serverId}`, {
					method: 'DELETE',
				});
				if (!response.ok) {
					throw new Error(`Failed to delete server: ${response.statusText}`);
				}
				setServers(
					servers.filter((s) => {
						const sId =
							typeof s.server_id === 'string'
								? parseInt(s.server_id, 10)
								: s.server_id;
						return sId !== serverId;
					})
				);
			} catch (error) {
				console.error('Error deleting server:', error);
				alert(
					error instanceof Error ? error.message : 'Failed to delete server'
				);
			}
		}
	};

	const handleCodeFormChange = (
		field: keyof typeof codeForm,
		value: string
	) => {
		setCodeForm((prev) => ({ ...prev, [field]: value }));
	};

	const openCodeModal = (code?: Code) => {
		if (code) {
			setCodeForm({ code: code.code, server: code.server || '' });
			setEditingCodeId(code.id);
		} else {
			setCodeForm({ code: '', server: '' });
			setEditingCodeId(null);
		}
		setShowCodeModal(true);
	};

	const handleSaveCode = () => {
		if (!codeForm.code.trim()) {
			alert('Code is required');
			return;
		}
		if (editingCodeId) {
			setCodes(
				codes.map((c) =>
					c.id === editingCodeId
						? { ...c, code: codeForm.code.trim(), server: codeForm.server }
						: c
				)
			);
		} else {
			setCodes([
				...codes,
				{
					id: Date.now().toString(),
					code: codeForm.code.trim(),
					server: codeForm.server,
				},
			]);
		}
		setCodeForm({ code: '', server: '' });
		setEditingCodeId(null);
		setShowCodeModal(false);
	};

	const handleDeleteCode = (id: string) => {
		if (confirm('Are you sure?')) {
			setCodes(codes.filter((c) => c.id !== id));
		}
	};

	const handleExchangeFormChange = (
		field: keyof typeof exchangeForm,
		value: string
	) => {
		setExchangeForm((prev) => ({ ...prev, [field]: value }));
	};

	const openExchangeModal = (exchange?: Exchange) => {
		if (exchange) {
			setExchangeForm({ name: exchange.name });
			setEditingExchangeId(exchange.id);
		} else {
			setExchangeForm({ name: '' });
			setEditingExchangeId(null);
		}
		setShowExchangeModal(true);
	};

	const handleSaveExchange = () => {
		if (!exchangeForm.name.trim()) {
			alert('Exchange name is required');
			return;
		}
		if (editingExchangeId) {
			setExchanges(
				exchanges.map((ex) =>
					ex.id === editingExchangeId
						? { ...ex, name: exchangeForm.name.trim() }
						: ex
				)
			);
		} else {
			setExchanges([
				...exchanges,
				{ id: Date.now().toString(), name: exchangeForm.name.trim() },
			]);
		}
		setExchangeForm({ name: '' });
		setEditingExchangeId(null);
		setShowExchangeModal(false);
	};

	const handleDeleteExchange = (id: string) => {
		if (confirm('Are you sure?')) {
			setExchanges(exchanges.filter((e) => e.id !== id));
		}
	};

	const handleUserFormChange = (
		field: keyof typeof userForm,
		value: string
	) => {
		setUserForm((prev) => ({ ...prev, [field]: value }));
	};

	const openUserModal = (user?: UserEntry) => {
		if (user) {
			setUserForm({
				name: user.name,
				userId: user.userId,
				employeeName: user.employeeName,
				clientCode: user.clientCode || '',
			});
			setEditingUserId(user.id);
		} else {
			setUserForm({
				name: '',
				userId: '',
				employeeName: '',
				clientCode: '',
			});
			setEditingUserId(null);
		}
		setShowUserModal(true);
	};

	const handleSaveUser = () => {
		if (
			!userForm.name.trim() ||
			!userForm.userId.trim() ||
			!userForm.employeeName.trim()
		) {
			alert('All fields are required');
			return;
		}
		if (editingUserId) {
			setUsers(
				users.map((u) =>
					u.id === editingUserId
						? {
								...u,
								name: userForm.name.trim(),
								userId: userForm.userId.trim(),
								employeeName: userForm.employeeName,
								clientCode: userForm.clientCode,
						  }
						: u
				)
			);
		} else {
			setUsers([
				...users,
				{
					id: Date.now().toString(),
					name: userForm.name.trim(),
					userId: userForm.userId.trim(),
					employeeName: userForm.employeeName,
					clientCode: userForm.clientCode,
				},
			]);
		}
		setUserForm({
			name: '',
			userId: '',
			employeeName: '',
			clientCode: '',
		});
		setEditingUserId(null);
		setShowUserModal(false);
	};

	const handleDeleteUser = (id: string) => {
		if (confirm('Are you sure?')) {
			setUsers(users.filter((u) => u.id !== id));
		}
	};

	const handleStrategySave = () => {
		if (!strategyForm.name.trim()) {
			alert('Strategy name is required');
			return;
		}
		if (editingStrategyId) {
			setStrategies(
				strategies.map((s) =>
					s.id === editingStrategyId
						? { ...s, name: strategyForm.name.trim() }
						: s
				)
			);
		} else {
			setStrategies([
				...strategies,
				{ id: Date.now().toString(), name: strategyForm.name.trim() },
			]);
		}
		setStrategyForm({ name: '' });
		setEditingStrategyId(null);
		setShowStrategyModal(false);
	};

	const handleStrategyDelete = (id: string) => {
		if (confirm('Are you sure?')) {
			setStrategies(strategies.filter((s) => s.id !== id));
		}
	};

	const handleStrategyTypeSave = () => {
		if (!strategyTypeForm.name.trim()) {
			alert('Strategy type name is required');
			return;
		}
		if (editingStrategyTypeId) {
			setStrategyTypes(
				strategyTypes.map((st) =>
					st.id === editingStrategyTypeId
						? { ...st, name: strategyTypeForm.name.trim() }
						: st
				)
			);
		} else {
			setStrategyTypes([
				...strategyTypes,
				{ id: Date.now().toString(), name: strategyTypeForm.name.trim() },
			]);
		}
		setStrategyTypeForm({ name: '' });
		setEditingStrategyTypeId(null);
		setShowStrategyTypeModal(false);
	};

	const handleStrategyTypeDelete = (id: string) => {
		if (confirm('Are you sure?')) {
			setStrategyTypes(strategyTypes.filter((st) => st.id !== id));
		}
	};

	const handleTagSave = () => {
		if (!tagForm.value.trim()) {
			alert('Tag value is required');
			return;
		}
		if (editingTagId) {
			setTags(
				tags.map((t) =>
					t.id === editingTagId
						? { ...t, value: tagForm.value.trim(), color: tagForm.color }
						: t
				)
			);
		} else {
			setTags([
				...tags,
				{
					id: Date.now().toString(),
					value: tagForm.value.trim(),
					color: tagForm.color,
				},
			]);
		}
		setTagForm({ value: '', color: '#3B82F6' });
		setEditingTagId(null);
		setShowTagModal(false);
	};

	const handleTagDelete = (id: string) => {
		if (confirm('Are you sure?')) {
			setTags(tags.filter((t) => t.id !== id));
		}
	};

	return (
		<div className='p-4 bg-gray-50 min-h-screen'>
			<div className='mb-6 flex items-center justify-between'>
				<div className='flex items-center gap-2'>
					<div className='p-1.5 bg-black rounded-lg'>
						<BarChart className='w-5 h-5 text-white' />
					</div>
					<h1 className='text-2xl font-bold text-black'>
						New Trading Settings
					</h1>
				</div>
			</div>

			<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
				<SettingsSectionCard
					title='Brokers'
					icon={Server}
					count={brokers.length}
					addButtonLabel='Add Broker'
					onAdd={() => openBrokerModal()}
					isLoading={loadingBrokers}
					error={brokerError}
					loadingLabel='Loading brokers...'
				>
					{brokers.length > 0 ? (
						brokers.map((broker) => (
							<div
								key={broker.broker_id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center gap-2 flex-1'>
									<span className='font-medium text-gray-900'>
										{broker.name}
										{broker.margin_rate && (
											<span className='text-gray-600 text-xs ml-2'>
												(
												{(typeof broker.margin_rate === 'string'
													? parseFloat(broker.margin_rate)
													: broker.margin_rate) * 100}
												%)
											</span>
										)}
									</span>
								</div>
								<div className='flex gap-1'>
									<button
										onClick={() => handlePreviewBroker(broker)}
										className='p-1 text-gray-600 hover:bg-gray-100 rounded'
										title='Preview'
									>
										<Eye className='w-3 h-3' />
									</button>
									<button
										onClick={() => openBrokerModal(broker)}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
										title='Edit'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => {
											if (!broker.broker_id) {
												alert('Cannot delete broker: ID is missing');
												return;
											}
											handleDeleteBroker(broker.broker_id);
										}}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
										title='Delete'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No brokers configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Servers'
					icon={Server}
					count={servers.length}
					addButtonLabel='Add Server'
					onAdd={() => openServerModal()}
					isLoading={loadingServers}
					error={serverError}
					loadingLabel='Loading servers...'
				>
					{servers.length > 0 ? (
						servers.map((server) => {
							const exchange = exchanges.find(
								(e) => e.id === server.exchange_id.toString()
							);
							return (
								<div
									key={server.server_id}
									className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
								>
									<div className='flex items-center gap-2 flex-1'>
										<span className='font-medium text-gray-900'>
											{server.server_name}
											{exchange && (
												<span className='text-gray-600 text-xs ml-2'>
													({exchange.name})
												</span>
											)}
											{server.server_cost && (
												<span className='text-gray-500 text-xs ml-2'>
													₹
													{typeof server.server_cost === 'string'
														? parseFloat(server.server_cost)
														: server.server_cost}
												</span>
											)}
										</span>
									</div>
									<div className='flex gap-1'>
										<button
											onClick={() => openServerModal(server)}
											className='p-1 text-blue-600 hover:bg-blue-100 rounded'
											title='Edit'
										>
											<Edit className='w-3 h-3' />
										</button>
										<button
											onClick={() => handleDeleteServer(server.server_id)}
											className='p-1 text-red-600 hover:bg-red-100 rounded'
											title='Delete'
										>
											<Trash2 className='w-3 h-3' />
										</button>
									</div>
								</div>
							);
						})
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No servers configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Client Code'
					icon={MapPin}
					count={codes.length}
					addButtonLabel='Add Client Code'
					onAdd={() => openCodeModal()}
				>
					{codes.length > 0 ? (
						codes.map((code) => (
							<div
								key={code.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center gap-2 flex-1'>
									<span className='font-medium text-gray-900'>{code.code}</span>
								</div>
								<div className='flex gap-1'>
									<button
										onClick={() => openCodeModal(code)}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
										title='Edit'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleDeleteCode(code.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
										title='Delete'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No codes configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Exchange'
					icon={Building2}
					count={exchanges.length}
					addButtonLabel='Add Exchange'
					onAdd={() => openExchangeModal()}
				>
					{exchanges.length > 0 ? (
						exchanges.map((exchange) => (
							<div
								key={exchange.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center gap-2 flex-1'>
									<span className='font-medium text-gray-900'>
										{exchange.name}
									</span>
								</div>
								<div className='flex gap-1'>
									<button
										onClick={() => openExchangeModal(exchange)}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
										title='Edit'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleDeleteExchange(exchange.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
										title='Delete'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No exchanges configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='User'
					icon={User}
					count={users.length}
					addButtonLabel='Add User'
					onAdd={() => openUserModal()}
				>
					{users.length > 0 ? (
						users.map((user) => (
							<div
								key={user.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center gap-2 flex-1'>
									<div>
										<span className='font-medium text-gray-900 block'>
											{user.name}
										</span>
										<span className='text-gray-600 text-[10px]'>
											{user.userId} - {user.employeeName}
										</span>
									</div>
								</div>
								<div className='flex gap-1'>
									<button
										onClick={() => openUserModal(user)}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
										title='Edit'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleDeleteUser(user.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
										title='Delete'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No users configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Strategy'
					icon={Target}
					count={strategies.length}
					addButtonLabel='Add Strategy'
					onAdd={() => {
						setStrategyForm({ name: '' });
						setEditingStrategyId(null);
						setShowStrategyModal(true);
					}}
				>
					{strategies.length > 0 ? (
						strategies.map((strategy) => (
							<div
								key={strategy.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<span className='font-medium text-gray-900'>
									{strategy.name}
								</span>
								<div className='flex gap-1'>
									<button
										onClick={() => {
											setStrategyForm({ name: strategy.name });
											setEditingStrategyId(strategy.id);
											setShowStrategyModal(true);
										}}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleStrategyDelete(strategy.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No strategies configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Strategy Type'
					icon={Target}
					count={strategyTypes.length}
					addButtonLabel='Add Strategy Type'
					onAdd={() => {
						setStrategyTypeForm({ name: '' });
						setEditingStrategyTypeId(null);
						setShowStrategyTypeModal(true);
					}}
				>
					{strategyTypes.length > 0 ? (
						strategyTypes.map((st) => (
							<div
								key={st.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<span className='font-medium text-gray-900'>{st.name}</span>
								<div className='flex gap-1'>
									<button
										onClick={() => {
											setStrategyTypeForm({ name: st.name });
											setEditingStrategyTypeId(st.id);
											setShowStrategyTypeModal(true);
										}}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleStrategyTypeDelete(st.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No strategy types configured yet
						</div>
					)}
				</SettingsSectionCard>

				<SettingsSectionCard
					title='Tags'
					icon={Tag}
					count={tags.length}
					addButtonLabel='Add Tag'
					onAdd={() => {
						setTagForm({ value: '', color: '#3B82F6' });
						setEditingTagId(null);
						setShowTagModal(true);
					}}
				>
					{tags.length > 0 ? (
						tags.map((tag) => (
							<div
								key={tag.id}
								className='flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center gap-2'>
									<div
										className='w-3 h-3 rounded-full border border-gray-300'
										style={{ backgroundColor: tag.color }}
									/>
									<span className='font-medium text-gray-900'>{tag.value}</span>
								</div>
								<div className='flex gap-1'>
									<button
										onClick={() => {
											setTagForm({ value: tag.value, color: tag.color });
											setEditingTagId(tag.id);
											setShowTagModal(true);
										}}
										className='p-1 text-blue-600 hover:bg-blue-100 rounded'
									>
										<Edit className='w-3 h-3' />
									</button>
									<button
										onClick={() => handleTagDelete(tag.id)}
										className='p-1 text-red-600 hover:bg-red-100 rounded'
									>
										<Trash2 className='w-3 h-3' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-6 text-gray-500 text-xs'>
							No tags configured yet
						</div>
					)}
				</SettingsSectionCard>
			</div>

			{showBrokerModal && (
				<BrokerModal
					form={brokerForm}
					editingId={editingBrokerId}
					onFormChange={handleBrokerFormChange}
					onSave={handleSaveBroker}
					onClose={closeBrokerModal}
				/>
			)}

			{showPreviewModal && previewBroker && (
				<BrokerPreviewModal
					broker={previewBroker}
					onClose={() => setShowPreviewModal(false)}
				/>
			)}

			{showServerModal && (
				<ServerModal
					form={serverForm}
					editingId={editingServerId}
					exchanges={exchanges}
					onFormChange={handleServerFormChange}
					onSave={handleSaveServer}
					onClose={closeServerModal}
				/>
			)}

			{showCodeModal && (
				<CodeModal
					form={codeForm}
					editingId={editingCodeId}
					servers={servers}
					exchanges={exchanges}
					onFormChange={handleCodeFormChange}
					onSave={handleSaveCode}
					onClose={() => {
						setShowCodeModal(false);
						setEditingCodeId(null);
					}}
				/>
			)}

			{showExchangeModal && (
				<ExchangeModal
					form={exchangeForm}
					editingId={editingExchangeId}
					onFormChange={handleExchangeFormChange}
					onSave={handleSaveExchange}
					onClose={() => {
						setShowExchangeModal(false);
						setEditingExchangeId(null);
					}}
				/>
			)}

			{showUserModal && (
				<UserModal
					form={userForm}
					editingId={editingUserId}
					employees={dummyEmployees}
					codes={codes}
					onFormChange={handleUserFormChange}
					onSave={handleSaveUser}
					onClose={() => {
						setShowUserModal(false);
						setEditingUserId(null);
					}}
				/>
			)}

			{showStrategyModal && (
				<StrategyModal
					value={strategyForm.name}
					editingId={editingStrategyId}
					onChange={(v) => setStrategyForm({ name: v })}
					onSave={handleStrategySave}
					onClose={() => {
						setShowStrategyModal(false);
						setEditingStrategyId(null);
					}}
				/>
			)}

			{showStrategyTypeModal && (
				<StrategyTypeModal
					value={strategyTypeForm.name}
					editingId={editingStrategyTypeId}
					onChange={(v) => setStrategyTypeForm({ name: v })}
					onSave={handleStrategyTypeSave}
					onClose={() => {
						setShowStrategyTypeModal(false);
						setEditingStrategyTypeId(null);
					}}
				/>
			)}

			{showTagModal && (
				<TagModal
					form={tagForm}
					editingId={editingTagId}
					onFormChange={(field, value) =>
						setTagForm((prev) => ({ ...prev, [field]: value }))
					}
					onSave={handleTagSave}
					onClose={() => {
						setShowTagModal(false);
						setEditingTagId(null);
					}}
				/>
			)}
		</div>
	);
};

export default TradingNewSettings;
