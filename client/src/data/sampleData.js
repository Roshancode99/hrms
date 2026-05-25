// Dummy data for Trading Infrastructure with hierarchical structure
export const dummyHierarchyData = [
	{
		broker: {
			id: 'BRK001',
			name: 'AlphaBroker',
			code: 'AB',
		},
		exchanges: [
			{
				exchange: {
					id: 'EXC001',
					name: 'NSE',
					code: 'NSE',
				},
				servers: [
					{
						server: {
							id: 'SRV001',
							name: 'NSE-Prod-1',
							code: 'NSE-P1',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP001',
									ipAddress: '192.168.1.10',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP001',
											label: 'Alpha NSE Route 1',
											brokerId: 'BRK001',
											exchangeId: 'EXC001',
											serverId: 'SRV001',
											serverIpId: 'IP001',
											dealerId: 'DEAL001',
										},
										dealer: {
											id: 'DEAL001',
											name: 'DealerOne',
											code: 'D1',
										},
									},
									{
										mapping: {
											id: 'MAP002',
											label: 'Alpha NSE Route 1 - Backup',
											brokerId: 'BRK001',
											exchangeId: 'EXC001',
											serverId: 'SRV001',
											serverIpId: 'IP001',
											dealerId: 'DEAL002',
										},
										dealer: {
											id: 'DEAL002',
											name: 'DealerTwo',
											code: 'D2',
										},
									},
								],
							},
							{
								serverIp: {
									id: 'IP002',
									ipAddress: '192.168.1.11',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP003',
											label: 'Alpha NSE Route 2',
											brokerId: 'BRK001',
											exchangeId: 'EXC001',
											serverId: 'SRV001',
											serverIpId: 'IP002',
											dealerId: 'DEAL001',
										},
										dealer: {
											id: 'DEAL001',
											name: 'DealerOne',
											code: 'D1',
										},
									},
								],
							},
						],
					},
					{
						server: {
							id: 'SRV002',
							name: 'NSE-Prod-2',
							code: 'NSE-P2',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP003',
									ipAddress: '192.168.2.10',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP004',
											label: 'Alpha NSE Backup',
											brokerId: 'BRK001',
											exchangeId: 'EXC001',
											serverId: 'SRV002',
											serverIpId: 'IP003',
											dealerId: 'DEAL001',
										},
										dealer: {
											id: 'DEAL001',
											name: 'DealerOne',
											code: 'D1',
										},
									},
								],
							},
						],
					},
				],
			},
			{
				exchange: {
					id: 'EXC002',
					name: 'BSE',
					code: 'BSE',
				},
				servers: [
					{
						server: {
							id: 'SRV003',
							name: 'BSE-Prod-1',
							code: 'BSE-P1',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP004',
									ipAddress: '10.0.0.50',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP005',
											label: 'Alpha BSE Primary',
											brokerId: 'BRK001',
											exchangeId: 'EXC002',
											serverId: 'SRV003',
											serverIpId: 'IP004',
											dealerId: 'DEAL003',
										},
										dealer: {
											id: 'DEAL003',
											name: 'DealerThree',
											code: 'D3',
										},
									},
								],
							},
						],
					},
				],
			},
		],
	},
	{
		broker: {
			id: 'BRK002',
			name: 'BetaBroker',
			code: 'BB',
		},
		exchanges: [
			{
				exchange: {
					id: 'EXC001',
					name: 'NSE',
					code: 'NSE',
				},
				servers: [
					{
						server: {
							id: 'SRV001',
							name: 'NSE-Prod-1',
							code: 'NSE-P1',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP001',
									ipAddress: '192.168.1.10',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP006',
											label: 'Beta NSE Route 1',
											brokerId: 'BRK002',
											exchangeId: 'EXC001',
											serverId: 'SRV001',
											serverIpId: 'IP001',
											dealerId: 'DEAL002',
										},
										dealer: {
											id: 'DEAL002',
											name: 'DealerTwo',
											code: 'D2',
										},
									},
								],
							},
						],
					},
				],
			},
			{
				exchange: {
					id: 'EXC003',
					name: 'MCX',
					code: 'MCX',
				},
				servers: [
					{
						server: {
							id: 'SRV004',
							name: 'MCX-Prod-1',
							code: 'MCX-P1',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP005',
									ipAddress: '10.0.1.50',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP007',
											label: 'Beta MCX Futures',
											brokerId: 'BRK002',
											exchangeId: 'EXC003',
											serverId: 'SRV004',
											serverIpId: 'IP005',
											dealerId: 'DEAL004',
										},
										dealer: {
											id: 'DEAL004',
											name: 'DealerFour',
											code: 'D4',
										},
									},
								],
							},
						],
					},
				],
			},
		],
	},
	{
		broker: {
			id: 'BRK003',
			name: 'ZenithBroker',
			code: 'ZB',
		},
		exchanges: [
			{
				exchange: {
					id: 'EXC004',
					name: 'NCDEX',
					code: 'NCDEX',
				},
				servers: [
					{
						server: {
							id: 'SRV005',
							name: 'NCDEX-Prod-1',
							code: 'NCDEX-P1',
						},
						serverIps: [
							{
								serverIp: {
									id: 'IP006',
									ipAddress: '10.0.2.50',
								},
								mappings: [
									{
										mapping: {
											id: 'MAP008',
											label: 'Zenith NCDEX Commodities',
											brokerId: 'BRK003',
											exchangeId: 'EXC004',
											serverId: 'SRV005',
											serverIpId: 'IP006',
											dealerId: 'DEAL001',
										},
										dealer: {
											id: 'DEAL001',
											name: 'DealerOne',
											code: 'D1',
										},
									},
									{
										mapping: {
											id: 'MAP009',
											label: 'Zenith NCDEX Secondary',
											brokerId: 'BRK003',
											exchangeId: 'EXC004',
											serverId: 'SRV005',
											serverIpId: 'IP006',
											dealerId: 'DEAL003',
										},
										dealer: {
											id: 'DEAL003',
											name: 'DealerThree',
											code: 'D3',
										},
									},
								],
							},
						],
					},
				],
			},
		],
	},
];

