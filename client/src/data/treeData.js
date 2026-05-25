// src/data/treeData.js

export const brokerTree = [
	{
		id: 'BRK001',
		name: 'AlphaBroker',
		servers: [
			{
				id: 'SRV001',
				name: 'NSE-Prod-1',
				clientCodes: [
					{
						id: 'CC001',
						code: '1001',
						users: [
							{ id: 'USR001', uid: 'U1001' },
							{ id: 'USR002', uid: 'U1002' },
						],
					},
					{
						id: 'CC002',
						code: '1002',
						users: [
							{ id: 'USR003', uid: 'U2001' },
						],
					},
				],
			},
			{
				id: 'SRV002',
				name: 'NSE-Prod-2',
				clientCodes: [
					{
						id: 'CC003',
						code: '2001',
						users: [
							{ id: 'USR004', uid: 'U3001' },
						],
					},
				],
			},
		],
	},
	{
		id: 'BRK002',
		name: 'ZenithBroker',
		servers: [
			{
				id: 'SRV003',
				name: 'MCX-Main-1',
				clientCodes: [
					{
						id: 'CC004',
						code: '3001',
						users: [
							{ id: 'USR005', uid: 'U4001' },
							{ id: 'USR006', uid: 'U4002' },
						],
					},
				],
			},
		],
	},
];

