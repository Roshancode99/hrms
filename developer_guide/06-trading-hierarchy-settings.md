# Trading Hierarchy Settings: Entity Mappings Management System

## Executive Summary

The Trading Hierarchy Settings (accessible via `/trading/hierarchy` route, labeled as "new Settings" in the navigation) represents a comprehensive entity relationship management system that orchestrates the complex hierarchical structure of trading infrastructure. This sophisticated component manages the multi-dimensional raelationships between brokers, exchanges, servers, server IPs (client codes), dealers (users), and their combinations through an intuitive dual-view interface (Tree View and Table View) with full CRUD capabilities and real-time API integration.

---

## 1. Architectural Overview

### 1.1 System Architecture

The Trading Hierarchy Settings is architected as a **hierarchical entity management system** that implements:

- **Frontend Layer**: React functional components with hooks-based state management
- **API Integration**: RESTful microservice endpoints at `https://microservice.bullscatch.com/api/data/broker_hierarchy`
- **Dual View Modes**: Tree View (hierarchical visualization) and Table View (tabular data representation)
- **Entity Management**: Full CRUD operations for brokers, servers, server IPs, dealers, and entity mappings
- **Data Normalization**: Automatic field mapping between API responses (snake_case) and component state (camelCase)

### 1.2 Component Hierarchy

```
TradingHierarchy (Route Component in App.tsx)
└── EntityMappingsTable (Main Container)
    ├── CombinationsTreeView (Tree View Mode)
    │   ├── BrokerHistoryModal (Broker Change History)
    │   └── EntityHistoryModal (Entity Change History)
    └── Table View (Direct Rendering)
```

### 1.3 Route Configuration

The feature is accessible through the following route configuration:

```56:69:client/src/App.tsx
const TradingHierarchy = () => {
	const [entityMappingsList, setEntityMappingsList] = useState(entityMappings);

	return (
		<EntityMappingsTable
			entityMappings={entityMappingsList}
			setEntityMappings={setEntityMappingsList}
			brokers={brokers}
			exchanges={exchanges}
			servers={servers}
			serverIps={serverIps}
			dealers={dealers}
		/>
	);
};
```

Navigation link configuration:

```96:99:client/src/components/TradingLayout.tsx
		{
			path: '/trading/hierarchy',
			icon: TreePine,
			label: 'new Settings',
		},
```

---

## 2. Core Entities & Data Models

### 2.1 Entity Mapping Structure

An **Entity Mapping** represents a complete trading path combination:

```typescript
interface EntityMapping {
    id: string | number;
    label: string;
    brokerId: number | string;
    exchangeId: number | string;
    serverId: number | string;
    serverIpId: number | string;
    dealerId: number | string;  // Also referred to as userId
    // Normalized fields for API compatibility
    broker_id?: number;
    exchange_id?: number;
    server_id?: number;
    server_ip_id?: number;
    user_id?: number;
    dealer_id?: number;
}
```

### 2.2 Broker Entity

```typescript
interface Broker {
    id: string | number;
    broker_id: number;
    name: string;
    margin_rate: number;      // Also: margin
    interest_rate: number;    // Also: interest
    broker_sharing?: number;
    settings?: {
        timezone?: string;
        currency?: string;
    };
    current_state?: any;
    history?: any[];
}
```

### 2.3 Server Entity

```typescript
interface Server {
    id: string | number;
    server_id: number;
    broker_id: number;
    server_name: string;      // Also: name
    code?: string;
    exchange_id?: number | string;
    server_cost: number;      // Also: server_rent
    server_rent?: number;
    line_charge?: number;
    rack_charge?: number;
    current_state?: any;
    history?: any[];
}
```

### 2.4 Server IP (Client Code) Entity

```typescript
interface ServerIp {
    id: string | number;
    server_ip_id: number;
    server_id: number;
    ipAddress: string;        // Also: ip_address, client_code
    client_name: string;      // Also: name
    client_code: string;      // Also: code
    nismCertNumber?: string; // Also: nism_cert_number
    nismCertFileName?: string; // Also: nism_cert_file_name
    file?: File;              // For file uploads
    current_state?: any;
    history?: any[];
}
```

### 2.5 Dealer (User) Entity

```typescript
interface Dealer {
    id: string | number;
    user_id: number;          // Also: dealer_id
    dealer_id?: number;
    server_ip_id: number;
    username: string;         // Also: name
    user_id: string | number; // Also: code
    employee?: string;
    current_state?: any;
    history?: any[];
}
```

---

## 3. API Integration & Data Flow