// Flat versions for EntityMappingsTable component
export const brokers = [
	{ id: 'BRK001', name: 'AlphaBroker', code: 'AB' },
	{ id: 'BRK002', name: 'BetaBroker', code: 'BB' },
	{ id: 'BRK003', name: 'ZenithBroker', code: 'ZB' },
];

export const exchanges = [
	{ id: 'EXC001', name: 'NSE', code: 'NSE' },
	{ id: 'EXC002', name: 'BSE', code: 'BSE' },
	{ id: 'EXC003', name: 'MCX', code: 'MCX' },
	{ id: 'EXC004', name: 'NCDEX', code: 'NCDEX' },
];

export const servers = [
	{ id: 'SRV001', name: 'NSE-Prod-1', code: 'NSE-P1' },
	{ id: 'SRV002', name: 'NSE-Prod-2', code: 'NSE-P2' },
	{ id: 'SRV003', name: 'BSE-Prod-1', code: 'BSE-P1' },
	{ id: 'SRV004', name: 'MCX-Prod-1', code: 'MCX-P1' },
	{ id: 'SRV005', name: 'NCDEX-Prod-1', code: 'NCDEX-P1' },
];

export const serverIps = [
	{ id: 'IP001', ipAddress: '192.168.1.10' },
	{ id: 'IP002', ipAddress: '192.168.1.11' },
	{ id: 'IP003', ipAddress: '192.168.2.10' },
	{ id: 'IP004', ipAddress: '10.0.0.50' },
	{ id: 'IP005', ipAddress: '10.0.1.50' },
	{ id: 'IP006', ipAddress: '10.0.2.50' },
];

export const dealers = [
	{ id: 'DEAL001', name: 'DealerOne', code: 'D1' },
	{ id: 'DEAL002', name: 'DealerTwo', code: 'D2' },
	{ id: 'DEAL003', name: 'DealerThree', code: 'D3' },
	{ id: 'DEAL004', name: 'DealerFour', code: 'D4' },
];

export const entityMappings = [
	{
		id: 'MAP001',
		
		label: 'Alpha NSE Route 1',
		brokerId: 'BRK001',
		exchangeId: 'EXC001',
		serverId: 'SRV001',
		serverIpId: 'IP001',
		dealerId: 'DEAL001',
	},
	{
		id: 'MAP002',
		label: 'Alpha NSE Route 1 - Backup',
		brokerId: 'BRK001',
		exchangeId: 'EXC001',
		serverId: 'SRV001',
		serverIpId: 'IP001',
		dealerId: 'DEAL002',
	},
	{
		id: 'MAP003',
		label: 'Alpha NSE Route 2',
		brokerId: 'BRK001',
		exchangeId: 'EXC001',
		serverId: 'SRV001',
		serverIpId: 'IP002',
		dealerId: 'DEAL001',
	},
	{
		id: 'MAP004',
		label: 'Alpha NSE Backup',
		brokerId: 'BRK001',
		exchangeId: 'EXC001',
		serverId: 'SRV002',
		serverIpId: 'IP003',
		dealerId: 'DEAL001',
	},
	{
		id: 'MAP005',
		label: 'Alpha BSE Primary',
		brokerId: 'BRK001',
		exchangeId: 'EXC002',
		serverId: 'SRV003',
		serverIpId: 'IP004',
		dealerId: 'DEAL003',
	},
	{
		id: 'MAP006',
		label: 'Beta NSE Route 1',
		brokerId: 'BRK002',
		exchangeId: 'EXC001',
		serverId: 'SRV001',
		serverIpId: 'IP001',
		dealerId: 'DEAL002',
	},
	{
		id: 'MAP007',
		label: 'Beta MCX Futures',
		brokerId: 'BRK002',
		exchangeId: 'EXC003',
		serverId: 'SRV004',
		serverIpId: 'IP005',
		dealerId: 'DEAL004',
	},
	{
		id: 'MAP008',
		label: 'Zenith NCDEX Commodities',
		brokerId: 'BRK003',
		exchangeId: 'EXC004',
		serverId: 'SRV005',
		serverIpId: 'IP006',
		dealerId: 'DEAL001',
	},
	{
		id: 'MAP009',
		label: 'Zenith NCDEX Secondary',
		brokerId: 'BRK003',
		exchangeId: 'EXC004',
		serverId: 'SRV005',
		serverIpId: 'IP006',
		dealerId: 'DEAL003',
	},
];
