import { useState, useMemo, useEffect } from 'react';
import {
	Building2,
	Server,
	MapPin,
	User,
	Plus,
	X,
	Edit2,
	Trash2,
	Tag,
	MoreVertical,
	Users,
	Unlink,
	Loader2,
} from 'lucide-react';
import BrokerHistoryModal from './BrokerHistoryModal';
import EntityHistoryModal from './EntityHistoryModal';
import api from '../services/api';

function CombinationsTreeView({
	entityMappings,
	brokers,
	exchanges,
	servers,
	serverIps,
	dealers,
	onEdit,
	onDelete,
	onAddBroker,
	onEditBroker,
	onDeleteBroker,
	onAddServer,
	onEditServer,
	onDeleteServer,
	onAddClientCode,
	onEditClientCode,
	onDeleteClientCode,
	onAddUser,
	onEditDealer,
	onDeleteDealer,
	onEditMapping,
	loadingBrokers,
	brokerError,
	loadingServers,
	serverError,
	loadingServerIps,
	serverIpError,
	loadingDealers,
	dealerError,
	loadingMappings,
	mappingError,
}) {
	// Selection state
	const [selectedBrokerId, setSelectedBrokerId] = useState(null);
	const [selectedServerId, setSelectedServerId] = useState(null);
	const [selectedClientCodeId, setSelectedClientCodeId] = useState(null);

	// Modal states
	const [showBrokerModal, setShowBrokerModal] = useState(false);
	const [showServerModal, setShowServerModal] = useState(false);
	const [showClientCodeModal, setShowClientCodeModal] = useState(false);
	const [showUserModal, setShowUserModal] = useState(false);
	const [showBrokerHistoryModal, setShowBrokerHistoryModal] = useState(false);
	const [selectedBrokerForHistory, setSelectedBrokerForHistory] =
		useState(null);
	const [showServerHistoryModal, setShowServerHistoryModal] = useState(false);
	const [selectedServerForHistory, setSelectedServerForHistory] =
		useState(null);
	const [showClientCodeHistoryModal, setShowClientCodeHistoryModal] =
		useState(false);
	const [selectedClientCodeForHistory, setSelectedClientCodeForHistory] =
		useState(null);
	const [showUserHistoryModal, setShowUserHistoryModal] = useState(false);
	const [selectedUserForHistory, setSelectedUserForHistory] = useState(null);

	// Edit state for brokers
	const [editingBrokerId, setEditingBrokerId] = useState(null);
	const [originalBrokerData, setOriginalBrokerData] = useState(null);
	// Edit state for servers
	const [editingServerId, setEditingServerId] = useState(null);
	const [originalServerData, setOriginalServerData] = useState(null);
	// Edit state for client codes
	const [editingClientCodeId, setEditingClientCodeId] = useState(null);
	const [originalClientCodeData, setOriginalClientCodeData] = useState(null);
	// Edit state for users/dealers
	const [editingUserId, setEditingUserId] = useState(null);
	const [originalUserData, setOriginalUserData] = useState(null);

	// Form states
	const [brokerForm, setBrokerForm] = useState({
		name: '',
		marginRate: '',
		interestRate: '',
		brokerSharing: '',
	});
	const [serverForm, setServerForm] = useState({
		name: '',
		code: '',
		serverRent: '',
		exchange: '',
		lineCharge: '',
		rackCharge: '',
	});
	const [clientCodeForm, setClientCodeForm] = useState({
		name: '',
		code: '',
		nismCertNumber: '',
		nismCertFileName: '',
		file: null, // Store the actual file object
	});
	const [userForm, setUserForm] = useState({
		name: '',
		code: '',
		employeeId: '', // For linking to HRMS employee
	});

	// Employee state
	const [employees, setEmployees] = useState([]);
	const [loadingEmployees, setLoadingEmployees] = useState(false);
	const [employeeError, setEmployeeError] = useState(null);

	// Assigned-employees overview popup
	const [showAssignedPopup, setShowAssignedPopup] = useState(false);
	const [unlinkingDealerId, setUnlinkingDealerId] = useState(null);
	const [confirmUnlinkId, setConfirmUnlinkId] = useState(null);

	// Fetch employees from HRMS API
	useEffect(() => {
		const fetchEmployees = async () => {
			setLoadingEmployees(true);
			setEmployeeError(null);
			try {
				const response = await api.get('/employees');
				console.log('Employees API response:', response);
				console.log('Employees data:', response.data);
				console.log('Is array?', Array.isArray(response.data));
				const employeesData = Array.isArray(response.data) ? response.data : [];
				console.log('etting employees:', employeesData);
				setEmployees(employeesData);
				console.log('Employees state should be updated');
			} catch (err) {
				console.error('Failed to fetch employees:', err);
				setEmployeeError(
					err.response?.data?.message || 'Failed to fetch employees'
				);
				setEmployees([]);
			} finally {
				setLoadingEmployees(false);
			}
		};
		fetchEmployees();
	}, []);

	// Helper to store/retrieve authorized trading emails (localStorage for demo)
	const getAuthorizedTradingEmails = () => {
		try {
			const stored = localStorage.getItem('authorizedTradingEmails');
			return stored ? JSON.parse(stored) : [];
		} catch {
			return [];
		}
	};

	const addAuthorizedTradingEmail = (email) => {
		if (!email) return;
		const current = getAuthorizedTradingEmails();
		if (!current.includes(email)) {
			current.push(email);
			localStorage.setItem('authorizedTradingEmails', JSON.stringify(current));
		}
	};

	// Strategies, Instruments, Tags state
	const [strategies, setStrategies] = useState([]);
	const [instruments, setInstruments] = useState([]);
	const [tags, setTags] = useState([]);
	const [loadingStrategies, setLoadingStrategies] = useState(false);
	const [loadingInstruments, setLoadingInstruments] = useState(false);
	const [loadingTags, setLoadingTags] = useState(false);
	const [strategyError, setStrategyError] = useState(null);
	const [instrumentError, setInstrumentError] = useState(null);
	const [tagError, setTagError] = useState(null);
	const [showStrategyModal, setShowStrategyModal] = useState(false);
	const [showInstrumentModal, setShowInstrumentModal] = useState(false);
	const [showTagModal, setShowTagModal] = useState(false);
	const [editingStrategyId, setEditingStrategyId] = useState(null);
	const [editingInstrumentId, setEditingInstrumentId] = useState(null);
	const [editingTagId, setEditingTagId] = useState(null);
	const [strategyForm, setStrategyForm] = useState({ strategy_name: '' });
	const [instrumentForm, setInstrumentForm] = useState({ instrument_name: '' });
	const [tagForm, setTagForm] = useState({ tag_name: '' });

	// Strategy Types and Exchanges state
	const [strategyTypes, setStrategyTypes] = useState([]);
	const [exchangesList, setExchangesList] = useState([]);
	const [loadingStrategyTypes, setLoadingStrategyTypes] = useState(false);
	const [loadingExchanges, setLoadingExchanges] = useState(false);
	const [strategyTypeError, setStrategyTypeError] = useState(null);
	const [exchangeError, setExchangeError] = useState(null);
	const [showStrategyTypeModal, setShowStrategyTypeModal] = useState(false);
	const [showExchangeModal, setShowExchangeModal] = useState(false);
	const [editingStrategyTypeId, setEditingStrategyTypeId] = useState(null);
	const [editingExchangeId, setEditingExchangeId] = useState(null);
	const [strategyTypeForm, setStrategyTypeForm] = useState({
		strategytype_name: '',
	});
	const [exchangeForm, setExchangeForm] = useState({ exchange_name: '' });

	const API_BASE_URL =
		'https://microservice.bullscatch.com/api/data/broker_hierarchy';

	// Fetch Strategies
	useEffect(() => {
		const fetchStrategies = async () => {
			try {
				setLoadingStrategies(true);
				setStrategyError(null);
				const response = await fetch(`${API_BASE_URL}/strategies`);
				if (!response.ok) {
					throw new Error(`Failed to fetch strategies: ${response.statusText}`);
				}
				const data = await response.json();
				const strategiesData = Array.isArray(data) ? data : data.data || [];
				setStrategies(strategiesData);
			} catch (error) {
				console.error('Error fetching strategies:', error);
				setStrategyError(
					error instanceof Error ? error.message : 'Failed to fetch strategies'
				);
			} finally {
				setLoadingStrategies(false);
			}
		};
		fetchStrategies();
	}, []);

	// Fetch Instruments
	useEffect(() => {
		const fetchInstruments = async () => {
			try {
				setLoadingInstruments(true);
				setInstrumentError(null);
				const response = await fetch(`${API_BASE_URL}/instruments`);
				if (!response.ok) {
					throw new Error(
						`Failed to fetch instruments: ${response.statusText}`
					);
				}
				const data = await response.json();
				const instrumentsData = Array.isArray(data) ? data : data.data || [];
				setInstruments(instrumentsData);
			} catch (error) {
				console.error('Error fetching instruments:', error);
				setInstrumentError(
					error instanceof Error ? error.message : 'Failed to fetch instruments'
				);
			} finally {
				setLoadingInstruments(false);
			}
		};
		fetchInstruments();
	}, []);

	// Fetch Tags
	useEffect(() => {
		const fetchTags = async () => {
			try {
				setLoadingTags(true);
				setTagError(null);
				const response = await fetch(
					`${API_BASE_URL}/tags?skip=0&limit=100`
				);
				if (!response.ok) {
					throw new Error(`Failed to fetch tags: ${response.statusText}`);
				}
				const data = await response.json();
				const tagsData = Array.isArray(data) ? data : data.data || [];
				setTags(tagsData);
			} catch (error) {
				console.error('Error fetching tags:', error);
				setTagError(
					error instanceof Error ? error.message : 'Failed to fetch tags'
				);
			} finally {
				setLoadingTags(false);
			}
		};
		fetchTags();
	}, []);

	// Strategy handlers
	const handleSaveStrategy = async () => {
		if (!strategyForm.strategy_name.trim()) {
			alert('Strategy name is required');
			return;
		}
		try {
			const url = editingStrategyId
				? `${API_BASE_URL}/strategies/${editingStrategyId}`
				: `${API_BASE_URL}/strategies`;
			const method = editingStrategyId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					strategy_name: strategyForm.strategy_name.trim(),
				}),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingStrategyId ? 'update' : 'create'} strategy: ${
						response.statusText
					}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/strategies`);
			const data = await fetchResponse.json();
			setStrategies(Array.isArray(data) ? data : data.data || []);
			setStrategyForm({ strategy_name: '' });
			setEditingStrategyId(null);
			setShowStrategyModal(false);
		} catch (error) {
			console.error('Error saving strategy:', error);
			alert(
				error instanceof Error
					? error.message
					: `Failed to ${editingStrategyId ? 'update' : 'create'} strategy`
			);
		}
	};

	const handleDeleteStrategy = async (id) => {
		if (!confirm('Are you sure you want to delete this strategy?')) return;
		try {
			const response = await fetch(`${API_BASE_URL}/strategies/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Failed to delete strategy: ${response.statusText}`);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/strategies`);
			const data = await fetchResponse.json();
			setStrategies(Array.isArray(data) ? data : data.data || []);
		} catch (error) {
			console.error('Error deleting strategy:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to delete strategy'
			);
		}
	};

	const openStrategyModal = (strategy = null) => {
		if (strategy) {
			setStrategyForm({
				strategy_name: strategy.strategy_name || strategy.name || '',
			});
			setEditingStrategyId(strategy.id || strategy.strategy_id);
		} else {
			setStrategyForm({ strategy_name: '' });
			setEditingStrategyId(null);
		}
		setShowStrategyModal(true);
	};

	// Instrument handlers
	const handleSaveInstrument = async () => {
		if (!instrumentForm.instrument_name.trim()) {
			alert('Instrument name is required');
			return;
		}
		try {
			const url = editingInstrumentId
				? `${API_BASE_URL}/instruments/${editingInstrumentId}`
				: `${API_BASE_URL}/instruments`;
			const method = editingInstrumentId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					instrument_name: instrumentForm.instrument_name.trim(),
				}),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingInstrumentId ? 'update' : 'create'} instrument: ${
						response.statusText
					}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/instruments`);
			const data = await fetchResponse.json();
			setInstruments(Array.isArray(data) ? data : data.data || []);
			setInstrumentForm({ instrument_name: '' });
			setEditingInstrumentId(null);
			setShowInstrumentModal(false);
		} catch (error) {
			console.error('Error saving instrument:', error);
			alert(
				error instanceof Error
					? error.message
					: `Failed to ${editingInstrumentId ? 'update' : 'create'} instrument`
			);
		}
	};

	const handleDeleteInstrument = async (id) => {
		if (!confirm('Are you sure you want to delete this instrument?')) return;
		try {
			const response = await fetch(`${API_BASE_URL}/instruments/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Failed to delete instrument: ${response.statusText}`);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/instruments`);
			const data = await fetchResponse.json();
			setInstruments(Array.isArray(data) ? data : data.data || []);
		} catch (error) {
			console.error('Error deleting instrument:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to delete instrument'
			);
		}
	};

	const openInstrumentModal = (instrument = null) => {
		if (instrument) {
			setInstrumentForm({
				instrument_name: instrument.instrument_name || instrument.name || '',
			});
			setEditingInstrumentId(instrument.id || instrument.instrument_id);
		} else {
			setInstrumentForm({ instrument_name: '' });
			setEditingInstrumentId(null);
		}
		setShowInstrumentModal(true);
	};

	// Tag handlers
	const handleSaveTag = async () => {
		if (!tagForm.tag_name.trim()) {
			alert('Tag name is required');
			return;
		}
		try {
			const url = editingTagId
				? `${API_BASE_URL}/tags/${editingTagId}`
				: `${API_BASE_URL}/tags`;
			const method = editingTagId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ tag_name: tagForm.tag_name.trim() }),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingTagId ? 'update' : 'create'} tag: ${
						response.statusText
					}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/tags`);
			const data = await fetchResponse.json();
			setTags(Array.isArray(data) ? data : data.data || []);
			setTagForm({ tag_name: '' });
			setEditingTagId(null);
			setShowTagModal(false);
		} catch (error) {
			console.error('Error saving tag:', error);
			alert(
				error instanceof Error
					? error.message
					: `Failed to ${editingTagId ? 'update' : 'create'} tag`
			);
		}
	};

	const handleDeleteTag = async (id) => {
		if (!confirm('Are you sure you want to delete this tag?')) return;
		try {
			const response = await fetch(`${API_BASE_URL}/tags/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Failed to delete tag: ${response.statusText}`);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/tags`);
			const data = await fetchResponse.json();
			setTags(Array.isArray(data) ? data : data.data || []);
		} catch (error) {
			console.error('Error deleting tag:', error);
			alert(error instanceof Error ? error.message : 'Failed to delete tag');
		}
	};

	const openTagModal = (tag = null) => {
		if (tag) {
			setTagForm({ tag_name: tag.tag_name || tag.name || '' });
			setEditingTagId(tag.id || tag.tag_id);
		} else {
			setTagForm({ tag_name: '' });
			setEditingTagId(null);
		}
		setShowTagModal(true);
	};

	// Fetch Strategy Types
	useEffect(() => {
		const fetchStrategyTypes = async () => {
			try {
				setLoadingStrategyTypes(true);
				setStrategyTypeError(null);
				const response = await fetch(`${API_BASE_URL}/strategy-types`);
				if (!response.ok) {
					throw new Error(
						`Failed to fetch strategy types: ${response.statusText}`
					);
				}
				const data = await response.json();
				const strategyTypesData = Array.isArray(data) ? data : data.data || [];
				setStrategyTypes(strategyTypesData);
			} catch (error) {
				console.error('Error fetching strategy types:', error);
				setStrategyTypeError(
					error instanceof Error
						? error.message
						: 'Failed to fetch strategy types'
				);
			} finally {
				setLoadingStrategyTypes(false);
			}
		};
		fetchStrategyTypes();
	}, []);

	// Fetch Exchanges
	useEffect(() => {
		const fetchExchanges = async () => {
			try {
				setLoadingExchanges(true);
				setExchangeError(null);
				const response = await fetch(`${API_BASE_URL}/exchanges`);
				if (!response.ok) {
					throw new Error(`Failed to fetch exchanges: ${response.statusText}`);
				}
				const data = await response.json();
				const exchangesData = Array.isArray(data) ? data : data.data || [];
				setExchangesList(exchangesData);
			} catch (error) {
				console.error('Error fetching exchanges:', error);
				setExchangeError(
					error instanceof Error ? error.message : 'Failed to fetch exchanges'
				);
			} finally {
				setLoadingExchanges(false);
			}
		};
		fetchExchanges();
	}, []);

	// Strategy Type handlers
	const handleSaveStrategyType = async () => {
		if (!strategyTypeForm.strategytype_name.trim()) {
			alert('Strategy type name is required');
			return;
		}
		try {
			const url = editingStrategyTypeId
				? `${API_BASE_URL}/strategy-types/${editingStrategyTypeId}`
				: `${API_BASE_URL}/strategy-types`;
			const method = editingStrategyTypeId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					strategytype_name: strategyTypeForm.strategytype_name.trim(),
				}),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${
						editingStrategyTypeId ? 'update' : 'create'
					} strategy type: ${response.statusText}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/strategy-types`);
			const data = await fetchResponse.json();
			setStrategyTypes(Array.isArray(data) ? data : data.data || []);
			setStrategyTypeForm({ strategytype_name: '' });
			setEditingStrategyTypeId(null);
			setShowStrategyTypeModal(false);
		} catch (error) {
			console.error('Error saving strategy type:', error);
			alert(
				error instanceof Error
					? error.message
					: `Failed to ${
							editingStrategyTypeId ? 'update' : 'create'
					  } strategy type`
			);
		}
	};

	const handleDeleteStrategyType = async (id) => {
		if (!confirm('Are you sure you want to delete this strategy type?')) return;
		try {
			const response = await fetch(`${API_BASE_URL}/strategy-types/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(
					`Failed to delete strategy type: ${response.statusText}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/strategy-types`);
			const data = await fetchResponse.json();
			setStrategyTypes(Array.isArray(data) ? data : data.data || []);
		} catch (error) {
			console.error('Error deleting strategy type:', error);
			alert(
				error instanceof Error
					? error.message
					: 'Failed to delete strategy type'
			);
		}
	};

	const openStrategyTypeModal = (strategyType = null) => {
		if (strategyType) {
			setStrategyTypeForm({
				strategytype_name:
					strategyType.strategytype_name || strategyType.name || '',
			});
			setEditingStrategyTypeId(
				strategyType.id || strategyType.strategy_type_id
			);
		} else {
			setStrategyTypeForm({ strategytype_name: '' });
			setEditingStrategyTypeId(null);
		}
		setShowStrategyTypeModal(true);
	};

	// Exchange handlers
	const handleSaveExchange = async () => {
		if (!exchangeForm.exchange_name.trim()) {
			alert('Exchange name is required');
			return;
		}
		try {
			const url = editingExchangeId
				? `${API_BASE_URL}/exchanges/${editingExchangeId}`
				: `${API_BASE_URL}/exchanges`;
			const method = editingExchangeId ? 'PUT' : 'POST';
			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					exchange_name: exchangeForm.exchange_name.trim(),
				}),
			});
			if (!response.ok) {
				throw new Error(
					`Failed to ${editingExchangeId ? 'update' : 'create'} exchange: ${
						response.statusText
					}`
				);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/exchanges`);
			const data = await fetchResponse.json();
			setExchangesList(Array.isArray(data) ? data : data.data || []);
			setExchangeForm({ exchange_name: '' });
			setEditingExchangeId(null);
			setShowExchangeModal(false);
		} catch (error) {
			console.error('Error saving exchange:', error);
			alert(
				error instanceof Error
					? error.message
					: `Failed to ${editingExchangeId ? 'update' : 'create'} exchange`
			);
		}
	};

	const handleDeleteExchange = async (id) => {
		if (!confirm('Are you sure you want to delete this exchange?')) return;
		try {
			const response = await fetch(`${API_BASE_URL}/exchanges/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Failed to delete exchange: ${response.statusText}`);
			}
			const fetchResponse = await fetch(`${API_BASE_URL}/exchanges`);
			const data = await fetchResponse.json();
			setExchangesList(Array.isArray(data) ? data : data.data || []);
		} catch (error) {
			console.error('Error deleting exchange:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to delete exchange'
			);
		}
	};

	const openExchangeModal = (exchange = null) => {
		if (exchange) {
			setExchangeForm({
				exchange_name: exchange.exchange_name || exchange.name || '',
			});
			setEditingExchangeId(exchange.id || exchange.exchange_id);
		} else {
			setExchangeForm({ exchange_name: '' });
			setEditingExchangeId(null);
		}
		setShowExchangeModal(true);
	};

	const brokerMap = useMemo(
		() => new Map(brokers.map((b) => [b.id, b])),
		[brokers]
	);
	const serverMap = useMemo(
		() => new Map(servers.map((s) => [s.id, s])),
		[servers]
	);
	const ipMap = useMemo(
		() => new Map(serverIps.map((ip) => [ip.id, ip])),
		[serverIps]
	);
	const dealerMap = useMemo(
		() => new Map(dealers.map((d) => [d.id, d])),
		[dealers]
	);

	// Build hierarchy data
	const hierarchyData = useMemo(() => {
		const grouped = {};
		entityMappings.forEach((mapping) => {
			const broker = brokerMap.get(mapping.brokerId);
			const server = serverMap.get(mapping.serverId);
			const clientCode = ipMap.get(mapping.serverIpId);
			const dealer = dealerMap.get(mapping.dealerId);
			if (!broker || !server || !clientCode || !dealer) return;

			if (!grouped[broker.id]) grouped[broker.id] = { broker, servers: {} };
			if (!grouped[broker.id].servers[server.id]) {
				grouped[broker.id].servers[server.id] = { server, clientCodes: {} };
			}
			if (!grouped[broker.id].servers[server.id].clientCodes[clientCode.id]) {
				grouped[broker.id].servers[server.id].clientCodes[clientCode.id] = {
					clientCode,
					mappings: [],
				};
			}
			grouped[broker.id].servers[server.id].clientCodes[
				clientCode.id
			].mappings.push({ mapping, dealer });
		});
		return grouped;
	}, [entityMappings, brokerMap, serverMap, ipMap, dealerMap]);

	// Dealers that have an HRMS employee linked
	const assignedDealers = useMemo(() => {
		const employeeMap = new Map(employees.map((e) => [e.id, e]));
		return dealers
			.filter((d) => !!d.employee)
			.map((dealer) => {
				const empId = dealer.employee;
				const emp = employeeMap.get(empId);
				const mapping = entityMappings.find(
					(m) =>
						m.dealerId === dealer.id ||
						m.dealerId === dealer.dealer_id?.toString()
				);
				let brokerName = '—';
				let serverName = '—';
				let clientCode = '—';
				if (mapping) {
					const b = brokerMap.get(mapping.brokerId);
					const s = serverMap.get(mapping.serverId);
					const ip = ipMap.get(mapping.serverIpId);
					if (b) brokerName = b.name;
					if (s) serverName = s.name || s.server_name || s.code || '—';
					if (ip) clientCode = ip.name || ip.client_code || ip.code || '—';
				}
				return {
					dealerId: dealer.id || dealer.dealer_id,
					dealerName: dealer.name || dealer.username || '—',
					dealerCode: dealer.code || dealer.user_id || '—',
					employeeId: empId,
					employeeName: emp?.name || empId,
					employeeEmail: emp?.email || '—',
					employeeRole: emp?.position || emp?.role || '',
					brokerName,
					serverName,
					clientCode,
				};
			});
	}, [dealers, employees, entityMappings, brokerMap, serverMap, ipMap]);

	const handleUnlinkEmployee = async (dealerId) => {
		setUnlinkingDealerId(dealerId);
		try {
			const dealer = dealers.find(
				(d) => (d.id || d.dealer_id)?.toString() === dealerId?.toString()
			);
			if (!dealer) {
				alert('Dealer not found in local state');
				return;
			}
			console.log('Unlinking employee from dealer:', dealerId, dealer);
			await onEditDealer(dealerId, {
				name: dealer.name || dealer.username,
				code: dealer.code || dealer.user_id,
				username: dealer.username || dealer.name,
				user_id: dealer.user_id || dealer.code,
				employee: '',
				current_state: {
					...(dealer.current_state || {}),
					employee: '',
				},
			});
			setConfirmUnlinkId(null);
		} catch (err) {
			console.error('Failed to unlink employee:', err);
			alert('Failed to unlink: ' + (err?.message || err));
		} finally {
			setUnlinkingDealerId(null);
		}
	};

	// Get data for selected items
	const selectedBrokerData = selectedBrokerId
		? hierarchyData[selectedBrokerId]
		: null;
	const selectedServerData =
		selectedBrokerData && selectedServerId
			? selectedBrokerData.servers[selectedServerId]
			: null;
	const selectedClientCodeData =
		selectedServerData && selectedClientCodeId
			? selectedServerData.clientCodes[selectedClientCodeId]
			: null;

	// Get lists - show all brokers, not just ones in hierarchy
	const brokersList = brokers || [];
	// Show all servers filtered by selected broker
	const serversList = selectedBrokerId
		? (servers || []).filter(
				(s) =>
					(s.broker_id?.toString() || s.brokerId?.toString()) ===
					selectedBrokerId.toString()
		  )
		: [];
	// Get client codes (server IPs) for selected server
	// Show all server IPs that belong to the selected server
	const clientCodesList = useMemo(() => {
		if (!selectedServerId) return [];

		// Filter server IPs by server_id
		const serverIdStr = selectedServerId.toString();
		const filteredServerIps = serverIps.filter((ip) => {
			const ipServerId = ip.server_id?.toString() || ip.serverId?.toString();
			return ipServerId === serverIdStr;
		});

		// Convert to the format expected by the UI: [id, { clientCode, mappings }]
		return filteredServerIps.map((ip) => {
			// Check if this IP has mappings in the hierarchy
			const hierarchyEntry = selectedServerData?.clientCodes[ip.id];
			return [
				ip.id,
				{
					clientCode: ip,
					mappings: hierarchyEntry?.mappings || [],
				},
			];
		});
	}, [selectedServerId, serverIps, selectedServerData]);
	// Get users (dealers) for selected client code
	// Show dealers that have an existing mapping (path) for the selected server_ip_id.
	// This ensures that after deleting a mapping, the row disappears instead of showing
	// "No mapping created yet".
	const usersList = useMemo(() => {
		if (!selectedClientCodeId) return [];

		// Find all dealers with matching server_ip_id
		// The dealer.server_ip_id should match the selectedClientCodeId (which is the server IP id)
		const matchingDealers = dealers.filter((dealer) => {
			const dealerServerIpId = dealer.server_ip_id?.toString();
			const selectedId = selectedClientCodeId.toString();
			return dealerServerIpId === selectedId;
		});

		// For each dealer, find if there's a mapping for it (and only show mapped dealers)
		return matchingDealers
			.map((dealer) => {
				// Find mapping for this dealer in the selected client code
				const dealerIdToMatch = (dealer.dealer_id || dealer.id)?.toString();
				const serverIpIdToMatch = selectedClientCodeId.toString();

				const mapping = entityMappings.find((m) => {
					const mappingDealerId = (m.dealerId || m.dealer_id)?.toString();
					const mappingServerIpId = (
						m.serverIpId || m.server_ip_id
					)?.toString();
					return (
						mappingDealerId === dealerIdToMatch &&
						mappingServerIpId === serverIpIdToMatch
					);
				});

				if (!mapping) return null;

				return {
					dealer,
					mapping,
				};
			})
			.filter(Boolean);
	}, [selectedClientCodeId, dealers, entityMappings]);

	// Generate unique IDs
	const generateId = (prefix) => `${prefix}${Date.now()}`;

	// Open broker modal for editing
	const openBrokerModal = (broker) => {
		if (broker) {
			// Use current_state if available, otherwise use broker's direct properties
			const currentState = broker.current_state || broker;
			const marginValue =
				currentState.margin !== undefined
					? currentState.margin
					: currentState.margin_rate !== undefined
					? currentState.margin_rate
					: broker.margin !== undefined
					? broker.margin
					: broker.margin_rate;
			const interestValue =
				currentState.interest !== undefined
					? currentState.interest
					: currentState.interest_rate !== undefined
					? currentState.interest_rate
					: broker.interest !== undefined
					? broker.interest
					: broker.interest_rate;

			setBrokerForm({
				name: currentState.name || broker.name || '',
				marginRate:
					marginValue !== undefined && marginValue !== null
						? marginValue.toString()
						: '',
				interestRate:
					interestValue !== undefined && interestValue !== null
						? interestValue.toString()
						: '',
				brokerSharing:
					currentState.broker_sharing !== undefined
						? currentState.broker_sharing.toString()
						: broker.broker_sharing !== undefined &&
						  broker.broker_sharing !== null
						? broker.broker_sharing.toString()
						: '',
			});
			setEditingBrokerId(broker.broker_id?.toString() || broker.id?.toString());
			// Store original current_state and history for tracking
			// Ensure we have complete current_state with all fields including name
			const completeCurrentState = {
				name: currentState.name || broker.name || '',
				margin: marginValue,
				interest: interestValue,
				broker_sharing: currentState.broker_sharing ?? broker.broker_sharing,
			};
			setOriginalBrokerData({
				current_state: completeCurrentState,
				history: broker.history || [],
			});
		} else {
			setBrokerForm({
				name: '',
				marginRate: '',
				interestRate: '',
				brokerSharing: '',
			});
			setEditingBrokerId(null);
			setOriginalBrokerData(null);
		}
		setShowBrokerModal(true);
	};

	// Handle form submissions
	const handleSaveBroker = async () => {
		if (!brokerForm.name.trim()) {
			alert('Broker name is required');
			return;
		}

		const newMargin = brokerForm.marginRate
			? parseFloat(brokerForm.marginRate)
			: undefined;
		const newInterest = brokerForm.interestRate
			? parseFloat(brokerForm.interestRate)
			: undefined;
		const newBrokerSharing = brokerForm.brokerSharing
			? parseFloat(brokerForm.brokerSharing)
			: undefined;
		const newName = brokerForm.name.trim();

		// Build new current_state from form values
		const newCurrentState = {
			name: newName,
			margin: newMargin,
			interest: newInterest,
			broker_sharing: newBrokerSharing,
		};

		const brokerData = {
			name: newName,
			margin: newMargin,
			interest_rate: newInterest,
			broker_sharing: newBrokerSharing,
			settings: {}, // Add settings object as per API
		};

		if (editingBrokerId && originalBrokerData) {
			// UPDATE: Push existing current_state to history, then update current_state
			const existingCurrentState = originalBrokerData.current_state || {};

			// Add timestamp to the state being pushed to history
			const stateToAddToHistory = {
				...existingCurrentState,
				updated_at: new Date().toISOString(),
				date: new Date().toISOString(),
			};

			// Build history array - push existing current_state to history
			const history = [
				...(originalBrokerData.history || []),
				stateToAddToHistory,
			];

			// Set new current_state and history
			brokerData.current_state = newCurrentState;
			brokerData.history = history;
		} else {
			// CREATE: Initialize current_state with form values, empty history
			brokerData.current_state = newCurrentState;
			brokerData.history = [];
		}

		try {
			if (editingBrokerId) {
				await onEditBroker(editingBrokerId, brokerData);
			} else {
				await onAddBroker(brokerData);
			}
			setBrokerForm({
				name: '',
				marginRate: '',
				interestRate: '',
				brokerSharing: '',
			});
			setEditingBrokerId(null);
			setOriginalBrokerData(null);
			setShowBrokerModal(false);
		} catch (error) {
			// Error already handled in parent
		}
	};

	// Open server modal for editing
	const openServerModal = (server) => {
		if (server) {
			const currentState = server.current_state || server;
			setServerForm({
				name:
					currentState.server_name ||
					currentState.name ||
					server.server_name ||
					server.name ||
					'',
				code: currentState.code || server.code || '',
				serverRent:
					currentState.server_cost?.toString() ||
					currentState.server_rent?.toString() ||
					server.server_cost?.toString() ||
					server.server_rent?.toString() ||
					'',
				exchange:
					currentState.exchange_id?.toString() ||
					currentState.exchange ||
					server.exchange_id?.toString() ||
					server.exchange ||
					'',
				lineCharge:
					currentState.line_charge?.toString() ||
					server.line_charge?.toString() ||
					'',
				rackCharge:
					currentState.rack_charge?.toString() ||
					server.rack_charge?.toString() ||
					'',
			});
			setEditingServerId(server.server_id?.toString() || server.id?.toString());
			// Store original data for history tracking
			setOriginalServerData({
				current_state: {
					server_name:
						currentState.server_name ||
						currentState.name ||
						server.server_name ||
						server.name ||
						'',
					code: currentState.code || server.code || '',
					server_cost:
						currentState.server_cost ??
						currentState.server_rent ??
						server.server_cost ??
						server.server_rent,
					exchange_id:
						currentState.exchange_id ||
						currentState.exchange ||
						server.exchange_id ||
						server.exchange ||
						'',
					line_charge: currentState.line_charge ?? server.line_charge,
					rack_charge: currentState.rack_charge ?? server.rack_charge,
				},
				history: server.history || [],
			});
		} else {
			setServerForm({
				name: '',
				code: '',
				serverRent: '',
				exchange: '',
				lineCharge: '',
				rackCharge: '',
			});
			setEditingServerId(null);
			setOriginalServerData(null);
		}
		setShowServerModal(true);
	};

	// Handle form submissions
	const handleSaveServer = async () => {
		if (!serverForm.name.trim()) {
			alert('Server name is required');
			return;
		}

		if (!selectedBrokerId) {
			alert('Please select a broker first');
			return;
		}

		// Build new current_state from form values
		const newCurrentState = {
			server_name: serverForm.name.trim(),
			code: serverForm.code.trim() || '',
			server_cost: serverForm.serverRent
				? parseFloat(serverForm.serverRent)
				: undefined,
			exchange_id: serverForm.exchange || '',
			line_charge: serverForm.lineCharge
				? parseFloat(serverForm.lineCharge)
				: undefined,
			rack_charge: serverForm.rackCharge
				? parseFloat(serverForm.rackCharge)
				: undefined,
		};

		const serverData = {
			broker_id:
				typeof selectedBrokerId === 'string'
					? parseInt(selectedBrokerId, 10)
					: selectedBrokerId,
			server_name: serverForm.name.trim(),
			code: serverForm.code.trim() || '',
			server_cost: serverForm.serverRent
				? parseFloat(serverForm.serverRent)
				: undefined,
			exchange_id: serverForm.exchange || '',
			line_charge: serverForm.lineCharge
				? parseFloat(serverForm.lineCharge)
				: undefined,
			rack_charge: serverForm.rackCharge
				? parseFloat(serverForm.rackCharge)
				: undefined,
		};

		if (editingServerId && originalServerData) {
			// UPDATE: Push existing current_state to history, then update current_state
			const existingCurrentState = originalServerData.current_state || {};
			const stateToAddToHistory = {
				...existingCurrentState,
				updated_at: new Date().toISOString(),
				date: new Date().toISOString(),
			};
			const history = [
				...(originalServerData.history || []),
				stateToAddToHistory,
			];
			serverData.current_state = newCurrentState;
			serverData.history = history;
		} else {
			// CREATE: Initialize current_state with form values, empty history
			serverData.current_state = newCurrentState;
			serverData.history = [];
		}

		try {
			if (editingServerId) {
				await onEditServer(editingServerId, serverData);
			} else {
				await onAddServer(serverData);
			}
			setServerForm({
				name: '',
				code: '',
				serverRent: '',
				exchange: '',
				lineCharge: '',
				rackCharge: '',
			});
			setEditingServerId(null);
			setOriginalServerData(null);
			setShowServerModal(false);
		} catch (error) {
			// Error already handled in parent
		}
	};

	const handleSaveClientCode = async () => {
		if (!clientCodeForm.name.trim() || !clientCodeForm.code.trim()) {
			alert('Client Name and Client Code are required');
			return;
		}

		if (!selectedServerId) {
			alert('Please select a server first');
			return;
		}

		// Build new current_state from form values
		const newCurrentState = {
			name: clientCodeForm.name.trim(),
			client_name: clientCodeForm.name.trim(),
			client_code: clientCodeForm.code.trim(),
			ipAddress: clientCodeForm.code.trim(),
			nismCertNumber: clientCodeForm.nismCertNumber?.trim() || '',
			nismCertFileName: clientCodeForm.nismCertFileName || undefined,
		};

		const clientCodeData = {
			server_id:
				typeof selectedServerId === 'string'
					? parseInt(selectedServerId, 10)
					: selectedServerId,
			ipAddress: clientCodeForm.code.trim(),
			client_name: clientCodeForm.name.trim(),
			client_code: clientCodeForm.code.trim(),
			nismCertNumber: clientCodeForm.nismCertNumber?.trim() || undefined,
			nismCertFileName: clientCodeForm.nismCertFileName || undefined,
			file: clientCodeForm.file || undefined,
		};

		if (editingClientCodeId && originalClientCodeData) {
			// UPDATE: Push existing current_state to history, then update current_state
			const existingCurrentState = originalClientCodeData.current_state || {};
			const stateToAddToHistory = {
				...existingCurrentState,
				updated_at: new Date().toISOString(),
				date: new Date().toISOString(),
			};
			const history = [
				...(originalClientCodeData.history || []),
				stateToAddToHistory,
			];
			clientCodeData.current_state = newCurrentState;
			clientCodeData.history = history;
		} else {
			// CREATE: Initialize current_state with form values, empty history
			clientCodeData.current_state = newCurrentState;
			clientCodeData.history = [];
		}

		try {
			if (editingClientCodeId) {
				await onEditClientCode(editingClientCodeId, clientCodeData);
			} else {
				await onAddClientCode(clientCodeData);
			}
			setClientCodeForm({
				name: '',
				code: '',
				nismCertNumber: '',
				nismCertFileName: '',
				file: null,
			});
			setEditingClientCodeId(null);
			setOriginalClientCodeData(null);
			setShowClientCodeModal(false);
		} catch (error) {
			// Error already handled in parent
		}
	};

	const handleSaveUser = async () => {
		if (!userForm.name.trim() || !userForm.code.trim()) {
			alert('User name and user code are required');
			return;
		}

		if (!selectedBrokerId || !selectedServerId || !selectedClientCodeId) {
			alert('Please select broker, server, and client code first');
			return;
		}

		// If employee was selected from HRMS, authorize their email for Trading Journal
		if (userForm.employeeId) {
			const selectedEmployee = employees.find(
				(emp) => emp.id === userForm.employeeId
			);
			if (selectedEmployee?.email) {
				addAuthorizedTradingEmail(selectedEmployee.email);
				console.log(
					'✅ Authorized for Trading Journal:',
					selectedEmployee.email
				);
			}
		}

		// Build new current_state from form values
		const newUserCurrentState = {
			username: userForm.name.trim(),
			user_id: userForm.code.trim(),
			employee: userForm.employeeId || '',
		};

		const dealerData = {
			name: userForm.name.trim(),
			code: userForm.code.trim(),
			username: userForm.name.trim(),
			user_id: userForm.code.trim(),
			server_ip_id: selectedClientCodeId,
			employee: userForm.employeeId || '',
		};

		// Add history tracking
		if (editingUserId && originalUserData) {
			const existingCurrentState = originalUserData.current_state || {};
			const stateToAddToHistory = {
				...existingCurrentState,
				updated_at: new Date().toISOString(),
				date: new Date().toISOString(),
			};
			const history = [
				...(originalUserData.history || []),
				stateToAddToHistory,
			];
			dealerData.current_state = newUserCurrentState;
			dealerData.history = history;
		} else {
			dealerData.current_state = newUserCurrentState;
			dealerData.history = [];
		}

		const mappingData = {
			brokerId:
				typeof selectedBrokerId === 'string'
					? parseInt(selectedBrokerId, 10)
					: selectedBrokerId,
			exchangeId: exchanges[0]?.id || undefined,
			serverId:
				typeof selectedServerId === 'string'
					? parseInt(selectedServerId, 10)
					: selectedServerId,
			serverIpId: selectedClientCodeId, // Keep as string since server_ip_id is a string
			dealerId: undefined, // Will be set by handleAddUser (maps to user_id in API)
		};

		try {
			if (editingUserId) {
				// For editing, we need to update both dealer and mapping
				// Find the mapping and dealer from entityMappings
				const mapping = entityMappings.find(
					(m) => m.id === editingUserId.toString()
				);
				if (mapping) {
					const dealer = dealers.find(
						(d) =>
							(d.dealer_id?.toString() || d.id?.toString()) ===
							mapping.dealerId?.toString()
					);
					if (dealer) {
						await onEditDealer(dealer.dealer_id || dealer.id, dealerData);
						await onEditMapping(mapping.id, {
							...mappingData,
							dealerId:
								typeof dealer.dealer_id === 'number'
									? dealer.dealer_id
									: typeof dealer.id === 'string'
									? parseInt(dealer.id, 10)
									: dealer.id,
						});
					}
				}
			} else {
				// Check if dealer already exists with this server_ip_id and name
				const existingDealer = dealers.find(
					(d) =>
						d.server_ip_id === selectedClientCodeId.toString() &&
						d.name === dealerData.name
				);

				if (existingDealer) {
					// Update existing dealer and create mapping
					await onEditDealer(existingDealer.id, dealerData);
					// Create mapping for existing dealer
					const mappingPayload = {
						...mappingData,
						dealerId: existingDealer.dealer_id || existingDealer.id,
					};
					// Use onEditMapping with null to create new mapping
					await onEditMapping(null, mappingPayload);
				} else {
					// Create new dealer and mapping
					await onAddUser(dealerData, mappingData);
				}
			}
			setUserForm({
				name: '',
				code: '',
				employeeId: '',
			});
			setEditingUserId(null);
			setOriginalUserData(null);
			setShowUserModal(false);
		} catch (error) {
			// Error already handled in parent
		}
	};

	return (
		<div className='p-4 bg-gray-50 min-h-screen'>
			{/* Header bar */}
			<div className='flex items-center justify-end mb-3'>
				<button
					onClick={() => setShowAssignedPopup(true)}
					className='flex items-center gap-2 px-3 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors'
				>
					<Users className='w-3.5 h-3.5' />
					Assigned Employees
					{assignedDealers.length > 0 && (
						<span className='ml-1 bg-white/20 text-white text-[10px] px-1.5 py-0.5 rounded-full'>
							{assignedDealers.length}
						</span>
					)}
				</button>
			</div>

			{/* Assigned-employees popup */}
			{showAssignedPopup && (
				<div className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4'>
					<div className='bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[85vh] overflow-hidden flex flex-col border border-gray-200'>
						{/* Header */}
						<div className='flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-gray-50'>
							<div>
								<h3 className='text-sm font-bold text-gray-900'>Assigned Employees</h3>
								<p className='text-[11px] text-gray-500 mt-0.5'>
									{assignedDealers.length} employee{assignedDealers.length !== 1 ? 's' : ''} linked to broker-hierarchy users
								</p>
							</div>
							<button
								onClick={() => setShowAssignedPopup(false)}
								className='p-1.5 hover:bg-gray-200 rounded-lg transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>

						{/* Body */}
						<div className='flex-1 overflow-auto px-5 py-3'>
							{assignedDealers.length === 0 ? (
								<div className='text-center py-12 text-gray-400 text-sm'>
									No employees are currently linked to any user.
								</div>
							) : (
								<table className='w-full text-xs'>
									<thead>
										<tr className='text-left text-gray-500 border-b border-gray-200'>
											<th className='py-2 pr-3 font-medium'>Employee</th>
											<th className='py-2 pr-3 font-medium'>Email</th>
											<th className='py-2 pr-3 font-medium'>Linked User</th>
											<th className='py-2 pr-3 font-medium'>Broker</th>
											<th className='py-2 pr-3 font-medium'>Server</th>
											<th className='py-2 pr-3 font-medium'>Client Code</th>
											<th className='py-2 text-right font-medium'>Action</th>
										</tr>
									</thead>
									<tbody>
										{assignedDealers.map((row) => (
											<tr
												key={row.dealerId}
												className='border-b border-gray-100 last:border-0 hover:bg-gray-50'
											>
												<td className='py-2.5 pr-3'>
													<div className='font-semibold text-gray-900'>{row.employeeName}</div>
													{row.employeeRole && (
														<div className='text-[10px] text-gray-400'>{row.employeeRole}</div>
													)}
												</td>
												<td className='py-2.5 pr-3 text-gray-600'>{row.employeeEmail}</td>
												<td className='py-2.5 pr-3'>
													<div className='text-gray-900'>{row.dealerName}</div>
													<div className='text-[10px] text-gray-400'>{row.dealerCode}</div>
												</td>
												<td className='py-2.5 pr-3 text-gray-700'>{row.brokerName}</td>
												<td className='py-2.5 pr-3 text-gray-700'>{row.serverName}</td>
												<td className='py-2.5 pr-3 text-gray-700'>{row.clientCode}</td>
												<td className='py-2.5 text-right'>
													{confirmUnlinkId === row.dealerId ? (
														<div className='inline-flex items-center gap-1'>
															<button
																onClick={() => handleUnlinkEmployee(row.dealerId)}
																disabled={unlinkingDealerId === row.dealerId}
																className='inline-flex items-center gap-1 px-2 py-1 text-white bg-red-600 hover:bg-red-700 rounded text-[10px] font-semibold transition-colors disabled:opacity-50'
															>
																{unlinkingDealerId === row.dealerId ? (
																	<Loader2 className='w-3 h-3 animate-spin' />
																) : (
																	<Unlink className='w-3 h-3' />
																)}
																Confirm
															</button>
															<button
																onClick={() => setConfirmUnlinkId(null)}
																className='px-2 py-1 text-gray-500 hover:bg-gray-100 rounded text-[10px] transition-colors'
															>
																Cancel
															</button>
														</div>
													) : (
														<button
															onClick={() => setConfirmUnlinkId(row.dealerId)}
															className='inline-flex items-center gap-1 px-2 py-1 text-red-600 hover:bg-red-50 border border-red-200 rounded transition-colors'
															title='Unlink employee from this user'
														>
															<Unlink className='w-3 h-3' />
															Unlink
														</button>
													)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							)}
						</div>
					</div>
				</div>
			)}

			<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
				{/* BROKERS CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Building2 className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Brokers</h3>
							<button
								onClick={() => openBrokerModal()}
								disabled={loadingBrokers}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Broker'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingBrokers ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading brokers...
							</div>
						) : brokerError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{brokerError}
							</div>
						) : brokersList.length > 0 ? (
							brokersList.map((broker) => {
								const brokerId =
									broker.broker_id?.toString() || broker.id?.toString();
								const brokerInHierarchy = hierarchyData[brokerId];
								const serverCount = brokerInHierarchy
									? Object.keys(brokerInHierarchy.servers).length
									: 0;
								return (
									<div
										key={brokerId}
										className={`flex items-center justify-between p-3 border rounded-lg text-xs transition-all ${
											selectedBrokerId === brokerId
												? 'bg-blue-50 border-blue-300 shadow-sm'
												: 'bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'
										}`}
									>
										<div
											className='flex items-center flex-1 cursor-pointer gap-3 min-w-0'
											onClick={() => {
												setSelectedBrokerId(brokerId);
												setSelectedServerId(null);
												setSelectedClientCodeId(null);
											}}
										>
											<span
												className={`font-semibold truncate ${
													selectedBrokerId === brokerId
														? 'text-blue-900'
														: 'text-gray-900'
												}`}
											>
												{broker.name}
											</span>
											<div className='flex items-center gap-3 text-gray-600 whitespace-nowrap'>
												{(broker.margin !== undefined ||
													broker.margin_rate !== undefined) && (
													<span className='text-[11px]'>
														₹
														{((broker.margin !== undefined
															? broker.margin
															: broker.margin_rate) / 10000000).toFixed(2)}
														Cr
													</span>
												)}
												{broker.broker_sharing !== undefined && broker.broker_sharing > 0 && (
													<span className='text-[11px]'>
														{broker.broker_sharing}%
													</span>
												)}
											</div>
										</div>
										<div
											className='flex gap-1 ml-2 flex-shrink-0'
											onClick={(e) => e.stopPropagation()}
										>
											<button
												onClick={() => openBrokerModal(broker)}
												className={`p-1 rounded transition-colors ${
													selectedBrokerId === brokerId
														? 'text-blue-700 hover:bg-blue-200'
														: 'text-blue-600 hover:bg-blue-100'
												}`}
												title='Edit'
											>
												<svg
													className='w-3 h-3'
													fill='none'
													stroke='currentColor'
													viewBox='0 0 24 24'
												>
													<path
														strokeLinecap='round'
														strokeLinejoin='round'
														strokeWidth={2}
														d='M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
													/>
												</svg>
											</button>
											<button
												onClick={() =>
													onDeleteBroker(broker.broker_id || broker.id)
												}
												className={`p-1 rounded transition-colors ${
													selectedBrokerId === brokerId
														? 'text-red-700 hover:bg-red-200'
														: 'text-red-600 hover:bg-red-100'
												}`}
												title='Delete'
											>
												<svg
													className='w-3 h-3'
													fill='none'
													stroke='currentColor'
													viewBox='0 0 24 24'
												>
													<path
														strokeLinecap='round'
														strokeLinejoin='round'
														strokeWidth={2}
														d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
													/>
												</svg>
											</button>
											<button
												onClick={() => {
													setSelectedBrokerForHistory({
														id: broker.broker_id || broker.id,
														name: broker.name || '',
													});
													setShowBrokerHistoryModal(true);
												}}
												className={`p-1 rounded transition-colors ${
													selectedBrokerId === brokerId
														? 'text-gray-700 hover:bg-gray-200'
														: 'text-gray-600 hover:bg-gray-100'
												}`}
												title='View History'
											>
												<MoreVertical className='w-3 h-3' />
											</button>
										</div>
									</div>
								);
							})
						) : (
							<div className='text-center py-6 text-gray-500 text-xs'>
								No brokers available
							</div>
						)}
					</div>
				</div>

				{/* SERVERS CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Server className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Servers</h3>
							<button
								onClick={() => openServerModal()}
								disabled={!selectedBrokerId || loadingServers}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Server'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingServers ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading servers...
							</div>
						) : serverError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{serverError}
							</div>
						) : !selectedBrokerId ? (
							<div className='text-center py-6 text-gray-400 text-xs'>
								Select a broker first
							</div>
						) : serversList.length > 0 ? (
							serversList.map((server) => {
								const serverId =
									server.server_id?.toString() || server.id?.toString();
								const serverInHierarchy = selectedBrokerData?.servers[serverId];
								const codeCount = serverInHierarchy
									? Object.keys(serverInHierarchy.clientCodes).length
									: 0;
								return (
									<div
										key={serverId}
										className={`flex items-center justify-between p-3 border rounded-lg text-xs transition-all ${
											selectedServerId === serverId
												? 'bg-blue-50 border-blue-300 shadow-sm'
												: 'bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'
										}`}
									>
										<div
											className='flex flex-col flex-1 cursor-pointer gap-1 min-w-0'
											onClick={() => {
												setSelectedServerId(serverId);
												setSelectedClientCodeId(null);
											}}
										>
											<span
												className={`font-semibold truncate ${
													selectedServerId === serverId
														? 'text-blue-900'
														: 'text-gray-900'
												}`}
											>
												{server.server_name || server.name}
											</span>
											{server.code && (
												<span className='text-[10px] text-gray-500'>
													{server.code}
												</span>
											)}
										</div>
										<div
											className='flex gap-1 ml-2 flex-shrink-0'
											onClick={(e) => e.stopPropagation()}
										>
											<button
												onClick={() => openServerModal(server)}
												className={`p-1 rounded transition-colors ${
													selectedServerId === serverId
														? 'text-blue-700 hover:bg-blue-200'
														: 'text-blue-600 hover:bg-blue-100'
												}`}
												title='Edit'
											>
												<svg
													className='w-3 h-3'
													fill='none'
													stroke='currentColor'
													viewBox='0 0 24 24'
												>
													<path
														strokeLinecap='round'
														strokeLinejoin='round'
														strokeWidth={2}
														d='M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
													/>
												</svg>
											</button>
											<button
												onClick={() =>
													onDeleteServer(server.server_id || server.id)
												}
												className={`p-1 rounded transition-colors ${
													selectedServerId === serverId
														? 'text-red-700 hover:bg-red-200'
														: 'text-red-600 hover:bg-red-100'
												}`}
												title='Delete'
											>
												<svg
													className='w-3 h-3'
													fill='none'
													stroke='currentColor'
													viewBox='0 0 24 24'
												>
													<path
														strokeLinecap='round'
														strokeLinejoin='round'
														strokeWidth={2}
														d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
													/>
												</svg>
											</button>
											<button
												onClick={(e) => {
													e.stopPropagation();
													const serverId = server.server_id || server.id;
													const serverName = server.server_name || server.name;
													setSelectedServerForHistory({
														id: serverId,
														name: serverName,
														data: server,
													});
													setShowServerHistoryModal(true);
												}}
												className={`p-1 rounded transition-colors ${
													selectedServerId === serverId
														? 'text-gray-700 hover:bg-gray-200'
														: 'text-gray-600 hover:bg-gray-100'
												}`}
												title='View History'
											>
												<MoreVertical className='w-3 h-3' />
											</button>
										</div>
									</div>
								);
							})
						) : (
							<div className='text-center py-6 text-gray-500 text-xs'>
								No servers found
							</div>
						)}
					</div>
				</div>

				{/* CLIENT CODES CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<MapPin className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Client Codes</h3>
							<button
								onClick={() => {
									setClientCodeForm({
										name: '',
										code: '',
										nismCertNumber: '',
										nismCertFileName: '',
										file: null,
									});
									setEditingClientCodeId(null);
									setShowClientCodeModal(true);
								}}
								disabled={!selectedServerId || loadingServerIps}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Client Code'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingServerIps ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading client codes...
							</div>
						) : serverIpError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{serverIpError}
							</div>
						) : !selectedServerId ? (
							<div className='text-center py-6 text-gray-400 text-xs'>
								Select a server first
							</div>
						) : clientCodesList.length > 0 ? (
							clientCodesList.map(([ccId, ccData]) => (
								<div
									key={ccId}
									className={`flex items-center justify-between p-3 border rounded-lg text-xs transition-all ${
										selectedClientCodeId === ccId
											? 'bg-blue-50 border-blue-300 shadow-sm'
											: 'bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'
									}`}
								>
									<div
										className='flex flex-col flex-1 cursor-pointer gap-1'
										onClick={() => setSelectedClientCodeId(ccId)}
									>
										<span className='font-semibold text-gray-900'>
											{ccData.clientCode.name ||
												ccData.clientCode.client_name ||
												'—'}
										</span>
										<span
											className={`px-2 py-0.5 rounded bg-gray-100 font-mono w-fit text-xs ${
												selectedClientCodeId === ccId
													? 'text-blue-700 bg-blue-100'
													: 'text-gray-600'
											}`}
										>
											{ccData.clientCode.ipAddress ||
												ccData.clientCode.code ||
												ccData.clientCode.client_code ||
												'—'}
										</span>
									</div>
									<div
										className='flex gap-1 ml-2'
										onClick={(e) => e.stopPropagation()}
									>
										<button
											onClick={() => {
												const cc = ccData.clientCode;
												const currentState = cc.current_state || cc;
												setClientCodeForm({
													name:
														currentState.name ||
														currentState.client_name ||
														cc.name ||
														'',
													code:
														currentState.ipAddress ||
														currentState.client_code ||
														currentState.code ||
														cc.ipAddress ||
														cc.code ||
														'',
													nismCertNumber:
														currentState.nismCertNumber ||
														currentState.nism_cert_number ||
														cc.nismCertNumber ||
														cc.nism_cert_number ||
														'',
													nismCertFileName:
														currentState.nismCertFileName ||
														currentState.nism_cert_file_name ||
														cc.nismCertFileName ||
														cc.nism_cert_file_name ||
														'',
													file: null,
												});
												setEditingClientCodeId(ccId);
												// Store original data for history tracking
												setOriginalClientCodeData({
													current_state: {
														name:
															currentState.name ||
															currentState.client_name ||
															cc.name ||
															'',
														client_code:
															currentState.ipAddress ||
															currentState.client_code ||
															currentState.code ||
															cc.ipAddress ||
															cc.code ||
															'',
														ipAddress:
															currentState.ipAddress || cc.ipAddress || '',
														nismCertNumber:
															currentState.nismCertNumber ||
															currentState.nism_cert_number ||
															cc.nismCertNumber ||
															cc.nism_cert_number ||
															'',
														nismCertFileName:
															currentState.nismCertFileName ||
															currentState.nism_cert_file_name ||
															cc.nismCertFileName ||
															cc.nism_cert_file_name ||
															undefined,
													},
													history: cc.history || [],
												});
												setShowClientCodeModal(true);
											}}
											className={`p-1 rounded transition-colors ${
												selectedClientCodeId === ccId
													? 'text-blue-700 hover:bg-blue-200'
													: 'text-blue-600 hover:bg-blue-100'
											}`}
											title='Edit'
										>
											<svg
												className='w-3 h-3'
												fill='none'
												stroke='currentColor'
												viewBox='0 0 24 24'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
												/>
											</svg>
										</button>
										<button
											onClick={() =>
												onDeleteClientCode(
													ccData.clientCode.server_ip_id || ccData.clientCode.id
												)
											}
											className={`p-1 rounded transition-colors ${
												selectedClientCodeId === ccId
													? 'text-red-700 hover:bg-red-200'
													: 'text-red-600 hover:bg-red-100'
											}`}
											title='Delete'
										>
											<svg
												className='w-3 h-3'
												fill='none'
												stroke='currentColor'
												viewBox='0 0 24 24'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
												/>
											</svg>
										</button>
										<button
											onClick={(e) => {
												e.stopPropagation();
												const clientCode = ccData.clientCode;
												setSelectedClientCodeForHistory({
													id: clientCode.server_ip_id || clientCode.id,
													name:
														clientCode.client_name ||
														clientCode.client_code ||
														clientCode.code,
													data: clientCode,
												});
												setShowClientCodeHistoryModal(true);
											}}
											className={`p-1 rounded transition-colors ${
												selectedClientCodeId === ccId
													? 'text-gray-700 hover:bg-gray-200'
													: 'text-gray-600 hover:bg-gray-100'
											}`}
											title='View History'
										>
											<MoreVertical className='w-3 h-3' />
										</button>
									</div>
								</div>
							))
						) : (
							<div className='text-center py-6 text-gray-500 text-xs'>
								No client codes found
							</div>
						)}
					</div>
				</div>

				{/* USERS CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Under Development Notice */}
					<div className='p-2 bg-yellow-50 border-b border-yellow-200'>
						<p className='text-xs text-yellow-800 text-center'>
							⚠️ Employee feature is under development
						</p>
					</div>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<User className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Users</h3>
							<button
								onClick={() => {
									setUserForm({
										name: '',
										code: '',
										employeeId: '',
									});
									setEditingUserId(null);
									setShowUserModal(true);
								}}
								disabled={
									!selectedClientCodeId || loadingDealers || loadingMappings
								}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add User'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{!selectedClientCodeId ? (
							<div className='text-center py-6 text-gray-400 text-xs'>
								Select a client code first
							</div>
						) : usersList.length > 0 ? (
							usersList.map(({ mapping, dealer }) => (
								<div
									key={dealer.id || dealer.dealer_id}
									className={`flex items-center justify-between p-3 border rounded-lg text-xs transition-all ${
										!mapping
											? 'bg-gray-50 border-gray-200'
											: 'bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'
									}`}
								>
									<div className='flex items-center flex-1 gap-3 min-w-0'>
										<span className='font-semibold text-gray-900 truncate'>
											{dealer.name || dealer.username}
										</span>
										<div className='flex items-center gap-3 text-gray-600 whitespace-nowrap'>
											{dealer.code && (
												<span className='text-[11px]'>{dealer.code}</span>
											)}
											{dealer.employee && (
												<span className='text-[11px]'>{dealer.employee}</span>
											)}
											{!mapping && (
												<span className='text-[10px] italic text-gray-400'>
													No mapping yet
												</span>
											)}
										</div>
									</div>
									<div className='flex gap-1 ml-2 flex-shrink-0'>
										{mapping ? (
											<>
												<button
													onClick={(e) => {
														e.stopPropagation();
														const currentState = dealer.current_state || dealer;
														setUserForm({
															name:
																currentState.username ||
																currentState.name ||
																dealer.name ||
																'',
															code:
																currentState.user_id ||
																currentState.code ||
																dealer.code ||
																'',
															employeeId:
																currentState.employee ||
																currentState.employeeId ||
																dealer.employeeId ||
																'',
														});
														setEditingUserId(mapping.id);
														// Store original data for history tracking
														setOriginalUserData({
															current_state: {
																username:
																	currentState.username ||
																	currentState.name ||
																	dealer.name ||
																	'',
																user_id:
																	currentState.user_id ||
																	currentState.code ||
																	dealer.code ||
																	'',
																employee:
																	currentState.employee ||
																	currentState.employeeId ||
																	dealer.employeeId ||
																	'',
															},
															history: dealer.history || [],
														});
														setShowUserModal(true);
													}}
													className='p-1 text-blue-600 hover:bg-blue-100 rounded'
													title='Edit'
												>
													<svg
														className='w-3 h-3'
														fill='none'
														stroke='currentColor'
														viewBox='0 0 24 24'
													>
														<path
															strokeLinecap='round'
															strokeLinejoin='round'
															strokeWidth={2}
															d='M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
														/>
													</svg>
												</button>
												<button
													onClick={(e) => {
														e.stopPropagation();
														onDelete(mapping.id);
													}}
													className='p-1 text-red-600 hover:bg-red-100 rounded'
													title='Delete Mapping'
												>
													<svg
														className='w-3 h-3'
														fill='none'
														stroke='currentColor'
														viewBox='0 0 24 24'
													>
														<path
															strokeLinecap='round'
															strokeLinejoin='round'
															strokeWidth={2}
															d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
														/>
													</svg>
												</button>
												<button
													onClick={(e) => {
														e.stopPropagation();
														setSelectedUserForHistory({
															id: dealer.user_id || dealer.id,
															name: dealer.username || dealer.name,
															data: dealer,
														});
														setShowUserHistoryModal(true);
													}}
													className='p-1 text-gray-600 hover:bg-gray-100 rounded'
													title='View History'
												>
													<MoreVertical className='w-3 h-3' />
												</button>
											</>
										) : (
											<button
												onClick={(e) => {
													e.stopPropagation();
													setUserForm({
														name: dealer.name || '',
														code: dealer.code || '',
														employeeId: dealer.employeeId || '',
													});
													setEditingUserId(null);
													setShowUserModal(true);
												}}
												className='p-1 text-green-600 hover:bg-green-100 rounded'
												title='Create Mapping'
											>
												<svg
													className='w-3 h-3'
													fill='none'
													stroke='currentColor'
													viewBox='0 0 24 24'
												>
													<path
														strokeLinecap='round'
														strokeLinejoin='round'
														strokeWidth={2}
														d='M12 4v16m8-8H4'
													/>
												</svg>
											</button>
										)}
									</div>
								</div>
							))
						) : (
							<div className='text-center py-6 text-gray-500 text-xs'>
								No users found
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Separator */}
			<div className='my-6 border-t border-gray-300'></div>

			{/* Strategies, Instruments, Tags, Strategy Types, Exchanges Section */}
			<div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full'>
				{/* STRATEGIES CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Tag className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Strategies</h3>
							<button
								onClick={() => openStrategyModal()}
								disabled={loadingStrategies}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Strategy'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingStrategies ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading strategies...
							</div>
						) : strategyError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{strategyError}
							</div>
						) : strategies.length > 0 ? (
							strategies.map((strategy) => {
								const strategyId =
									strategy.id || strategy.strategy_id || strategy._id;
								const strategyName =
									strategy.strategy_name || strategy.name || 'Unnamed';
								return (
									<div
										key={strategyId}
										className='flex items-center justify-between p-2 border rounded text-xs transition-colors bg-white border-gray-200 hover:bg-gray-50'
									>
										<span className='font-medium'>{strategyName}</span>
										<div className='flex items-center gap-1'>
											<button
												onClick={() => openStrategyModal(strategy)}
												className='p-1 rounded transition-colors text-blue-600 hover:bg-blue-100'
												title='Edit'
											>
												<Edit2 className='w-3 h-3' />
											</button>
											<button
												onClick={() => handleDeleteStrategy(strategyId)}
												className='p-1 rounded transition-colors text-red-600 hover:bg-red-100'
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
								No strategies available
							</div>
						)}
					</div>
				</div>

				{/* STRATEGY TYPES CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Tag className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Strategy Types</h3>
							<button
								onClick={() => openStrategyTypeModal()}
								disabled={loadingStrategyTypes}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Strategy Type'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingStrategyTypes ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading strategy types...
							</div>
						) : strategyTypeError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{strategyTypeError}
							</div>
						) : strategyTypes.length > 0 ? (
							strategyTypes.map((strategyType) => {
								const strategyTypeId =
									strategyType.id ||
									strategyType.strategy_type_id ||
									strategyType._id;
								const strategyTypeName =
									strategyType.strategytype_name ||
									strategyType.name ||
									'Unnamed';
								return (
									<div
										key={strategyTypeId}
										className='flex items-center justify-between p-2 border rounded text-xs transition-colors bg-white border-gray-200 hover:bg-gray-50'
									>
										<span className='font-medium'>{strategyTypeName}</span>
										<div className='flex items-center gap-1'>
											<button
												onClick={() => openStrategyTypeModal(strategyType)}
												className='p-1 rounded transition-colors text-blue-600 hover:bg-blue-100'
												title='Edit'
											>
												<Edit2 className='w-3 h-3' />
											</button>
											<button
												onClick={() => handleDeleteStrategyType(strategyTypeId)}
												className='p-1 rounded transition-colors text-red-600 hover:bg-red-100'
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
								No strategy types available
							</div>
						)}
					</div>
				</div>

				{/* INSTRUMENTS CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Tag className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Instruments</h3>
							<button
								onClick={() => openInstrumentModal()}
								disabled={loadingInstruments}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Instrument'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingInstruments ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading instruments...
							</div>
						) : instrumentError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{instrumentError}
							</div>
						) : instruments.length > 0 ? (
							instruments.map((instrument) => {
								const instrumentId =
									instrument.id || instrument.instrument_id || instrument._id;
								const instrumentName =
									instrument.instrument_name || instrument.name || 'Unnamed';
								return (
									<div
										key={instrumentId}
										className='flex items-center justify-between p-2 border rounded text-xs transition-colors bg-white border-gray-200 hover:bg-gray-50'
									>
										<span className='font-medium'>{instrumentName}</span>
										<div className='flex items-center gap-1'>
											<button
												onClick={() => openInstrumentModal(instrument)}
												className='p-1 rounded transition-colors text-blue-600 hover:bg-blue-100'
												title='Edit'
											>
												<Edit2 className='w-3 h-3' />
											</button>
											<button
												onClick={() => handleDeleteInstrument(instrumentId)}
												className='p-1 rounded transition-colors text-red-600 hover:bg-red-100'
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
								No instruments available
							</div>
						)}
					</div>
				</div>

				{/* TAGS CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Tag className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Tags</h3>
							<button
								onClick={() => openTagModal()}
								disabled={loadingTags}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Tag'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingTags ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading tags...
							</div>
						) : tagError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{tagError}
							</div>
						) : tags.length > 0 ? (
							tags.map((tag) => {
								const tagId = tag.id || tag.tag_id || tag._id;
								const tagName = tag.tag_name || tag.name || 'Unnamed';
								return (
									<div
										key={tagId}
										className='flex items-center justify-between p-2 border rounded text-xs transition-colors bg-white border-gray-200 hover:bg-gray-50'
									>
										<span className='font-medium'>{tagName}</span>
										<div className='flex items-center gap-1'>
											<button
												onClick={() => openTagModal(tag)}
												className='p-1 rounded transition-colors text-blue-600 hover:bg-blue-100'
												title='Edit'
											>
												<Edit2 className='w-3 h-3' />
											</button>
											<button
												onClick={() => handleDeleteTag(tagId)}
												className='p-1 rounded transition-colors text-red-600 hover:bg-red-100'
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
								No tags available
							</div>
						)}
					</div>
				</div>

				{/* EXCHANGES CARD */}
				<div className='bg-white rounded border border-gray-200 overflow-hidden'>
					{/* Header */}
					<div className='p-3 border-b border-gray-200 bg-gray-50'>
						<div className='flex items-center gap-2'>
							<div className='p-1 bg-black rounded'>
								<Tag className='w-3 h-3 text-white' />
							</div>
							<h3 className='text-sm font-bold text-black'>Exchanges</h3>
							<button
								onClick={() => openExchangeModal()}
								disabled={loadingExchanges}
								className='ml-auto p-1.5 text-gray-600 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed rounded transition-colors'
								title='Add Exchange'
							>
								<Plus className='w-4 h-4' />
							</button>
						</div>
					</div>

					{/* List */}
					<div className='p-2 space-y-1.5 h-[320px] overflow-y-auto'>
						{loadingExchanges ? (
							<div className='text-center py-6 text-gray-500 text-xs'>
								Loading exchanges...
							</div>
						) : exchangeError ? (
							<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
								{exchangeError}
							</div>
						) : exchangesList.length > 0 ? (
							exchangesList.map((exchange) => {
								const exchangeId =
									exchange.id || exchange.exchange_id || exchange._id;
								const exchangeName =
									exchange.exchange_name || exchange.name || 'Unnamed';
								return (
									<div
										key={exchangeId}
										className='flex items-center justify-between p-2 border rounded text-xs transition-colors bg-white border-gray-200 hover:bg-gray-50'
									>
										<span className='font-medium'>{exchangeName}</span>
										<div className='flex items-center gap-1'>
											<button
												onClick={() => openExchangeModal(exchange)}
												className='p-1 rounded transition-colors text-blue-600 hover:bg-blue-100'
												title='Edit'
											>
												<Edit2 className='w-3 h-3' />
											</button>
											<button
												onClick={() => handleDeleteExchange(exchangeId)}
												className='p-1 rounded transition-colors text-red-600 hover:bg-red-100'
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
								No exchanges available
							</div>
						)}
					</div>
				</div>
			</div>

			{/* MODALS */}

			{/* Broker Modal */}
			{showBrokerModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg w-full max-w-2xl mx-4 overflow-hidden shadow-lg'>
						{/* Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<div className='flex items-center gap-2'>
								<div className='p-1.5 bg-black rounded text-white text-sm'>
									🏦
								</div>
								<div>
									<h3 className='text-base font-bold text-black'>
										{editingBrokerId ? 'Edit Broker' : 'Add New Broker'}
									</h3>
									<p className='text-xs text-gray-500'>
										{editingBrokerId
											? 'Update broker configuration'
											: 'Create a new broker configuration'}
									</p>
								</div>
							</div>
							<button
								onClick={() => setShowBrokerModal(false)}
								className='p-1 hover:bg-gray-100 rounded transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>

						{/* Content */}
						<div className='p-5 space-y-5 bg-gray-50/60'>
							{/* Basic Information */}
							<div className='bg-white border border-gray-200 rounded-lg p-4 space-y-3'>
								<div className='flex items-center gap-2 text-sm font-semibold text-gray-800'>
									<div className='w-1 h-4 bg-black rounded' />
									<span>Basic Information</span>
								</div>
								<div className='space-y-3'>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Broker Name *
										</label>
										<input
											type='text'
											value={brokerForm.name}
											onChange={(e) =>
												setBrokerForm({ ...brokerForm, name: e.target.value })
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
									<div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
										<div className='space-y-1'>
											<label className='block text-xs font-medium text-gray-700'>
												Margin
											</label>
											<div className='relative'>
												<input
													type='number'
													step='0.01'
													value={brokerForm.marginRate}
													onChange={(e) =>
														setBrokerForm({
															...brokerForm,
															marginRate: e.target.value,
														})
													}
													className='w-full px-3 py-2 border border-gray-300 rounded text-sm pr-6 focus:outline-none focus:ring-1 focus:ring-black'
												/>
												<span className='absolute inset-y-0 right-2 flex items-center text-gray-500 text-xs'>
													%
												</span>
											</div>
										</div>
										<div className='space-y-1'>
											<label className='block text-xs font-medium text-gray-700'>
												Interest (%)
											</label>
											<div className='relative'>
												<input
													type='number'
													step='0.01'
													value={brokerForm.interestRate}
													onChange={(e) =>
														setBrokerForm({
															...brokerForm,
															interestRate: e.target.value,
														})
													}
													className='w-full px-3 py-2 border border-gray-300 rounded text-sm pr-6 focus:outline-none focus:ring-1 focus:ring-black'
												/>
												<span className='absolute inset-y-0 right-2 flex items-center text-gray-500 text-xs'>
													%
												</span>
											</div>
										</div>
										<div className='space-y-1'>
											<label className='block text-xs font-medium text-gray-700'>
												Broker Sharing (%)
											</label>
											<div className='relative'>
												<input
													type='number'
													step='0.01'
													value={brokerForm.brokerSharing}
													onChange={(e) =>
														setBrokerForm({
															...brokerForm,
															brokerSharing: e.target.value,
														})
													}
													className='w-full px-3 py-2 border border-gray-300 rounded text-sm pr-6 focus:outline-none focus:ring-1 focus:ring-black'
												/>
												<span className='absolute inset-y-0 right-2 flex items-center text-gray-500 text-xs'>
													%
												</span>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Footer */}
						<div className='p-4 bg-white border-t border-gray-200 flex items-center justify-end gap-2'>
							<button
								onClick={() => setShowBrokerModal(false)}
								className='px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveBroker}
								className='px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingBrokerId ? 'Update Broker' : 'Create Broker'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Server Modal */}
			{showServerModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg w-full max-w-2xl mx-4 overflow-hidden shadow-lg'>
						{/* Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h3 className='text-base font-bold text-black'>
								{editingServerId ? 'Edit Server' : 'Add New Server'}
							</h3>
							<button
								onClick={() => {
									setShowServerModal(false);
									setEditingServerId(null);
								}}
								className='p-1 hover:bg-gray-100 rounded transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>
						{/* Content */}
						<div className='p-5 space-y-5 bg-gray-50/60'>
							{/* Server Details */}
							<div className='bg-white border border-gray-200 rounded-lg p-4 space-y-3'>
								<div className='flex items-center gap-2 text-sm font-semibold text-gray-800'>
									<div className='w-1 h-4 bg-black rounded' />
									<span>Server Details</span>
								</div>
								<div className='space-y-3'>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Server Name *
										</label>
										<input
											type='text'
											value={serverForm.name}
											onChange={(e) =>
												setServerForm({ ...serverForm, name: e.target.value })
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Code
										</label>
										<input
											type='text'
											value={serverForm.code}
											onChange={(e) =>
												setServerForm({ ...serverForm, code: e.target.value })
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Exchange
										</label>
										<select
											value={serverForm.exchange}
											onChange={(e) =>
												setServerForm({
													...serverForm,
													exchange: e.target.value,
												})
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										>
											<option value=''>Select Exchange</option>
											{exchangesList.map((exchange) => {
												const exchangeName =
													exchange.exchange_name || exchange.name || '';
												const exchangeId =
													exchange.id || exchange.exchange_id || '';
												return (
													<option
														key={exchangeId}
														value={exchangeName}
													>
														{exchangeName}
													</option>
												);
											})}
										</select>
									</div>
								</div>
							</div>

							{/* Cost Configuration */}
							<div className='bg-white border border-gray-200 rounded-lg p-4 space-y-3'>
								<div className='flex items-center gap-2 text-sm font-semibold text-gray-800'>
									<div className='w-1 h-4 bg-black rounded' />
									<span>Cost Configuration</span>
								</div>
								<div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Server Rent
										</label>
										<input
											type='number'
											step='0.01'
											value={serverForm.serverRent}
											onChange={(e) =>
												setServerForm({
													...serverForm,
													serverRent: e.target.value,
												})
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Line Charge
										</label>
										<input
											type='number'
											step='0.01'
											value={serverForm.lineCharge}
											onChange={(e) =>
												setServerForm({
													...serverForm,
													lineCharge: e.target.value,
												})
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
									<div className='space-y-1'>
										<label className='block text-xs font-medium text-gray-700'>
											Rack Charge
										</label>
										<input
											type='number'
											step='0.01'
											value={serverForm.rackCharge}
											onChange={(e) =>
												setServerForm({
													...serverForm,
													rackCharge: e.target.value,
												})
											}
											className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										/>
									</div>
								</div>
							</div>
						</div>
						<div className='p-4 bg-white border-t border-gray-200 flex items-center justify-end gap-2'>
							<button
								onClick={() => {
									setShowServerModal(false);
									setEditingServerId(null);
								}}
								className='px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveServer}
								className='px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingServerId ? 'Update Server' : 'Create Server'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Client Code Modal */}
			{showClientCodeModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg w-full max-w-md mx-4 overflow-hidden'>
						{/* Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h3 className='text-sm font-bold text-black'>
								{editingClientCodeId
									? 'Edit Client Code'
									: 'Add New Client Code'}
							</h3>
							<button
								onClick={() => {
									setShowClientCodeModal(false);
									setEditingClientCodeId(null);
									setClientCodeForm({
										name: '',
										code: '',
										nismCertNumber: '',
										nismCertFileName: '',
										file: null,
									});
								}}
								className='p-1 hover:bg-gray-100 rounded transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>
						{/* Content */}
						<div className='p-4'>
							<div className='space-y-4'>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Client Name *
									</label>
									<input
										type='text'
										value={clientCodeForm.name}
										onChange={(e) =>
											setClientCodeForm({
												...clientCodeForm,
												name: e.target.value,
											})
										}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Client Code *
									</label>
									<input
										type='text'
										value={clientCodeForm.code}
										onChange={(e) =>
											setClientCodeForm({
												...clientCodeForm,
												code: e.target.value,
											})
										}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										NISM Certificate Number
									</label>
									<input
										type='text'
										value={clientCodeForm.nismCertNumber}
										onChange={(e) =>
											setClientCodeForm({
												...clientCodeForm,
												nismCertNumber: e.target.value,
											})
										}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										NISM Certificate Upload
									</label>
									<input
										type='file'
										accept='.pdf'
										onChange={(e) => {
											const file = e.target.files?.[0] || null;
											setClientCodeForm({
												...clientCodeForm,
												nismCertFileName: file?.name || '',
												file: file,
											});
										}}
										className='w-full text-xs text-gray-700'
									/>
									{clientCodeForm.nismCertFileName && (
										<p className='text-[11px] text-gray-600 mt-1'>
											Selected: {clientCodeForm.nismCertFileName}
										</p>
									)}
								</div>
								<div className='flex gap-2 pt-2'>
									<button
										onClick={() => {
											setShowClientCodeModal(false);
											setEditingClientCodeId(null);
											setClientCodeForm({
												name: '',
												code: '',
												nismCertNumber: '',
												nismCertFileName: '',
												file: null,
											});
										}}
										className='flex-1 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
									>
										Cancel
									</button>
									<button
										onClick={handleSaveClientCode}
										className='flex-1 px-3 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
									>
										{editingClientCodeId
											? 'Update Client Code'
											: 'Save Client Code'}
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* User Modal (Creates the full path) */}
			{showUserModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg w-full max-w-md mx-4 overflow-hidden'>
						{/* Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h3 className='text-sm font-bold text-black'>
								{editingUserId ? 'Edit User' : 'Add User'}
							</h3>
							<button
								onClick={() => {
									setShowUserModal(false);
									setEditingUserId(null);
									setUserForm({
										name: '',
										code: '',
									});
								}}
								className='p-1 hover:bg-gray-100 rounded transition-colors'
							>
								<X className='w-4 h-4 text-gray-500' />
							</button>
						</div>
						{/* Content */}
						<div className='p-4'>
							<div className='space-y-4'>
								{/* DUMMY: Employee dropdown from HRMS */}
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										Select Employee from HRMS *
									</label>
									<select
										value={userForm.employeeId}
										onChange={(e) => {
											const selectedEmp = employees.find(
												(emp) => emp.id === e.target.value
											);
											if (selectedEmp) {
												setUserForm({
													...userForm,
													employeeId: selectedEmp.id,
													name: selectedEmp.name,
													code: selectedEmp.id, // Use employee ID as user code
												});
											} else {
												setUserForm({
													...userForm,
													employeeId: '',
													name: '',
													code: '',
												});
											}
										}}
										disabled={loadingEmployees}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black bg-white disabled:bg-gray-100 disabled:cursor-not-allowed'
									>
										<option value=''>-- Select an Employee --</option>
										{loadingEmployees ? (
											<option
												value=''
												disabled
											>
												Loading employees...
											</option>
										) : employeeError ? (
											<option
												value=''
												disabled
											>
												Error loading employees
											</option>
										) : employees.length === 0 ? (
											<option
												value=''
												disabled
											>
												No employees found
											</option>
										) : (
											employees.map((emp) => (
												<option
													key={emp.id}
													value={emp.id}
												>
													{emp.name}{' '}
													{emp.position
														? `(${emp.position})`
														: emp.role
														? `(${emp.role})`
														: ''}{' '}
													- {emp.email}
												</option>
											))
										)}
									</select>
									{employeeError && (
										<p className='text-[10px] text-red-500 mt-1'>
											{employeeError}
										</p>
									)}
									{loadingEmployees && (
										<p className='text-[10px] text-gray-500 mt-1'>
											Loading employees...
										</p>
									)}
								</div>

								{/* Divider */}
								<div className='border-t border-gray-200 pt-3'>
									<p className='text-[10px] text-gray-500 mb-2 uppercase tracking-wide'>
										Auto-filled from HRMS
									</p>
								</div>

								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										User Name *
									</label>
									<input
										type='text'
										value={userForm.name}
										onChange={(e) =>
											setUserForm({ ...userForm, name: e.target.value })
										}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black bg-gray-50'
										placeholder='Auto-filled from employee selection'
										readOnly={!!userForm.employeeId}
									/>
								</div>
								<div>
									<label className='block text-xs font-medium text-gray-700 mb-1'>
										User Code *
									</label>
									<input
										type='text'
										value={userForm.code}
										onChange={(e) =>
											setUserForm({ ...userForm, code: e.target.value })
										}
										className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
										placeholder='Enter unique code'
									/>
								</div>

								{/* Trading Journal Access Indicator */}
								{userForm.employeeId && (
									<div className='bg-blue-50 border border-blue-200 rounded-lg p-3'>
										<div className='flex items-center gap-2 mb-1'>
											<div className='w-2 h-2 bg-green-500 rounded-full animate-pulse'></div>
											<span className='text-xs font-semibold text-blue-800'>
												Trading Journal Access
											</span>
										</div>
										<p className='text-[10px] text-blue-600'>
											This employee will have access to Trading Journal. They
											can submit trading entries via the Data Entry form.
										</p>
									</div>
								)}
								<div className='flex gap-2 pt-2'>
									<button
										onClick={() => {
											setShowUserModal(false);
											setEditingUserId(null);
											setUserForm({
												name: '',
												code: '',
												employeeId: '',
											});
										}}
										className='flex-1 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
									>
										Cancel
									</button>
									<button
										onClick={handleSaveUser}
										className='flex-1 px-3 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
									>
										{editingUserId ? 'Update Path' : 'Create Path'}
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Strategy Modal */}
			{showStrategyModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md mx-4'>
						<div className='p-5 border-b border-gray-200'>
							<h2 className='text-lg font-bold text-black'>
								{editingStrategyId ? 'Edit Strategy' : 'Add Strategy'}
							</h2>
						</div>
						<div className='p-5 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Strategy Name *
								</label>
								<input
									type='text'
									value={strategyForm.strategy_name}
									onChange={(e) =>
										setStrategyForm({
											...strategyForm,
											strategy_name: e.target.value,
										})
									}
									className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									placeholder='Enter strategy name'
								/>
							</div>
						</div>
						<div className='p-5 border-t border-gray-200 flex justify-end gap-2'>
							<button
								onClick={() => {
									setShowStrategyModal(false);
									setStrategyForm({ strategy_name: '' });
									setEditingStrategyId(null);
								}}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveStrategy}
								className='px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingStrategyId ? 'Update' : 'Create'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Instrument Modal */}
			{showInstrumentModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md mx-4'>
						<div className='p-5 border-b border-gray-200'>
							<h2 className='text-lg font-bold text-black'>
								{editingInstrumentId ? 'Edit Instrument' : 'Add Instrument'}
							</h2>
						</div>
						<div className='p-5 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Instrument Name *
								</label>
								<input
									type='text'
									value={instrumentForm.instrument_name}
									onChange={(e) =>
										setInstrumentForm({
											...instrumentForm,
											instrument_name: e.target.value,
										})
									}
									className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									placeholder='Enter instrument name'
								/>
							</div>
						</div>
						<div className='p-5 border-t border-gray-200 flex justify-end gap-2'>
							<button
								onClick={() => {
									setShowInstrumentModal(false);
									setInstrumentForm({ instrument_name: '' });
									setEditingInstrumentId(null);
								}}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveInstrument}
								className='px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingInstrumentId ? 'Update' : 'Create'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Tag Modal */}
			{showTagModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md mx-4'>
						<div className='p-5 border-b border-gray-200'>
							<h2 className='text-lg font-bold text-black'>
								{editingTagId ? 'Edit Tag' : 'Add Tag'}
							</h2>
						</div>
						<div className='p-5 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Tag Name *
								</label>
								<input
									type='text'
									value={tagForm.tag_name}
									onChange={(e) =>
										setTagForm({
											...tagForm,
											tag_name: e.target.value,
										})
									}
									className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									placeholder='Enter tag name'
								/>
							</div>
						</div>
						<div className='p-5 border-t border-gray-200 flex justify-end gap-2'>
							<button
								onClick={() => {
									setShowTagModal(false);
									setTagForm({ tag_name: '' });
									setEditingTagId(null);
								}}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveTag}
								className='px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingTagId ? 'Update' : 'Create'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Strategy Type Modal */}
			{showStrategyTypeModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md mx-4'>
						<div className='p-5 border-b border-gray-200'>
							<h2 className='text-lg font-bold text-black'>
								{editingStrategyTypeId
									? 'Edit Strategy Type'
									: 'Add Strategy Type'}
							</h2>
						</div>
						<div className='p-5 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Strategy Type Name *
								</label>
								<input
									type='text'
									value={strategyTypeForm.strategytype_name}
									onChange={(e) =>
										setStrategyTypeForm({
											...strategyTypeForm,
											strategytype_name: e.target.value,
										})
									}
									className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									placeholder='Enter strategy type name'
								/>
							</div>
						</div>
						<div className='p-5 border-t border-gray-200 flex justify-end gap-2'>
							<button
								onClick={() => {
									setShowStrategyTypeModal(false);
									setStrategyTypeForm({ strategytype_name: '' });
									setEditingStrategyTypeId(null);
								}}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveStrategyType}
								className='px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingStrategyTypeId ? 'Update' : 'Create'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Broker History Modal */}
			<BrokerHistoryModal
				isOpen={showBrokerHistoryModal}
				onClose={() => {
					setShowBrokerHistoryModal(false);
					setSelectedBrokerForHistory(null);
				}}
				brokerId={selectedBrokerForHistory?.id || null}
				brokerName={selectedBrokerForHistory?.name}
			/>

			{/* Server History Modal */}
			<EntityHistoryModal
				isOpen={showServerHistoryModal}
				onClose={() => {
					setShowServerHistoryModal(false);
					setSelectedServerForHistory(null);
				}}
				entityId={selectedServerForHistory?.id || null}
				entityName={selectedServerForHistory?.name}
				entityType='server'
				apiEndpoint='https://microservice.bullscatch.com/api/data/broker_hierarchy/servers'
				entityData={selectedServerForHistory?.data}
				fields={[
					{ key: 'server_name', label: 'Server Name', format: 'text' },
					{ key: 'code', label: 'Code', format: 'text' },
					{ key: 'exchange_id', label: 'Exchange', format: 'text' },
					{ key: 'server_cost', label: 'Server Rent', format: 'money' },
					{ key: 'line_charge', label: 'Line Charge', format: 'money' },
					{ key: 'rack_charge', label: 'Rack Charge', format: 'money' },
				]}
			/>

			{/* Client Code History Modal */}
			<EntityHistoryModal
				isOpen={showClientCodeHistoryModal}
				onClose={() => {
					setShowClientCodeHistoryModal(false);
					setSelectedClientCodeForHistory(null);
				}}
				entityId={selectedClientCodeForHistory?.id || null}
				entityName={selectedClientCodeForHistory?.name}
				entityType='client_code'
				apiEndpoint='https://microservice.bullscatch.com/api/data/broker_hierarchy/server-ips'
				entityData={selectedClientCodeForHistory?.data}
				fields={[
					{ key: 'client_name', label: 'Client Name', format: 'text' },
					{ key: 'client_code', label: 'Client Code', format: 'text' },
					{ key: 'ipAddress', label: 'IP Address', format: 'text' },
					{ key: 'nismCertNumber', label: 'NISM Cert No.', format: 'text' },
				]}
			/>

			{/* User History Modal */}
			<EntityHistoryModal
				isOpen={showUserHistoryModal}
				onClose={() => {
					setShowUserHistoryModal(false);
					setSelectedUserForHistory(null);
				}}
				entityId={selectedUserForHistory?.id || null}
				entityName={selectedUserForHistory?.name}
				entityType='user'
				apiEndpoint='https://microservice.bullscatch.com/api/data/broker_hierarchy/users'
				entityData={selectedUserForHistory?.data}
				fields={[
					{ key: 'username', label: 'Username', format: 'text' },
					{ key: 'user_id', label: 'User ID', format: 'text' },
					{ key: 'employee', label: 'Employee', format: 'text' },
				]}
			/>

			{/* Exchange Modal */}
			{showExchangeModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md mx-4'>
						<div className='p-5 border-b border-gray-200'>
							<h2 className='text-lg font-bold text-black'>
								{editingExchangeId ? 'Edit Exchange' : 'Add Exchange'}
							</h2>
						</div>
						<div className='p-5 space-y-4'>
							<div>
								<label className='block text-xs font-medium text-gray-700 mb-1'>
									Exchange Name *
								</label>
								<input
									type='text'
									value={exchangeForm.exchange_name}
									onChange={(e) =>
										setExchangeForm({
											...exchangeForm,
											exchange_name: e.target.value,
										})
									}
									className='w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-black'
									placeholder='Enter exchange name'
								/>
							</div>
						</div>
						<div className='p-5 border-t border-gray-200 flex justify-end gap-2'>
							<button
								onClick={() => {
									setShowExchangeModal(false);
									setExchangeForm({ exchange_name: '' });
									setEditingExchangeId(null);
								}}
								className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleSaveExchange}
								className='px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded transition-colors'
							>
								{editingExchangeId ? 'Update' : 'Create'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Session Modal */}
		</div>
	);
}

export default CombinationsTreeView;