### 3.1 API Base URL

All API calls are made to:
```
https://microservice.bullscatch.com/api/data/broker_hierarchy
```

### 3.2 Data Fetching Strategy

The component implements **parallel data fetching** using multiple `useEffect` hooks:

```44:97:client/src/components/EntityMappingsTable.jsx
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
```

### 3.3 Data Normalization Pattern

The component implements a **sophisticated normalization strategy** to handle API response variations:

1. **Field Name Mapping**: Handles both `snake_case` (API) and `camelCase` (component) formats
2. **Type Conversion**: Automatically converts string IDs to numbers where needed
3. **Fallback Values**: Provides default values for missing fields
4. **Backward Compatibility**: Maintains support for legacy field names

Example normalization for entity mappings:

```254:279:client/src/components/EntityMappingsTable.jsx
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
```

### 3.4 API Endpoints

#### Brokers
- `GET /brokers` - Fetch all brokers
- `POST /brokers` - Create new broker
- `PUT /brokers/{id}` - Update broker
- `DELETE /brokers/{id}` - Delete broker

#### Servers
- `GET /servers` - Fetch all servers
- `POST /servers` - Create new server
- `PUT /servers/{id}` - Update server
- `DELETE /servers/{id}` - Delete server

#### Server IPs (Client Codes)
- `GET /server-ips` - Fetch all server IPs
- `POST /server-ips` - Create new server IP (multipart/form-data)
- `PUT /server-ips/{id}` - Update server IP (multipart/form-data)
- `DELETE /server-ips/{id}` - Delete server IP

#### Users/Dealers
- `GET /users` - Fetch all users/dealers
- `POST /users` - Create new user/dealer (multipart/form-data)
- `PUT /users/{id}` - Update user/dealer (multipart/form-data)
- `DELETE /users/{id}` - Delete user/dealer

#### Entity Mappings
- `GET /entity-mappings` - Fetch all entity mappings
- `POST /entity-mappings` - Create new entity mapping
- `PUT /entity-mappings/{id}` - Update entity mapping
- `DELETE /entity-mappings/{id}` - Delete entity mapping

---

## 4. View Modes

### 4.1 Table View

The **Table View** provides a flat, tabular representation of all entity mappings:

```1246:1485:client/src/components/EntityMappingsTable.jsx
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
```

**Features:**
- Displays all mappings in a single scrollable table
- Color-coded badges for brokers, exchanges, and server IPs
- Inline edit and delete actions
- Row hover effects for better UX
- Total count display

### 4.2 Tree View

The **Tree View** provides a hierarchical visualization through the `CombinationsTreeView` component:

```1486:1519:client/src/components/EntityMappingsTable.jsx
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
```

**Tree View Features:**
- **Hierarchical Navigation**: Drill down from Broker → Server → Client Code → Dealer
- **Selection-Based Display**: Shows related entities based on current selection
- **Inline CRUD Operations**: Add, edit, delete entities at each level
- **History Tracking**: View change history for brokers and entities
- **Visual Hierarchy**: Clear parent-child relationships

---

## 5. CRUD Operations

### 5.1 Entity Mapping Operations

#### Create Entity Mapping

