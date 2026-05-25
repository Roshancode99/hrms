import React, { useMemo } from 'react';
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	Cell,
	ReferenceLine,
} from 'recharts';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';

interface EquityDataPoint {
	date: string;
	equity: number;
	formattedDate: string;
}

interface UserEquityData {
	userId: string;
	equityData: EquityDataPoint[];
	color: string;
	gradientId: string;
	isProfitable: boolean;
}

interface EquityWaterfallChartProps {
	data: UserEquityData[];
	selectedUsers: string[];
	allUsers: string[];
	onUserToggle: (userId: string) => void;
	onToggleAll: () => void;
	monthName: string;
}

interface WaterfallDataPoint {
	date: string;
	formattedDate: string;
	value: number; // The actual P&L change
	start: number; // Starting position (for stacking)
	end: number; // Ending position
	cumulative: number; // Cumulative total
	isPositive: boolean;
	userId?: string;
}

const EquityWaterfallChart: React.FC<EquityWaterfallChartProps> = ({
	data,
	selectedUsers,
	allUsers,
	onUserToggle,
	onToggleAll,
	monthName,
}) => {
	// Transform equity data into waterfall format
	const waterfallData = useMemo(() => {
		if (data.length === 0) return [];

		// Filter users based on selection
		const filteredUsers =
			selectedUsers.length === 0
				? data
				: data.filter((user) => selectedUsers.includes(user.userId));

		if (filteredUsers.length === 0) return [];

		// Get all unique dates
		const dateSet = new Set<string>();
		filteredUsers.forEach((user) => {
			user.equityData.forEach((point) => dateSet.add(point.date));
		});

		const sortedDates = Array.from(dateSet).sort();

		// Calculate daily changes
		const result: WaterfallDataPoint[] = [];
		let cumulativeTotal = 0;

		sortedDates.forEach((date, index) => {
			// Sum up all users' equity for this date
			let totalEquity = 0;
			filteredUsers.forEach((user) => {
				const point = user.equityData.find((p) => p.date === date);
				if (point) {
					totalEquity += point.equity;
				}
			});

			// Calculate the change from previous day
			let dailyChange = 0;
			if (index === 0) {
				// First day - use the equity value as change from 0
				dailyChange = totalEquity;
			} else {
				// Calculate change from previous cumulative
				const previousCumulative = result[index - 1].cumulative;
				dailyChange = totalEquity - previousCumulative;
			}

			cumulativeTotal = totalEquity;

			result.push({
				date,
				formattedDate: new Date(date).toLocaleDateString('en-US', {
					month: 'short',
					day: 'numeric',
				}),
				value: Math.abs(dailyChange),
				start: dailyChange >= 0 ? cumulativeTotal - dailyChange : cumulativeTotal,
				end: cumulativeTotal,
				cumulative: cumulativeTotal,
				isPositive: dailyChange >= 0,
			});
		});

		return result;
	}, [data, selectedUsers]);

	const CustomTooltip = ({
		active,
		payload,
	}: {
		active?: boolean;
		payload?: Array<{ payload: WaterfallDataPoint }>;
	}) => {
		if (active && payload && payload.length > 0) {
			const data = payload[0].payload as WaterfallDataPoint;

			return (
				<motion.div
					initial={{ opacity: 0, scale: 0.8 }}
					animate={{ opacity: 1, scale: 1 }}
					className='bg-gray-900 text-white p-3 rounded-sm shadow-lg border border-gray-700'
				>
					<div className='text-xs font-medium mb-2 text-gray-300'>
						{data.formattedDate}
					</div>
					<div className='space-y-1'>
						<div className='flex items-center justify-between gap-4 text-xs'>
							<span className='text-gray-400'>Daily P&L:</span>
							<span
								className={`font-medium ${
									data.isPositive ? 'text-green-400' : 'text-red-400'
								}`}
							>
								{data.isPositive ? '+' : '-'}₹
								{data.value.toLocaleString('en-IN', {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}
							</span>
						</div>
						<div className='flex items-center justify-between gap-4 text-xs border-t border-gray-700 pt-1'>
							<span className='text-gray-400'>equity:</span>
							<span
								className={`font-medium ${
									data.cumulative >= 0 ? 'text-green-400' : 'text-red-400'
								}`}
							>
								₹
								{data.cumulative.toLocaleString('en-IN', {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}
							</span>
						</div>
					</div>
				</motion.div>
			);
		}
		return null;
	};

	const UserChip = ({ userId }: { userId: string }) => {
		const isSelected =
			selectedUsers.length === 0 || selectedUsers.includes(userId);
		const userIndex = data.findIndex((u) => u.userId === userId);

		const chipColors = [
			'#3b82f6', // Blue
			'#10b981', // Green
			'#f59e0b', // Amber
			'#ef4444', // Red
			'#8b5cf6', // Purple
			'#06b6d4', // Cyan
			'#f97316', // Orange
			'#84cc16', // Lime
			'#ec4899', // Pink
			'#6366f1', // Indigo
		];

		const chipColor = chipColors[userIndex % chipColors.length];

		return (
			<button
				onClick={() => onUserToggle(userId)}
				className={`px-2.5 py-1 text-xs font-medium transition-colors border ${
					isSelected
						? 'bg-gray-900 text-white border-gray-900'
						: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
				}`}
			>
				<div className='flex items-center gap-1.5'>
					<div
						className='w-2 h-2 rounded-full'
						style={{ backgroundColor: chipColor }}
					/>
					<span>{userId}</span>
				</div>
			</button>
		);
	};

	// Calculate statistics
	const stats = useMemo(() => {
		if (waterfallData.length === 0) {
			return {
				totalPnL: 0,
				positiveChanges: 0,
				negativeChanges: 0,
				winRate: 0,
			};
		}

		const totalPnL = waterfallData[waterfallData.length - 1]?.cumulative || 0;
		const positiveChanges = waterfallData.filter((d) => d.isPositive).length;
		const negativeChanges = waterfallData.filter((d) => !d.isPositive).length;
		const winRate =
			waterfallData.length > 0
				? (positiveChanges / waterfallData.length) * 100
				: 0;

		return {
			totalPnL,
			positiveChanges,
			negativeChanges,
			winRate,
		};
	}, [waterfallData]);

	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className='bg-white'
		>
			{/* Header */}
			<div className='flex items-center justify-between mb-4'>
				<div>
					<h3 className='text-sm font-medium text-gray-900 mb-0.5'>
						{monthName} - Waterfall Analysis
					</h3>
					<p className='text-xs text-gray-500'>Daily P&L Breakdown</p>
				</div>

				{/* Toggle All Button */}
				<button
					onClick={onToggleAll}
					className={`px-3 py-1.5 text-xs font-medium transition-colors border ${
						selectedUsers.length === 0
							? 'bg-gray-900 text-white border-gray-900'
							: 'bg-white text-gray-600 border-gray-300 hover:border-gray-900'
					}`}
				>
					<div className='flex items-center gap-1.5'>
						<Users className='w-3 h-3' />
						All Users
					</div>
				</button>
			</div>

			{/* User Filter Chips */}
			<div className='flex flex-wrap gap-1.5 mb-4'>
				{allUsers.map((userId) => (
					<UserChip
						key={userId}
						userId={userId}
					/>
				))}
			</div>

			{/* Statistics */}
			<div className='grid grid-cols-4 gap-4 mb-4'>
				<div className='bg-gray-50 p-3 rounded-lg border border-gray-200'>
					<div className='text-xs text-gray-500 mb-1'>Total P&L</div>
					<div
						className={`text-lg font-bold ${
							stats.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'
						}`}
					>
						{stats.totalPnL >= 0 ? '+' : ''}₹
						{stats.totalPnL.toLocaleString('en-IN', {
							minimumFractionDigits: 2,
							maximumFractionDigits: 2,
						})}
					</div>
				</div>
				<div className='bg-green-50 p-3 rounded-lg border border-green-200'>
					<div className='text-xs text-green-700 mb-1'>Positive Days</div>
					<div className='text-lg font-bold text-green-600'>
						{stats.positiveChanges}
					</div>
				</div>
				<div className='bg-red-50 p-3 rounded-lg border border-red-200'>
					<div className='text-xs text-red-700 mb-1'>Negative Days</div>
					<div className='text-lg font-bold text-red-600'>
						{stats.negativeChanges}
					</div>
				</div>
				<div className='bg-blue-50 p-3 rounded-lg border border-blue-200'>
					<div className='text-xs text-blue-700 mb-1'>Win Rate</div>
					<div className='text-lg font-bold text-blue-600'>
						{stats.winRate.toFixed(1)}%
					</div>
				</div>
			</div>

			{/* Waterfall Chart */}
			<div className='bg-gray-50 p-4 border border-gray-200'>
				<ResponsiveContainer
					width='100%'
					height={400}
				>
					<BarChart
						data={waterfallData}
						margin={{ top: 20, right: 30, left: 60, bottom: 60 }}
					>
						<defs>
							<linearGradient
								id='positiveGradient'
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<stop
									offset='0%'
									stopColor='#10b981'
									stopOpacity={0.9}
								/>
								<stop
									offset='100%'
									stopColor='#059669'
									stopOpacity={0.9}
								/>
							</linearGradient>
							<linearGradient
								id='negativeGradient'
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<stop
									offset='0%'
									stopColor='#ef4444'
									stopOpacity={0.9}
								/>
								<stop
									offset='100%'
									stopColor='#dc2626'
									stopOpacity={0.9}
								/>
							</linearGradient>
						</defs>
						<CartesianGrid
							strokeDasharray='3 3'
							stroke='#e5e7eb'
						/>
						<XAxis
							dataKey='formattedDate'
							tick={{ fontSize: 11, fill: '#6b7280' }}
							tickLine={{ stroke: '#e5e7eb' }}
							angle={-45}
							textAnchor='end'
							height={80}
						/>
						<YAxis
							tick={{ fontSize: 12, fill: '#6b7280' }}
							tickLine={{ stroke: '#e5e7eb' }}
							tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
							label={{
								value: 'Cumulative P&L',
								angle: -90,
								position: 'insideLeft',
								style: { fontSize: '12px', fill: '#6b7280', fontWeight: '500' },
							}}
						/>
						<Tooltip content={<CustomTooltip />} />
						<ReferenceLine
							y={0}
							stroke='#94a3b8'
							strokeWidth={2}
							strokeDasharray='5 5'
						/>
						{/* Invisible bar for positioning */}
						<Bar
							dataKey='start'
							stackId='stack'
							fill='transparent'
						/>
						{/* Visible bar showing the change */}
						<Bar
							dataKey='value'
							stackId='stack'
							radius={[4, 4, 0, 0]}
						>
							{waterfallData.map((entry, index) => (
								<Cell
									key={`cell-${index}`}
									fill={
										entry.isPositive
											? 'url(#positiveGradient)'
											: 'url(#negativeGradient)'
									}
									stroke={entry.isPositive ? '#059669' : '#dc2626'}
									strokeWidth={1}
								/>
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>

			{/* Legend */}
			<div className='mt-4 flex items-center justify-center gap-6 text-xs text-gray-600'>
				<div className='flex items-center gap-2'>
					<div className='w-4 h-4 bg-gradient-to-b from-green-500 to-green-600 rounded' />
					<span>Positive P&L</span>
				</div>
				<div className='flex items-center gap-2'>
					<div className='w-4 h-4 bg-gradient-to-b from-red-500 to-red-600 rounded' />
					<span>Negative P&L</span>
				</div>
			</div>
		</motion.div>
	);
};

export default EquityWaterfallChart;

