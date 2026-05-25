import React, { useMemo } from 'react';
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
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

interface EquityCurvesProps {
	data: UserEquityData[];
	selectedUsers: string[];
	allUsers: string[];
	onUserToggle: (userId: string) => void;
	onToggleAll: () => void;
	monthName: string;
}

const EquityCurves: React.FC<EquityCurvesProps> = ({
	data,
	selectedUsers,
	allUsers,
	onUserToggle,
	onToggleAll,
	monthName,
}) => {
	const chartData = useMemo(() => {
		if (data.length === 0) return [];

		const dateSet = new Set<string>();
		data.forEach((user) => {
			user.equityData.forEach((point) => dateSet.add(point.date));
		});

		const sortedDates = Array.from(dateSet).sort();

		return sortedDates.map((date) => {
			const dataPoint: Record<string, string | number | null> = {
				date,
				formattedDate: new Date(date).toLocaleDateString(),
			};

			data.forEach((user) => {
				const point = user.equityData.find((p) => p.date === date);
				dataPoint[user.userId] = point ? point.equity : null;
			});

			return dataPoint;
		});
	}, [data]);

	const CustomTooltip = ({
		active,
		payload,
		label,
	}: {
		active?: boolean;
		payload?: { dataKey: string; value: number; color: string }[];
		label?: string;
	}) => {
		if (active && payload && payload.length > 0) {
			return (
				<motion.div
					initial={{ opacity: 0, scale: 0.8 }}
					animate={{ opacity: 1, scale: 1 }}
					className='bg-gray-900 text-white p-2 rounded-sm shadow-lg border border-gray-700 max-w-xs'
				>
					<div className='text-xs font-medium mb-1 text-gray-300'>
						{label && typeof label === 'string'
							? new Date(label).toLocaleDateString('en-US', {
									month: 'short',
									day: 'numeric',
							  })
							: ''}
					</div>
					<div className='space-y-0.5 max-h-32 overflow-y-auto'>
						{payload
							.slice(0, 10)
							.map(
								(
									entry: { dataKey: string; value: number; color: string },
									index: number
								) => (
									<div
										key={index}
										className='flex items-center gap-1.5 text-xs'
									>
										<div
											className='w-2 h-2 rounded-full'
											style={{ backgroundColor: entry.color }}
										/>
										<span className='text-gray-300 truncate'>
											{entry.dataKey}:
										</span>
										<span
											className={`font-medium ${
												entry.value >= 0 ? 'text-green-400' : 'text-red-400'
											}`}
										>
											₹{entry.value?.toLocaleString() || 'N/A'}
										</span>
									</div>
								)
							)}
						{payload.length > 10 && (
							<div className='text-xs text-gray-400 pt-1 border-t border-gray-700'>
								+{payload.length - 10} more users
							</div>
						)}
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

	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className='bg-white'
		>
			
			<div className='flex items-center justify-between mb-4'>
				<div>
					<h3 className='text-sm font-medium text-gray-900 mb-0.5'>
						{monthName}
					</h3>
					<p className='text-xs text-gray-500'>Performance Analysis</p>
				</div>

				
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

			
			<div className='flex flex-wrap gap-1.5 mb-4'>
				{allUsers.map((userId) => (
					<UserChip
						key={userId}
						userId={userId}
					/>
				))}
			</div>

			
			<div className='bg-gray-50 p-4 border border-gray-200'>
				<ResponsiveContainer
					width='100%'
					height={350}
				>
					<LineChart
						data={chartData}
						margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
					>
						<defs>
							{data.map((user, index) => {
								const colorPalette = [
									{ start: '#3b82f6', end: '#1d4ed8' }, // Blue
									{ start: '#10b981', end: '#059669' }, // Green
									{ start: '#f59e0b', end: '#d97706' }, // Amber
									{ start: '#ef4444', end: '#dc2626' }, // Red
									{ start: '#8b5cf6', end: '#7c3aed' }, // Purple
									{ start: '#06b6d4', end: '#0891b2' }, // Cyan
									{ start: '#f97316', end: '#ea580c' }, // Orange
									{ start: '#84cc16', end: '#65a30d' }, // Lime
									{ start: '#ec4899', end: '#db2777' }, // Pink
									{ start: '#6366f1', end: '#4f46e5' }, // Indigo
								];

								const colors = colorPalette[index % colorPalette.length];

								return (
									<linearGradient
										key={user.gradientId}
										id={user.gradientId}
										x1='0'
										y1='0'
										x2='1'
										y2='0'
									>
										<stop
											offset='0%'
											stopColor={colors.start}
										/>
										<stop
											offset='100%'
											stopColor={colors.end}
										/>
									</linearGradient>
								);
							})}
						</defs>
						<CartesianGrid
							strokeDasharray='3 3'
							stroke='#f0f0f0'
						/>
						<XAxis
							dataKey='formattedDate'
							tick={{ fontSize: 12, fill: '#6b7280' }}
							tickLine={{ stroke: '#e5e7eb' }}
						/>
						<YAxis
							tick={{ fontSize: 12, fill: '#6b7280' }}
							tickLine={{ stroke: '#e5e7eb' }}
							tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
						/>
						<Tooltip content={<CustomTooltip />} />
						<ReferenceLine
							y={0}
							stroke='#e5e7eb'
							strokeDasharray='2 2'
						/>

						{data.map((user, index) => {
							const solidColors = [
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

							const solidColor = solidColors[index % solidColors.length];

							return (
								<Line
									key={user.userId}
									type='monotone'
									dataKey={user.userId}
									stroke={`url(#${user.gradientId})`}
									strokeWidth={3}
									dot={false}
									activeDot={{
										r: 8,
										stroke: solidColor,
										strokeWidth: 3,
										fill: '#fff',
										style: {
											filter: 'drop-shadow(0 0 8px rgba(0,0,0,0.4))',
											boxShadow: '0 0 0 2px rgba(255,255,255,0.8)',
										},
									}}
									connectNulls={false}
								/>
							);
						})}
					</LineChart>
				</ResponsiveContainer>
			</div>
		</motion.div>
	);
};

export default EquityCurves;
