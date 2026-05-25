import { useState, useEffect } from 'react';
import CombinationsTreeView from './CombinationsTreeView';

const API_BASE_URL =
	'https://microservice.bullscatch.com/api/data/broker_hierarchy';

function EntityMappingsTable({
	entityMappings: initialEntityMappings,
	setEntityMappings: parentSetEntityMappings,
	brokers: initialBrokers,
	exchanges: initialExchanges,
	servers: initialServers,
	serverIps: initialServerIps,
	dealers: initialDealers,
}) {
	// Local state for all data (allows creating new items)
	const [entityMappings, setEntityMappings] = useState(initialEntityMappings);
	const [brokers, setBrokers] = useState(initialBrokers);
	const [exchanges, setExchanges] = useState(initialExchanges);
	const [servers, setServers] = useState(initialServers);
	const [serverIps, setServerIps] = useState(initialServerIps);
	const [dealers, setDealers] = useState(initialDealers);

	// Loading and error states for brokers
	const [loadingBrokers, setLoadingBrokers] = useState(false);
	const [brokerError, setBrokerError] = useState(null);

	// Loading and error states for servers
	const [loadingServers, setLoadingServers] = useState(false);
	const [serverError, setServerError] = useState(null);

	// Loading and error states for server IPs
	const [loadingServerIps, setLoadingServerIps] = useState(false);
	const [serverIpError, setServerIpError] = useState(null);

	// Loading and error states for dealers
	const [loadingDealers, setLoadingDealers] = useState(false);
	const [dealerError, setDealerError] = useState(null);

	// Loading and error states for entity mappings
	const [loadingMappings, setLoadingMappings] = useState(false);
	const [mappingError, setMappingError] = useState(null);

	// Fetch brokers from API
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
				// Normalize broker data: convert broker_id and numeric fields
				const normalizedBrokers = brokersData.map((broker) => ({
					...broker,
					id: broker.broker_id?.toString() || broker.id?.toString(),
					broker_id:
						typeof broker.broker_id === 'string'
							? parseInt(broker.broker_id, 10)
							: broker.broker_id,
					margin_rate:
						typeof broker.margin === 'string'
							? parseFloat(broker.margin)
							: broker.margin !== undefined
							? broker.margin
							: typeof broker.margin_rate === 'string'
							? parseFloat(broker.margin_rate)
							: broker.margin_rate,
					interest_rate:
						typeof broker.interest === 'string'
							? parseFloat(broker.interest)
							: broker.interest !== undefined
							? broker.interest
							: typeof broker.interest_rate === 'string'
							? parseFloat(broker.interest_rate)
							: broker.interest_rate,
					broker_sharing:
						typeof broker.broker_sharing === 'string'
							? parseFloat(broker.broker_sharing)
							: broker.broker_sharing,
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

	// Fetch servers from API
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
				// Normalize server data
				const normalizedServers = serversData.map((server) => ({
					...server,
					id: server.server_id?.toString() || server.id?.toString(),
					server_id:
						typeof server.server_id === 'string'
							? parseInt(server.server_id, 10)
							: server.server_id,
					exchange_id: server.exchange_id, // Can be string or number
					server_cost:
						typeof server.server_rent === 'string'
							? parseFloat(server.server_rent)
							: server.server_rent !== undefined
							? server.server_rent
							: typeof server.server_cost === 'string'
							? parseFloat(server.server_cost)
							: server.server_cost,
					server_rent:
						typeof server.server_rent === 'string'
							? parseFloat(server.server_rent)
							: server.server_rent,
					line_charge:
						typeof server.line_charge === 'string'
							? parseFloat(server.line_charge)
							: server.line_charge,
					rack_charge:
						typeof server.rack_charge === 'string'
							? parseFloat(server.rack_charge)
							: server.rack_charge,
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

	// Fetch server IPs from API (for Client Codes section)
	useEffect(() => {
		const fetchServerIps = async () => {
			try {
				setLoadingServerIps(true);
				setServerIpError(null);
				const response = await fetch(`${API_BASE_URL}/server-ips`);
				if (!response.ok) {
					throw new Error(`Failed to fetch server IPs: ${response.statusText}`);
				}
				const data = await response.json();
				const serverIpsData = Array.isArray(data) ? data : data.data || [];
				// Normalize server IP data
				const normalizedServerIps = serverIpsData.map((ip) => ({
					...ip,
					id: ip.server_ip_id?.toString() || ip.id?.toString(),
					server_ip_id: ip.server_ip_id || ip.id,
					server_id: ip.server_id, // Keep server_id to link to server
					ipAddress:
						ip.ip_address ||
						ip.ipAddress ||
						ip.client_code ||
						ip.ip ||
						ip.server_ip_id ||
						ip.id,
					client_name: ip.client_name || ip.name,
					client_code: ip.client_code || ip.ipAddress || ip.ip_address,
					name: ip.client_name || ip.name,
					code: ip.client_code || ip.ipAddress || ip.ip_address,
					nismCertNumber: ip.nismCertNumber || ip.nism_cert_number,
					nismCertFileName: ip.nismCertFileName || ip.nism_cert_file_name,
				}));
				setServerIps(normalizedServerIps);
			} catch (error) {
				console.error('Error fetching server IPs:', error);
				setServerIpError(
					error instanceof Error ? error.message : 'Failed to fetch server IPs'
				);
			} finally {
				setLoadingServerIps(false);
			}
		};

		fetchServerIps();
	}, []);

	// Fetch users from API (previously dealers)
	useEffect(() => {
		const fetchUsers = async () => {
			try {
				setLoadingDealers(true);
				setDealerError(null);
				const response = await fetch(`${API_BASE_URL}/users`);
				if (!response.ok) {
					throw new Error(`Failed to fetch users: ${response.statusText}`);
				}
				const data = await response.json();
				const usersData = Array.isArray(data) ? data : data.data || [];
				// Normalize user data (for Users section) - map username/user_id to name/code for compatibility
				const normalizedDealers = usersData.map((user) => ({
					...user,
					id: user.id?.toString() || user.user_id?.toString(),
					dealer_id: user.id || user.user_id, // Keep dealer_id for backward compatibility
					user_id: user.user_id || user.id,
					server_ip_id: user.server_ip_id, // Keep server_ip_id for reference
					// Map username/user_id to name/code for UI compatibility
					name: user.username || user.name,
					code: user.user_id || user.code,
					username: user.username,
					employee: (user.employee ?? user.current_state?.employee) || null,
				}));
				setDealers(normalizedDealers);
			} catch (error) {
				console.error('Error fetching users:', error);
				setDealerError(
					error instanceof Error ? error.message : 'Failed to fetch users'
				);
			} finally {
				setLoadingDealers(false);
			}
		};

		fetchUsers();
	}, []);

	// Fetch entity mappings from API
	useEffect(() => {
		const fetchEntityMappings = async () => {
			try {
				setLoadingMappings(true);
				setMappingError(null);
				const response = await fetch(`${API_BASE_URL}/entity-mappings`);
				if (!response.ok) {
					throw new Error(
						`Failed to fetch entity mappings: ${response.statusText}`
					);
				}
				const data = await response.json();
				const mappingsData = Array.isArray(data) ? data : data.data || [];
				// Normalize mapping data
				const normalizedMappings = mappingsData.map((mapping) => ({
					...mapping,
					id: mapping.id?.toString() || mapping.mapping_id?.toString(),
					// Normalize userId/dealerId - API uses user_id, but we need dealerId for backward compatibility
					user_id: mapping.user_id || mapping.userId,
					userId: mapping.user_id || mapping.userId,
					dealerId:
						mapping.user_id ||
						mapping.userId ||
						mapping.dealerId ||
						mapping.dealer_id, // Map user_id to dealerId for compatibility
					dealer_id:
						mapping.user_id ||
						mapping.userId ||
						mapping.dealer_id ||
						mapping.dealerId,
					// Normalize serverIpId - handle both camelCase and snake_case
					serverIpId: mapping.serverIpId || mapping.server_ip_id,
					server_ip_id: mapping.server_ip_id || mapping.serverIpId,
					// Normalize other IDs for consistency
					brokerId: mapping.brokerId || mapping.broker_id,
					serverId: mapping.serverId || mapping.server_id,
					exchangeId: mapping.exchangeId || mapping.exchange_id,
					label: mapping.label || '',
				}));
				updateEntityMappings(normalizedMappings);
			} catch (error) {
				console.error('Error fetching entity mappings:', error);
				setMappingError(
					error instanceof Error
						? error.message
						: 'Failed to fetch entity mappings'
				);
			} finally {
				setLoadingMappings(false);
			}
		};

		fetchEntityMappings();
	}, []);

	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingMapping, setEditingMapping] = useState(null);
	const [viewMode, setViewMode] = useState('tree');

	// Sync with parent if needed
	const updateEntityMappings = (newMappings) => {
		setEntityMappings(newMappings);
		if (parentSetEntityMappings) {
			parentSetEntityMappings(newMappings);
		}
	};

	const handleAdd = () => {
		setEditingMapping(null);
		setIsModalOpen(true);
	};

	const handleEdit = (mapping) => {
		setEditingMapping(mapping);
		setIsModalOpen(true);
	};

	const handleDelete = async (mappingId) => {
		if (!window.confirm('Are you sure you want to delete this combination?')) {
			return;
		}

		try {
			const response = await fetch(
				`${API_BASE_URL}/entity-mappings/${mappingId}`,
				{
					method: 'DELETE',
				}
			);

			if (!response.ok) {
				throw new Error(
					`Failed to delete entity mapping: ${response.statusText}`
				);
			}

			updateEntityMappings(
				entityMappings.filter((m) => m.id !== mappingId.toString())
			);
		} catch (error) {
			console.error('Error deleting entity mapping:', error);
			alert(
				error instanceof Error
					? error.message
					: 'Failed to delete entity mapping'
			);
		}
	};

	// Handlers for broker CRUD operations
	const handleAddBroker = async (brokerData) => {
		try {
			// Build complete payload with all required fields including history tracking
			const payload = {
				name: brokerData.name,
				margin: brokerData.margin,
				interest: brokerData.interest_rate || brokerData.interest,
				broker_sharing: brokerData.broker_sharing,
				settings: brokerData.settings || {},
				// Include current_state and history if provided
				...(brokerData.current_state && {
					current_state: brokerData.current_state,
				}),
				...(brokerData.history && { history: brokerData.history }),
			};

			console.log('Creating broker with payload:', payload);

			const response = await fetch(`${API_BASE_URL}/brokers`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`Failed to create broker: ${response.statusText}`);
			}

			const newBroker = await response.json();
			// Normalize the response
			const normalizedBroker = {
				...newBroker,
				id: newBroker.broker_id?.toString() || newBroker.id?.toString(),
				broker_id:
					typeof newBroker.broker_id === 'string'
						? parseInt(newBroker.broker_id, 10)
						: newBroker.broker_id,
				margin_rate:
					newBroker.margin !== undefined
						? newBroker.margin
						: newBroker.margin_rate,
				interest_rate:
					newBroker.interest !== undefined
						? newBroker.interest
						: newBroker.interest_rate,
				broker_sharing: newBroker.broker_sharing,
			};
			setBrokers([...brokers, normalizedBroker]);
		} catch (error) {
			console.error('Error creating broker:', error);
			alert(error instanceof Error ? error.message : 'Failed to create broker');
			throw error;
		}
	};

	const handleEditBroker = async (brokerId, brokerData) => {
		try {
			// Build complete payload with all required fields including history tracking
			const payload = {
				name: brokerData.name,
				margin: brokerData.margin,
				interest: brokerData.interest_rate || brokerData.interest,
				broker_sharing: brokerData.broker_sharing,
				settings: brokerData.settings || {},
				// Include current_state and history if provided
				...(brokerData.current_state && {
					current_state: brokerData.current_state,
				}),
				...(brokerData.history && { history: brokerData.history }),
			};

			console.log('Updating broker with payload:', payload);

			const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`Failed to update broker: ${response.statusText}`);
			}

			const updatedBroker = await response.json();
			// Normalize the response
			const normalizedBroker = {
				...updatedBroker,
				id: updatedBroker.broker_id?.toString() || updatedBroker.id?.toString(),
				broker_id:
					typeof updatedBroker.broker_id === 'string'
						? parseInt(updatedBroker.broker_id, 10)
						: updatedBroker.broker_id,
			};

			setBrokers(
				brokers.map((b) =>
					(b.broker_id?.toString() || b.id?.toString()) === brokerId.toString()
						? normalizedBroker
						: b
				)
			);
		} catch (error) {
			console.error('Error updating broker:', error);
			alert(error instanceof Error ? error.message : 'Failed to update broker');
			throw error;
		}
	};

	const handleDeleteBroker = async (brokerId) => {
		if (!window.confirm('Are you sure you want to delete this broker?')) {
			return;
		}

		try {
			const response = await fetch(`${API_BASE_URL}/brokers/${brokerId}`, {
				method: 'DELETE',
			});

			if (!response.ok) {
				throw new Error(`Failed to delete broker: ${response.statusText}`);
			}

			setBrokers(
				brokers.filter(
					(b) =>
						(b.broker_id?.toString() || b.id?.toString()) !==
						brokerId.toString()
				)
			);
		} catch (error) {
			console.error('Error deleting broker:', error);
			alert(error instanceof Error ? error.message : 'Failed to delete broker');
		}
	};

	// Handlers for server CRUD operations
	const handleAddServer = async (serverData) => {
		try {
			const payload = {
				broker_id: serverData.broker_id,
				server_name: serverData.server_name || serverData.name,
				code: serverData.code || '',
				server_rent: serverData.server_cost || serverData.server_rent,
				exchange_id: serverData.exchange_id || undefined,
				line_charge: serverData.line_charge || undefined,
				rack_charge: serverData.rack_charge || undefined,
				// Include current_state and history if provided
				...(serverData.current_state && {
					current_state: serverData.current_state,
				}),
				...(serverData.history && { history: serverData.history }),
			};

			console.log('Creating server with payload:', payload);

			const response = await fetch(`${API_BASE_URL}/servers`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`Failed to create server: ${response.statusText}`);
			}

			const newServer = await response.json();
			// Normalize the response
			const normalizedServer = {
				...newServer,
				id: newServer.server_id?.toString() || newServer.id?.toString(),
				server_id:
					typeof newServer.server_id === 'string'
						? parseInt(newServer.server_id, 10)
						: newServer.server_id,
				name: newServer.server_name || newServer.name,
				server_cost: newServer.server_rent || newServer.server_cost,
				server_rent: newServer.server_rent,
				line_charge: newServer.line_charge,
				rack_charge: newServer.rack_charge,
				exchange_id: newServer.exchange_id,
			};
			setServers([...servers, normalizedServer]);
		} catch (error) {
			console.error('Error creating server:', error);
			alert(error instanceof Error ? error.message : 'Failed to create server');
			throw error;
		}
	};

	const handleEditServer = async (serverId, serverData) => {
		try {
			const payload = {
				server_name: serverData.server_name || serverData.name,
				exchange_id: serverData.exchange_id || undefined,
				code: serverData.code || '',
				server_rent: serverData.server_cost || serverData.server_rent,
				line_charge: serverData.line_charge || undefined,
				rack_charge: serverData.rack_charge || undefined,
				// Include current_state and history if provided
				...(serverData.current_state && {
					current_state: serverData.current_state,
				}),
				...(serverData.history && { history: serverData.history }),
			};

			console.log('Updating server with payload:', payload);

			const response = await fetch(`${API_BASE_URL}/servers/${serverId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`Failed to update server: ${response.statusText}`);
			}

			const updatedServer = await response.json();
			// Normalize the response
			const normalizedServer = {
				...updatedServer,
				id: updatedServer.server_id?.toString() || updatedServer.id?.toString(),
				server_id:
					typeof updatedServer.server_id === 'string'
						? parseInt(updatedServer.server_id, 10)
						: updatedServer.server_id,
				name: updatedServer.server_name || updatedServer.name,
				server_cost: updatedServer.server_rent || updatedServer.server_cost,
				server_rent: updatedServer.server_rent,
				line_charge: updatedServer.line_charge,
				rack_charge: updatedServer.rack_charge,
				exchange_id: updatedServer.exchange_id,
			};

			setServers(
				servers.map((s) =>
					(s.server_id?.toString() || s.id?.toString()) === serverId.toString()
						? normalizedServer
						: s
				)
			);
		} catch (error) {
			console.error('Error updating server:', error);
			alert(error instanceof Error ? error.message : 'Failed to update server');
			throw error;
		}
	};

	const handleDeleteServer = async (serverId) => {
		if (!window.confirm('Are you sure you want to delete this server?')) {
			return;
		}

		try {
			const response = await fetch(`${API_BASE_URL}/servers/${serverId}`, {
				method: 'DELETE',
			});

			if (!response.ok) {
				throw new Error(`Failed to delete server: ${response.statusText}`);
			}

			setServers(
				servers.filter(
					(s) =>
						(s.server_id?.toString() || s.id?.toString()) !==
						serverId.toString()
				)
			);
		} catch (error) {
			console.error('Error deleting server:', error);
			alert(error instanceof Error ? error.message : 'Failed to delete server');
		}
	};

	// Handlers for server IP CRUD operations
	const handleAddClientCode = async (clientCodeData) => {
		try {
			// Use FormData for multipart/form-data
			const formData = new FormData();
			formData.append('server_id', clientCodeData.server_id?.toString() || '');
			formData.append(
				'ipAddress',
				clientCodeData.ipAddress || clientCodeData.code || ''
			);
			formData.append(
				'client_name',
				clientCodeData.name || clientCodeData.client_name || ''
			);
			formData.append(
				'client_code',
				clientCodeData.code ||
					clientCodeData.client_code ||
					clientCodeData.ipAddress ||
					''
			);
			if (clientCodeData.nismCertNumber) {
				formData.append('nismCertNumber', clientCodeData.nismCertNumber);
			}
			if (clientCodeData.nismCertFileName) {
				formData.append('nismCertFileName', clientCodeData.nismCertFileName);
			}
			if (clientCodeData.file) {
				formData.append('file', clientCodeData.file);
			}
			// Include current_state and history for tracking
			if (clientCodeData.current_state) {
				formData.append(
					'current_state',
					JSON.stringify(clientCodeData.current_state)
				);
			}
			if (clientCodeData.history) {
				formData.append('history', JSON.stringify(clientCodeData.history));
			}

			console.log('Creating client code with FormData');

			const response = await fetch(`${API_BASE_URL}/server-ips`, {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				throw new Error(`Failed to create server IP: ${response.statusText}`);
			}

			const newServerIp = await response.json();
			// Normalize the response
			const normalizedServerIp = {
				...newServerIp,
				id: newServerIp.server_ip_id?.toString() || newServerIp.id?.toString(),
				server_ip_id: newServerIp.server_ip_id || newServerIp.id,
				server_id: newServerIp.server_id, // Keep server_id to link to server
				ipAddress:
					newServerIp.ip_address ||
					newServerIp.ipAddress ||
					newServerIp.client_code ||
					newServerIp.ip ||
					newServerIp.server_ip_id ||
					newServerIp.id,
				client_name: newServerIp.client_name || newServerIp.name,
				client_code:
					newServerIp.client_code ||
					newServerIp.ipAddress ||
					newServerIp.ip_address,
				name: newServerIp.client_name || newServerIp.name,
				code:
					newServerIp.client_code ||
					newServerIp.ipAddress ||
					newServerIp.ip_address,
				nismCertNumber:
					newServerIp.nismCertNumber || newServerIp.nism_cert_number,
				nismCertFileName:
					newServerIp.nismCertFileName || newServerIp.nism_cert_file_name,
			};
			setServerIps([...serverIps, normalizedServerIp]);
		} catch (error) {
			console.error('Error creating server IP:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to create server IP'
			);
			throw error;
		}
	};

	const handleEditClientCode = async (serverIpId, clientCodeData) => {
		try {
			// Use FormData for multipart/form-data
			const formData = new FormData();
			if (clientCodeData.server_id) {
				formData.append('server_id', clientCodeData.server_id.toString());
			}
			if (clientCodeData.ipAddress || clientCodeData.code) {
				formData.append(
					'ipAddress',
					clientCodeData.ipAddress || clientCodeData.code
				);
			}
			if (clientCodeData.name || clientCodeData.client_name) {
				formData.append(
					'client_name',
					clientCodeData.name || clientCodeData.client_name
				);
			}
			if (
				clientCodeData.code ||
				clientCodeData.client_code ||
				clientCodeData.ipAddress
			) {
				formData.append(
					'client_code',
					clientCodeData.code ||
						clientCodeData.client_code ||
						clientCodeData.ipAddress
				);
			}
			if (clientCodeData.nismCertNumber) {
				formData.append('nismCertNumber', clientCodeData.nismCertNumber);
			}
			if (clientCodeData.nismCertFileName) {
				formData.append('nismCertFileName', clientCodeData.nismCertFileName);
			}
			if (clientCodeData.file) {
				formData.append('file', clientCodeData.file);
			}
			// Include current_state and history for tracking
			if (clientCodeData.current_state) {
				formData.append(
					'current_state',
					JSON.stringify(clientCodeData.current_state)
				);
			}
			if (clientCodeData.history) {
				formData.append('history', JSON.stringify(clientCodeData.history));
			}

			console.log('Updating client code with FormData');

			const response = await fetch(`${API_BASE_URL}/server-ips/${serverIpId}`, {
				method: 'PUT',
				body: formData,
			});

			if (!response.ok) {
				throw new Error(`Failed to update server IP: ${response.statusText}`);
			}

			const updatedServerIp = await response.json();
			// Normalize the response
			const normalizedServerIp = {
				...updatedServerIp,
				id:
					updatedServerIp.server_ip_id?.toString() ||
					updatedServerIp.id?.toString(),
				server_ip_id: updatedServerIp.server_ip_id || updatedServerIp.id,
				server_id: updatedServerIp.server_id, // Keep server_id to link to server
				ipAddress:
					updatedServerIp.ip_address ||
					updatedServerIp.ipAddress ||
					updatedServerIp.client_code ||
					updatedServerIp.ip ||
					updatedServerIp.server_ip_id ||
					updatedServerIp.id,
				client_name: updatedServerIp.client_name || updatedServerIp.name,
				client_code:
					updatedServerIp.client_code ||
					updatedServerIp.ipAddress ||
					updatedServerIp.ip_address,
				name: updatedServerIp.client_name || updatedServerIp.name,
				code:
					updatedServerIp.client_code ||
					updatedServerIp.ipAddress ||
					updatedServerIp.ip_address,
				nismCertNumber:
					updatedServerIp.nismCertNumber || updatedServerIp.nism_cert_number,
				nismCertFileName:
					updatedServerIp.nismCertFileName ||
					updatedServerIp.nism_cert_file_name,
			};

			setServerIps(
				serverIps.map((ip) =>
					(ip.server_ip_id?.toString() || ip.id?.toString()) ===
					serverIpId.toString()
						? normalizedServerIp
						: ip
				)
			);
		} catch (error) {
			console.error('Error updating server IP:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to update server IP'
			);
			throw error;
		}
	};

	const handleDeleteClientCode = async (serverIpId) => {
		if (!window.confirm('Are you sure you want to delete this client code?')) {
			return;
		}

		try {
			const response = await fetch(`${API_BASE_URL}/server-ips/${serverIpId}`, {
				method: 'DELETE',
			});

			if (!response.ok) {
				throw new Error(`Failed to delete server IP: ${response.statusText}`);
			}

			setServerIps(
				serverIps.filter(
					(ip) =>
						(ip.server_ip_id?.toString() || ip.id?.toString()) !==
						serverIpId.toString()
				)
			);
		} catch (error) {
			console.error('Error deleting server IP:', error);
			alert(
				error instanceof Error ? error.message : 'Failed to delete server IP'
			);
		}
	};

	// Handlers for user CRUD operations (previously dealers)
	const handleAddDealer = async (dealerData) => {
		try {
			// Use FormData for multipart/form-data
			const formData = new FormData();
			formData.append(
				'server_ip_id',
				dealerData.server_ip_id?.toString() || ''
			);
			formData.append('username', dealerData.name || dealerData.username || '');
			formData.append('user_id', dealerData.code || dealerData.user_id || '');
			if (dealerData.employee) {
				formData.append('employee', dealerData.employee);
			}
			// Include current_state and history for tracking
			if (dealerData.current_state) {
				formData.append(
					'current_state',
					JSON.stringify(dealerData.current_state)
				);
			}
			if (dealerData.history) {
				formData.append('history', JSON.stringify(dealerData.history));
			}

			console.log('Creating user/dealer with FormData');

			const response = await fetch(`${API_BASE_URL}/users`, {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				throw new Error(`Failed to create dealer: ${response.statusText}`);
			}

			const newUser = await response.json();
			// Normalize the response - map username/user_id to name/code for compatibility
			const normalizedDealer = {
				...newUser,
				id: newUser.id?.toString() || newUser.user_id?.toString(),
				dealer_id: newUser.id || newUser.user_id, // Keep dealer_id for backward compatibility
				user_id: newUser.user_id || newUser.id,
				server_ip_id: newUser.server_ip_id,
				// Map username/user_id to name/code for UI compatibility
				name: newUser.username || newUser.name,
				code: newUser.user_id || newUser.code,
				username: newUser.username,
				employee: (newUser.employee ?? newUser.current_state?.employee) || null,
			};
			setDealers([...dealers, normalizedDealer]);
			return normalizedDealer;
		} catch (error) {
			console.error('Error creating dealer:', error);
			alert(error instanceof Error ? error.message : 'Failed to create dealer');
			throw error;
		}
	};

	const handleEditDealer = async (dealerId, dealerData) => {
		try {
			// Use JSON for update (as per Postman collection)
			const payload = {
				username: dealerData.name || dealerData.username,
				user_id: dealerData.code || dealerData.user_id,
				employee: 'employee' in dealerData ? dealerData.employee : undefined,
				// Include current_state and history for tracking
				...(dealerData.current_state && {
					current_state: dealerData.current_state,
				}),
				...(dealerData.history && { history: dealerData.history }),
			};

			console.log('Updating user/dealer with payload:', payload);

			const response = await fetch(`${API_BASE_URL}/users/${dealerId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`Failed to update dealer: ${response.statusText}`);
			}

			const updatedUser = await response.json();
			// Normalize the response - map username/user_id to name/code for compatibility
			const normalizedDealer = {
				...updatedUser,
				id: updatedUser.id?.toString() || updatedUser.user_id?.toString(),
				dealer_id: updatedUser.id || updatedUser.user_id, // Keep dealer_id for backward compatibility
				user_id: updatedUser.user_id || updatedUser.id,
				server_ip_id: updatedUser.server_ip_id,
				// Map username/user_id to name/code for UI compatibility
				name: updatedUser.username || updatedUser.name,
				code: updatedUser.user_id || updatedUser.code,
				username: updatedUser.username,
				employee: dealerData.employee !== undefined
					? (dealerData.employee || null)
					: ((updatedUser.employee ?? updatedUser.current_state?.employee) || null),
			};

			setDealers(
				dealers.map((d) =>
					(d.dealer_id?.toString() || d.id?.toString()) === dealerId.toString()
						? normalizedDealer
						: d
				)
			);
		} catch (error) {
			console.error('Error updating dealer:', error);
			alert(error instanceof Error ? error.message : 'Failed to update dealer');
			throw error;
		}
	};

	const handleDeleteDealer = async (dealerId) => {
		if (!window.confirm('Are you sure you want to delete this user?')) {
			return;
		}

		try {
			const response = await fetch(`${API_BASE_URL}/users/${dealerId}`, {
				method: 'DELETE',
			});

			if (!response.ok) {
				throw new Error(`Failed to delete dealer: ${response.statusText}`);
			}

			setDealers(
				dealers.filter(
					(d) =>
						(d.dealer_id?.toString() || d.id?.toString()) !==
						dealerId.toString()
				)
			);
		} catch (error) {
			console.error('Error deleting dealer:', error);
			alert(error instanceof Error ? error.message : 'Failed to delete dealer');
		}
	};

	// Handlers for entity mapping CRUD operations
	const handleAddMapping = async (mappingData) => {
		try {
			const payload = {
				label: mappingData.label || '',
				broker_id: mappingData.brokerId,
				server_id: mappingData.serverId,
				server_ip_id: mappingData.serverIpId,
				user_id: mappingData.dealerId || mappingData.userId, // Use user_id (dealerId maps to user_id)
				exchange_id: mappingData.exchangeId || undefined,
			};

			const response = await fetch(`${API_BASE_URL}/entity-mappings`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(
					`Failed to create entity mapping: ${response.statusText}`
				);
			}

			const newMapping = await response.json();
			// Normalize the response
			const normalizedMapping = {
				...newMapping,
				id: newMapping.id?.toString() || newMapping.mapping_id?.toString(),
				// Normalize userId/dealerId - API uses user_id, but we need dealerId for backward compatibility
				user_id: newMapping.user_id || newMapping.userId,
				userId: newMapping.user_id || newMapping.userId,
				dealerId:
					newMapping.user_id ||
					newMapping.userId ||
					newMapping.dealerId ||
					newMapping.dealer_id,
				dealer_id:
					newMapping.user_id ||
					newMapping.userId ||
					newMapping.dealer_id ||
					newMapping.dealerId,
				// Normalize serverIpId - handle both camelCase and snake_case
				serverIpId: newMapping.serverIpId || newMapping.server_ip_id,
				server_ip_id: newMapping.server_ip_id || newMapping.serverIpId,
				// Normalize other IDs for consistency
				brokerId: newMapping.brokerId || newMapping.broker_id,
				serverId: newMapping.serverId || newMapping.server_id,
				exchangeId: newMapping.exchangeId || newMapping.exchange_id,
				label: newMapping.label || '',
			};
			updateEntityMappings([...entityMappings, normalizedMapping]);
			return normalizedMapping;
		} catch (error) {
			console.error('Error creating entity mapping:', error);
			alert(
				error instanceof Error
					? error.message
					: 'Failed to create entity mapping'
			);
			throw error;
		}
	};

	const handleEditMapping = async (mappingId, mappingData) => {
		try {
			const payload = {
				label: mappingData.label || '',
				broker_id: mappingData.brokerId,
				server_id: mappingData.serverId,
				server_ip_id: mappingData.serverIpId,
				user_id: mappingData.dealerId || mappingData.userId, // Use user_id (dealerId maps to user_id)
				exchange_id: mappingData.exchangeId || undefined,
			};

			// If mappingId is null, create a new mapping instead of updating
			if (!mappingId) {
				const response = await fetch(`${API_BASE_URL}/entity-mappings`, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(payload),
				});

				if (!response.ok) {
					throw new Error(
						`Failed to create entity mapping: ${response.statusText}`
					);
				}

				const newMapping = await response.json();
				const normalizedMapping = {
					...newMapping,
					id: newMapping.id?.toString() || newMapping.mapping_id?.toString(),
					// Normalize userId/dealerId - API uses user_id, but we need dealerId for backward compatibility
					user_id: newMapping.user_id || newMapping.userId,
					userId: newMapping.user_id || newMapping.userId,
					dealerId:
						newMapping.user_id ||
						newMapping.userId ||
						newMapping.dealerId ||
						newMapping.dealer_id,
					dealer_id:
						newMapping.user_id ||
						newMapping.userId ||
						newMapping.dealer_id ||
						newMapping.dealerId,
					// Normalize serverIpId - handle both camelCase and snake_case
					serverIpId: newMapping.serverIpId || newMapping.server_ip_id,
					server_ip_id: newMapping.server_ip_id || newMapping.serverIpId,
					// Normalize other IDs for consistency
					brokerId: newMapping.brokerId || newMapping.broker_id,
					serverId: newMapping.serverId || newMapping.server_id,
					exchangeId: newMapping.exchangeId || newMapping.exchange_id,
					label: newMapping.label || '',
				};
				updateEntityMappings([...entityMappings, normalizedMapping]);
				return;
			}

			const response = await fetch(
				`${API_BASE_URL}/entity-mappings/${mappingId}`,
				{
					method: 'PUT',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(payload),
				}
			);

			if (!response.ok) {
				throw new Error(
					`Failed to update entity mapping: ${response.statusText}`
				);
			}

			const updatedMapping = await response.json();
			// Normalize the response
			const normalizedMapping = {
				...updatedMapping,
				id:
					updatedMapping.id?.toString() ||
					updatedMapping.mapping_id?.toString(),
				// Normalize userId/dealerId - API uses user_id, but we need dealerId for backward compatibility
				user_id: updatedMapping.user_id || updatedMapping.userId,
				userId: updatedMapping.user_id || updatedMapping.userId,
				dealerId:
					updatedMapping.user_id ||
					updatedMapping.userId ||
					updatedMapping.dealerId ||
					updatedMapping.dealer_id,
				dealer_id:
					updatedMapping.user_id ||
					updatedMapping.userId ||
					updatedMapping.dealer_id ||
					updatedMapping.dealerId,
				// Normalize serverIpId - handle both camelCase and snake_case
				serverIpId: updatedMapping.serverIpId || updatedMapping.server_ip_id,
				server_ip_id: updatedMapping.server_ip_id || updatedMapping.serverIpId,
				// Normalize other IDs for consistency
				brokerId: updatedMapping.brokerId || updatedMapping.broker_id,
				serverId: updatedMapping.serverId || updatedMapping.server_id,
				exchangeId: updatedMapping.exchangeId || updatedMapping.exchange_id,
				label: updatedMapping.label || '',
			};

			updateEntityMappings(
				entityMappings.map((m) =>
					m.id === mappingId.toString() ? normalizedMapping : m
				)
			);
		} catch (error) {
			console.error('Error updating entity mapping:', error);
			alert(
				error instanceof Error
					? error.message
					: 'Failed to update entity mapping'
			);
			throw error;
		}
	};

	const handleAddUser = async (dealerData, mappingData) => {
		try {
			// First create the dealer
			const newDealer = await handleAddDealer(dealerData);

			// Then create the mapping with the new dealer ID
			const mappingPayload = {
				...mappingData,
				dealerId: newDealer.dealer_id || newDealer.id,
			};
			await handleAddMapping(mappingPayload);
		} catch (error) {
			// Error already handled in individual functions
			throw error;
		}
	};

	const getBrokerName = (brokerId) => {
		const broker = brokers.find((b) => b.id === brokerId);
		return broker ? broker.name : brokerId;
	};

	const getExchangeName = (exchangeId) => {
		const exchange = exchanges.find((e) => e.id === exchangeId);
		return exchange ? exchange.name : exchangeId;
	};

	const getServerName = (serverId) => {
		const server = servers.find((s) => s.id === serverId);
		return server ? server.name : serverId;
	};

	const getServerIpAddress = (serverIpId) => {
		const serverIp = serverIps.find((ip) => ip.id === serverIpId);
		return serverIp ? serverIp.ipAddress : serverIpId;
	};

	const getDealerName = (dealerId) => {
		const dealer = dealers.find((d) => d.id === dealerId);
		return dealer ? dealer.name : dealerId;
	};

	return (
		<div
			style={{
				padding: '24px',
				backgroundColor: '#ffffff',
				minHeight: '100vh',
			}}
		>
			<div style={{ maxWidth: '1400px', margin: '0 auto' }}>
				{viewMode === 'table' ? (
					<div
						style={{
							background: 'white',
							borderRadius: '12px',
							boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
							overflow: 'hidden',
						}}
					>
						<div style={{ overflowX: 'auto' }}>
							<table
								style={{
									width: '100%',
									borderCollapse: 'collapse',
									fontSize: '14px',
								}}
							>
								<thead>
									<tr
										style={{
											backgroundColor: '#f1f5f9',
											borderBottom: '2px solid #e2e8f0',
										}}
									>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Label
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Broker
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Exchange
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Server
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Server IP
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'left',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Dealer
										</th>
										<th
											style={{
												padding: '16px',
												textAlign: 'center',
												fontWeight: '600',
												color: '#334155',
											}}
										>
											Actions
										</th>
									</tr>
								</thead>
								<tbody>
									{entityMappings.map((mapping, idx) => (
										<tr
											key={mapping.id}
											style={{
												borderBottom: '1px solid #e2e8f0',
												backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
												transition: 'background-color 0.2s ease',
											}}
											onMouseEnter={(e) => {
												e.currentTarget.style.backgroundColor = '#f1f5f9';
											}}
											onMouseLeave={(e) => {
												e.currentTarget.style.backgroundColor =
													idx % 2 === 0 ? '#ffffff' : '#f8fafc';
											}}
										>
											<td
												style={{
													padding: '14px 16px',
													color: '#1e293b',
													fontWeight: '500',
												}}
											>
												{mapping.label}
											</td>
											<td style={{ padding: '14px 16px', color: '#475569' }}>
												<span
													style={{
														background: '#dbeafe',
														color: '#1e40af',
														padding: '4px 8px',
														borderRadius: '6px',
														fontSize: '12px',
														fontWeight: '600',
													}}
												>
													{getBrokerName(mapping.brokerId)}
												</span>
											</td>
											<td style={{ padding: '14px 16px', color: '#475569' }}>
												<span
													style={{
														background: '#dbeafe',
														color: '#1e40af',
														padding: '4px 8px',
														borderRadius: '6px',
														fontSize: '12px',
														fontWeight: '600',
													}}
												>
													{getExchangeName(mapping.exchangeId)}
												</span>
											</td>
											<td style={{ padding: '14px 16px', color: '#475569' }}>
												{getServerName(mapping.serverId)}
											</td>
											<td style={{ padding: '14px 16px', color: '#475569' }}>
												<span
													style={{
														background: '#fef3c7',
														color: '#b45309',
														padding: '4px 8px',
														borderRadius: '6px',
														fontSize: '12px',
														fontWeight: '600',
														fontFamily: 'monospace',
													}}
												>
													{getServerIpAddress(mapping.serverIpId)}
												</span>
											</td>
											<td style={{ padding: '14px 16px', color: '#475569' }}>
												{getDealerName(mapping.dealerId)}
											</td>
											<td style={{ padding: '14px 16px', textAlign: 'center' }}>
												<button
													onClick={() => handleEdit(mapping)}
													style={{
														padding: '6px 12px',
														fontSize: '12px',
														fontWeight: '600',
														border: 'none',
														borderRadius: '6px',
														cursor: 'pointer',
														background: '#3b82f6',
														color: 'white',
														marginRight: '6px',
														transition: 'all 0.2s ease',
													}}
													onMouseEnter={(e) => {
														e.target.style.background = '#2563eb';
														e.target.style.transform = 'scale(1.05)';
													}}
													onMouseLeave={(e) => {
														e.target.style.background = '#3b82f6';
														e.target.style.transform = 'scale(1)';
													}}
												>
													✏️ Edit
												</button>
												<button
													onClick={() => handleDelete(mapping.id)}
													style={{
														padding: '6px 12px',
														fontSize: '12px',
														fontWeight: '600',
														border: 'none',
														borderRadius: '6px',
														cursor: 'pointer',
														background: '#ef4444',
														color: 'white',
														transition: 'all 0.2s ease',
													}}
													onMouseEnter={(e) => {
														e.target.style.background = '#dc2626';
														e.target.style.transform = 'scale(1.05)';
													}}
													onMouseLeave={(e) => {
														e.target.style.background = '#ef4444';
														e.target.style.transform = 'scale(1)';
													}}
												>
													🗑️ Delete
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<div
							style={{
								padding: '16px',
								backgroundColor: '#f8fafc',
								borderTop: '1px solid #e2e8f0',
								textAlign: 'center',
								color: '#64748b',
								fontSize: '13px',
							}}
						>
							Total: <strong>{entityMappings.length}</strong> combinations
						</div>
					</div>
				) : (
					<CombinationsTreeView
						entityMappings={entityMappings}
						brokers={brokers}
						exchanges={exchanges}
						servers={servers}
						serverIps={serverIps}
						dealers={dealers}
						onEdit={handleEdit}
						onDelete={handleDelete}
						onAddBroker={handleAddBroker}
						onEditBroker={handleEditBroker}
						onDeleteBroker={handleDeleteBroker}
						onAddServer={handleAddServer}
						onEditServer={handleEditServer}
						onDeleteServer={handleDeleteServer}
						onAddClientCode={handleAddClientCode}
						onEditClientCode={handleEditClientCode}
						onDeleteClientCode={handleDeleteClientCode}
						onAddUser={handleAddUser}
						onEditDealer={handleEditDealer}
						onDeleteDealer={handleDeleteDealer}
						onEditMapping={handleEditMapping}
						loadingBrokers={loadingBrokers}
						brokerError={brokerError}
						loadingServers={loadingServers}
						serverError={serverError}
						loadingServerIps={loadingServerIps}
						serverIpError={serverIpError}
						loadingDealers={loadingDealers}
						dealerError={dealerError}
						loadingMappings={loadingMappings}
						mappingError={mappingError}
					/>
				)}
			</div>
		</div>
	);
}

export default EntityMappingsTable;