```typescript
const handleAddMapping = async (mappingData) => {
    const payload = {
        label: mappingData.label,
        broker_id: mappingData.brokerId,
        exchange_id: mappingData.exchangeId,
        server_id: mappingData.serverId,
        server_ip_id: mappingData.serverIpId,
        user_id: mappingData.dealerId || mappingData.userId,
    };
    
    const response = await fetch(`${API_BASE_URL}/entity-mappings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
};
```

#### Update Entity Mapping

```typescript
const handleEditMapping = async (mappingId, mappingData) => {
    const payload = {
        label: mappingData.label,
        broker_id: mappingData.brokerId,
        exchange_id: mappingData.exchangeId,
        server_id: mappingData.serverId,
        server_ip_id: mappingData.serverIpId,
        user_id: mappingData.dealerId || mappingData.userId,
    };
    
    const response = await fetch(`${API_BASE_URL}/entity-mappings/${mappingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
};
```

#### Delete Entity Mapping

```318:348:client/src/components/EntityMappingsTable.jsx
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
```

### 5.2 Broker Operations

#### Create Broker

```351:406:client/src/components/EntityMappingsTable.jsx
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
```

### 5.3 Server IP Operations (with File Upload)

Server IP operations use `FormData` for multipart/form-data requests to support file uploads:

```635:723:client/src/components/EntityMappingsTable.jsx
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
```

---

## 6. State Management

### 6.1 Loading States

The component maintains separate loading states for each entity type:

```24:42:client/src/components/EntityMappingsTable.jsx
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
```

### 6.2 View Mode State

```298:298:client/src/components/EntityMappingsTable.jsx
	const [viewMode, setViewMode] = useState('tree');
```

The view mode can be toggled between `'tree'` and `'table'` to switch between hierarchical and tabular views.

### 6.3 Modal State Management

```296:297:client/src/components/EntityMappingsTable.jsx
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingMapping, setEditingMapping] = useState(null);
```

---

## 7. Error Handling

### 7.1 Error State Management

Each entity type has its own error state that captures API errors:

```typescript
// Error states are set during fetch operations
catch (error) {
    console.error('Error fetching brokers:', error);
    setBrokerError(
        error instanceof Error ? error.message : 'Failed to fetch brokers'
    );
}
```

### 7.2 User-Facing Error Messages

Errors are displayed to users through:
- **Alert dialogs** for critical operations (delete, create, update)
- **Error state indicators** in the UI (passed to child components)
- **Console logging** for debugging

---

## 8. History Tracking

The system supports **change history tracking** for entities:

### 8.1 History Payload Structure

When creating or updating entities, history can be included:

```typescript
{
    // ... entity fields ...
    current_state: {
        // Current state snapshot
    },
    history: [
        {
            timestamp: string,
            changes: object,
            changed_by: string,
        }
    ]
}
```

### 8.2 History Modals

The Tree View includes history modals:
- **BrokerHistoryModal**: Displays broker change history
- **EntityHistoryModal**: Displays entity change history

---

## 9. User Interface Features

### 9.1 View Toggle

Users can switch between Tree View and Table View modes (implementation depends on UI controls).

### 9.2 Inline Actions

- **Edit**: Opens modal with pre-filled form data
- **Delete**: Confirms before deletion, then removes from API and local state
- **Add**: Opens empty form modal for new entity creation

### 9.3 Visual Indicators

- **Color-coded badges** for different entity types
- **Loading indicators** during API operations
- **Error messages** displayed when operations fail
- **Hover effects** for better interactivity

---

## 10. Best Practices & Patterns

### 10.1 Data Normalization

Always normalize API responses to ensure consistent data structure throughout the component.

### 10.2 Error Handling

Always wrap API calls in try-catch blocks and provide user-friendly error messages.

### 10.3 State Updates

After successful API operations, update both local state and parent state (if applicable):

```typescript
const updateEntityMappings = (newMappings) => {
    setEntityMappings(newMappings);
    if (parentSetEntityMappings) {
        parentSetEntityMappings(newMappings);
    }
};
```

### 10.4 Confirmation Dialogs

Always confirm destructive operations (delete) before execution:

```typescript
if (!window.confirm('Are you sure you want to delete this item?')) {
    return;
}
```

---

## 11. Integration Points

### 11.1 Trading Data Entry

The entity mappings are used in `TradingDataEntryDev` for:
- Populating dropdown options
- Validating trading entries
- Linking entries to the correct broker/server/dealer hierarchy

### 11.2 Trading Settings

The hierarchy settings complement the main Trading Settings page (`/trading/settings`), providing a more detailed view of entity relationships.

---

## 12. Future Enhancements

Potential improvements:
1. **Bulk Operations**: Add/edit/delete multiple entities at once
2. **Advanced Filtering**: Filter mappings by broker, exchange, date range
3. **Export Functionality**: Export hierarchy data to CSV/Excel
4. **Search Functionality**: Search across all entities
5. **Validation Rules**: Enforce business rules (e.g., unique combinations)
6. **Audit Trail**: Enhanced history tracking with user attribution
7. **Permissions**: Role-based access control for CRUD operations

---

## 13. Troubleshooting

### Common Issues

1. **Data Not Loading**: Check API endpoint availability and network connectivity
2. **Normalization Errors**: Verify API response structure matches expected format
3. **State Sync Issues**: Ensure parent state updates are called after local state updates
4. **File Upload Failures**: Verify FormData is properly constructed and file size limits

### Debugging Tips

- Check browser console for API errors
- Verify network tab for request/response details
- Inspect component state using React DevTools
- Validate data normalization in API response handlers

---

## Conclusion

The Trading Hierarchy Settings feature provides a comprehensive solution for managing complex trading infrastructure relationships. Through its dual-view interface, robust API integration, and extensive CRUD capabilities, it enables efficient management of brokers, servers, client codes, dealers, and their combinations, forming the foundation for accurate trading data entry and analytics.

