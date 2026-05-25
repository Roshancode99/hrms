/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from 'react';
import { X, Award, AlertTriangle, ChevronLeft } from 'lucide-react';
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	Cell,
} from 'recharts';

interface TradingAnalyticsModalProps {
	isOpen: boolean;
	onClose: () => void;
	cycleEntries: any[];
	entryNetPnl: (entry: any) => number;
	entryGrossPnl: (entry: any) => number;
	entryCost: (entry: any) => number;
	entryUserKey: (entry: any) => string;
	entryDateKey: (entry: any) => string;
	startDate?: string;
	endDate?: string;
}

const TradingAnalyticsModal = ({
	isOpen,
	onClose,
	cycleEntries,
	entryNetPnl,
	entryGrossPnl,
	entryCost,
	entryUserKey,
	entryDateKey,
	startDate,
	endDate,
}: TradingAnalyticsModalProps) => {
	// Drill-down state
	const [drillDownType, setDrillDownType] = useState<
		'user' | 'strategy' | 'broker' | null
	>(null);
	const [drillDownId, setDrillDownId] = useState<string | null>(null);

	// Calculate day-wise breakdown for drill-down
	const drillDownData = useMemo(() => {
		if (!drillDownType || !drillDownId) return { days: [], summary: null };

		const filteredEntries = cycleEntries.filter((entry) => {
			if (drillDownType === 'user') {
				return entryUserKey(entry) === drillDownId;
			} else if (drillDownType === 'strategy') {
				const strategy =
					entry.strategy || entry.strategyName || entry.strategy_name || '';
				return strategy === drillDownId;
			} else if (drillDownType === 'broker') {
				const broker =
					entry.broker || entry.brokerName || entry.broker_name || '';
				return broker === drillDownId;
			}
			return false;
		});

		// Group by date
		const dailyData = new Map<
			string,
			{ date: string; pnl: number; entries: number }
		>();
		filteredEntries.forEach((entry) => {
			const dateKey = entryDateKey(entry);
			if (!dateKey) return;
			const current = dailyData.get(dateKey) || {
				date: dateKey,
				pnl: 0,
				entries: 0,
			};
			current.pnl += entryNetPnl(entry);
			current.entries += 1;
			dailyData.set(dateKey, current);
		});

		const days = Array.from(dailyData.values())
			.sort((a, b) => a.date.localeCompare(b.date))
			.map((item) => ({
				...item,
				dateFormatted: new Date(item.date + 'T00:00:00').toLocaleDateString(
					'en-IN',
					{
						day: 'numeric',
						month: 'short',
					}
				),
			}));

		// Calculate summary
		const totalPnl = days.reduce((sum, day) => sum + day.pnl, 0);
		const totalEntries = days.reduce((sum, day) => sum + day.entries, 0);
		const winDays = days.filter((day) => day.pnl > 0).length;
		const loseDays = days.filter((day) => day.pnl < 0).length;
		const zeroDays = days.filter((day) => day.pnl === 0).length;
		const winRate = days.length > 0 ? (winDays / days.length) * 100 : 0;
		const bestDay =
			days.length > 0
				? days.reduce((best, day) => (day.pnl > best.pnl ? day : best), days[0])
				: null;
		const worstDay =
			days.length > 0
				? days.reduce(
						(worst, day) => (day.pnl < worst.pnl ? day : worst),
						days[0]
				  )
				: null;
		const avgPnl = days.length > 0 ? totalPnl / days.length : 0;

		return {
			days,
			summary: {
				totalPnl,
				totalEntries,
				winDays,
				loseDays,
				zeroDays,
				winRate,
				bestDay,
				worstDay,
				avgPnl,
				tradingDays: days.length,
			},
		};
	}, [
		cycleEntries,
		drillDownType,
		drillDownId,
		entryNetPnl,
		entryUserKey,
		entryDateKey,
	]);

	// Calculate analytics
	const analytics = useMemo(() => {
		if (!cycleEntries.length) {
			return {
				profitFactor: 0,
				avgWin: 0,
				avgLoss: 0,
				maxDrawdown: 0,
				longestWinStreak: 0,
				longestLossStreak: 0,
				costEfficiency: 0,
				marginEfficiency: 0,
				topUsers: [],
				topStrategies: [],
				topBrokers: [],
				bottomUsers: [],
				bottomStrategies: [],
				bottomBrokers: [],
				dayOfWeekPerformance: [],
			};
		}

		// Calculate daily P&L
		const dailyPnl = new Map<string, number>();
		cycleEntries.forEach((entry) => {
			const dateKey = entryDateKey(entry);
			if (!dateKey) return;
			const current = dailyPnl.get(dateKey) || 0;
			dailyPnl.set(dateKey, current + entryNetPnl(entry));
		});

		const dailyPnlArray = Array.from(dailyPnl.values()).sort((a, b) => b - a);
		const wins = dailyPnlArray.filter((v) => v > 0);
		const losses = dailyPnlArray.filter((v) => v < 0);

		// Profit Factor
		const totalWins = wins.reduce((sum, v) => sum + v, 0);
		const totalLosses = Math.abs(losses.reduce((sum, v) => sum + v, 0));
		const profitFactor = totalLosses > 0 ? totalWins / totalLosses : 0;

		// Average Win vs Loss
		const avgWin = wins.length > 0 ? totalWins / wins.length : 0;
		const avgLoss = losses.length > 0 ? totalLosses / losses.length : 0;

		// Maximum Drawdown
		let maxDrawdown = 0;
		let peak = 0;
		let runningTotal = 0;
		const sortedDates = Array.from(dailyPnl.keys()).sort();
		sortedDates.forEach((date) => {
			runningTotal += dailyPnl.get(date) || 0;
			if (runningTotal > peak) peak = runningTotal;
			const drawdown = peak - runningTotal;
			if (drawdown > maxDrawdown) maxDrawdown = drawdown;
		});

		// Consecutive Streaks
		let longestWinStreak = 0;
		let longestLossStreak = 0;
		let currentWinStreak = 0;
		let currentLossStreak = 0;
		sortedDates.forEach((date) => {
			const pnl = dailyPnl.get(date) || 0;
			if (pnl > 0) {
				currentWinStreak++;
				currentLossStreak = 0;
				if (currentWinStreak > longestWinStreak)
					longestWinStreak = currentWinStreak;
			} else if (pnl < 0) {
				currentLossStreak++;
				currentWinStreak = 0;
				if (currentLossStreak > longestLossStreak)
					longestLossStreak = currentLossStreak;
			} else {
				currentWinStreak = 0;
				currentLossStreak = 0;
			}
		});

		// Total metrics for efficiency
		const totalNetPnl = cycleEntries.reduce(
			(sum, entry) => sum + entryNetPnl(entry),
			0
		);
		const totalCost = cycleEntries.reduce(
			(sum, entry) => sum + entryCost(entry),
			0
		);
		const totalMargin = cycleEntries.reduce((sum, entry) => {
			const margin =
				parseFloat(entry.marginAllocated || entry.margin_allocated || '0') || 0;
			return sum + margin;
		}, 0);

		const costEfficiency = totalCost > 0 ? totalNetPnl / totalCost : 0;
		const marginEfficiency =
			totalMargin > 0 ? totalNetPnl / (totalMargin / 10000000) : 0;

		// Top/Bottom Performers
		const userPnl = new Map<string, number>();
		const strategyPnl = new Map<string, number>();
		const brokerPnl = new Map<string, number>();

		cycleEntries.forEach((entry) => {
			const userId = entryUserKey(entry);
			const strategy =
				entry.strategy ||
				entry.strategyName ||
				entry.strategy_name ||
				'Unknown';
			const broker =
				entry.broker || entry.brokerName || entry.broker_name || 'Unknown';
			const pnl = entryNetPnl(entry);

			if (userId) {
				userPnl.set(userId, (userPnl.get(userId) || 0) + pnl);
			}
			strategyPnl.set(strategy, (strategyPnl.get(strategy) || 0) + pnl);
			brokerPnl.set(broker, (brokerPnl.get(broker) || 0) + pnl);
		});

		const topUsers = Array.from(userPnl.entries())
			.map(([userId, pnl]) => ({ userId, pnl }))
			.sort((a, b) => b.pnl - a.pnl)
			.slice(0, 5);

		const topStrategies = Array.from(strategyPnl.entries())
			.map(([strategy, pnl]) => ({ strategy, pnl }))
			.sort((a, b) => b.pnl - a.pnl)
			.slice(0, 5);

		const topBrokers = Array.from(brokerPnl.entries())
			.map(([broker, pnl]) => ({ broker, pnl }))
			.sort((a, b) => b.pnl - a.pnl)
			.slice(0, 5);

		const bottomUsers = Array.from(userPnl.entries())
			.map(([userId, pnl]) => ({ userId, pnl }))
			.sort((a, b) => a.pnl - b.pnl)
			.slice(0, 5);

		const bottomStrategies = Array.from(strategyPnl.entries())
			.map(([strategy, pnl]) => ({ strategy, pnl }))
			.sort((a, b) => a.pnl - b.pnl)
			.slice(0, 5);

		const bottomBrokers = Array.from(brokerPnl.entries())
			.map(([broker, pnl]) => ({ broker, pnl }))
			.sort((a, b) => a.pnl - b.pnl)
			.slice(0, 5);

		// Day of Week Performance
		const dayOfWeekPnl = new Map<number, { total: number; count: number }>();
		sortedDates.forEach((date) => {
			const dateObj = new Date(date + 'T00:00:00');
			const dayOfWeek = dateObj.getDay();
			const pnl = dailyPnl.get(date) || 0;
			const current = dayOfWeekPnl.get(dayOfWeek) || { total: 0, count: 0 };
			dayOfWeekPnl.set(dayOfWeek, {
				total: current.total + pnl,
				count: current.count + 1,
			});
		});

		const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
		const dayOfWeekPerformance = Array.from(dayOfWeekPnl.entries())
			.map(([day, data]) => ({
				day: dayNames[day],
				avgPnl: data.count > 0 ? data.total / data.count : 0,
				totalPnl: data.total,
			}))
			.sort((a, b) => a.day.localeCompare(b.day));

		return {
			profitFactor,
			avgWin,
			avgLoss,
			maxDrawdown,
			longestWinStreak,
			longestLossStreak,
			costEfficiency,
			marginEfficiency,
			topUsers,
			topStrategies,
			topBrokers,
			bottomUsers,
			bottomStrategies,
			bottomBrokers,
			dayOfWeekPerformance,
		};
	}, [
		cycleEntries,
		entryNetPnl,
		entryGrossPnl,
		entryCost,
		entryUserKey,
		entryDateKey,
	]);

	if (!isOpen) return null;

	const formatInr = (value: number, digits: number = 2) => {
		const v = Number(value) || 0;
		return `₹${Math.abs(v).toLocaleString('en-IN', {
			maximumFractionDigits: digits,
			minimumFractionDigits: digits,
		})}${v >= 0 ? '+' : '-'}`;
	};

	return (
		<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col'>
				{/* Header */}
				<div className='flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50'>
					<div>
						{startDate && endDate && (
							<div className='text-xs text-gray-500'>
								{startDate === endDate
									? startDate
									: `${startDate} to ${endDate}`}
							</div>
						)}
					</div>
					<button
						onClick={onClose}
						className='p-2 hover:bg-gray-200 rounded-lg transition-colors'
						title='Close (Esc)'
					>
						<X className='w-5 h-5 text-gray-600' />
					</button>
				</div>

				{/* Content */}
				<div className='flex-1 overflow-y-auto p-4'>
					{cycleEntries.length === 0 ? (
						<div className='text-center py-10 text-gray-500'>
							No data available for analytics
						</div>
					) : drillDownType && drillDownId ? (
						<div className='space-y-4'>
							{/* Drill-down Header */}
							<div className='flex items-center justify-between mb-4'>
								<div className='flex items-center gap-3'>
									<button
										onClick={() => {
											setDrillDownType(null);
											setDrillDownId(null);
										}}
										className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
										title='Back'
									>
										<ChevronLeft className='w-5 h-5 text-gray-600' />
									</button>
									<div>
										<h3 className='text-base font-bold text-gray-900'>
											{drillDownId}
										</h3>
										<div className='text-xs text-gray-500 mt-0.5'>
											{drillDownType === 'user'
												? 'User'
												: drillDownType === 'strategy'
												? 'Strategy'
												: 'Broker'}{' '}
											Performance Breakdown
										</div>
									</div>
								</div>
							</div>


							{/* Trend Chart */}
							{drillDownData.days.length > 0 && (
								<div className='bg-white border border-gray-200 rounded p-3 mb-4'>
									<h4 className='text-xs font-bold text-gray-900 mb-3'>
										Daily P&L Trend
									</h4>
									<div style={{ height: '150px', width: '100%' }}>
										<ResponsiveContainer
											width='100%'
											height='100%'
										>
											<BarChart data={drillDownData.days}>
												<XAxis
													dataKey='dateFormatted'
													stroke='#666'
													fontSize={10}
													tick={{ fill: '#666' }}
													angle={-45}
													textAnchor='end'
													height={60}
												/>
												<YAxis
													stroke='#666'
													fontSize={10}
													tick={{ fill: '#666' }}
													tickFormatter={(v) => {
														const n = Number(v) || 0;
														return Math.abs(n) >= 100000
															? `${(n / 100000).toFixed(1)}L`
															: `${Math.round(n)}`;
													}}
												/>
												<Tooltip
													contentStyle={{
														backgroundColor: 'white',
														border: '1px solid #e5e7eb',
														borderRadius: '6px',
														padding: '6px',
														fontSize: '11px',
													}}
													formatter={(value: any) => [
														formatInr(Number(value), 0),
														'Net P&L',
													]}
												/>
												<Bar
													dataKey='pnl'
													radius={[3, 3, 0, 0]}
												>
													{drillDownData.days.map((day, index) => (
														<Cell
															key={`cell-${index}`}
															fill={day.pnl >= 0 ? '#10b981' : '#ef4444'}
														/>
													))}
												</Bar>
											</BarChart>
										</ResponsiveContainer>
									</div>
								</div>
							)}

							{/* Day-wise Data Table */}
							{drillDownData.days.length === 0 ? (
								<div className='text-center py-8 text-gray-500 text-sm'>
									No data available for this selection
								</div>
							) : (
								<div className='bg-white border border-gray-200 rounded overflow-hidden'>
									<div className='px-3 py-2 border-b border-gray-200 bg-gray-50'>
										<h4 className='text-xs font-bold text-gray-900'>
											Day-wise Details
										</h4>
									</div>
									<div className='overflow-x-auto'>
										<table className='w-full text-xs'>
											<thead className='bg-gray-50 border-b border-gray-200'>
												<tr>
													<th className='px-3 py-2 text-left font-semibold text-gray-700'>
														Date
													</th>
													<th className='px-3 py-2 text-right font-semibold text-gray-700'>
														Net P&L
													</th>
													<th className='px-3 py-2 text-right font-semibold text-gray-700'>
														Entries
													</th>
												</tr>
											</thead>
											<tbody className='divide-y divide-gray-100'>
												{drillDownData.days.map((day) => (
													<tr
														key={day.date}
														className='hover:bg-gray-50 transition-colors'
													>
														<td className='px-3 py-2 text-gray-900 font-medium'>
															{day.dateFormatted}
														</td>
														<td
															className={`px-3 py-2 text-right font-semibold ${
																day.pnl >= 0 ? 'text-green-600' : 'text-red-600'
															}`}
														>
															{formatInr(day.pnl, 0)}
														</td>
														<td className='px-3 py-2 text-right text-gray-600'>
															{day.entries}
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</div>
							)}
						</div>
					) : (
						<div className='space-y-6'>
							{/* Streaks & Efficiency */}
							<div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='text-[9px] uppercase tracking-wide text-gray-500 font-medium mb-1'>
										Longest Win Streak
									</div>
									<div className='text-sm font-semibold text-green-600'>
										{analytics.longestWinStreak} days
									</div>
								</div>
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='text-[9px] uppercase tracking-wide text-gray-500 font-medium mb-1'>
										Longest Loss Streak
									</div>
									<div className='text-sm font-semibold text-red-600'>
										{analytics.longestLossStreak} days
									</div>
								</div>
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='text-[9px] uppercase tracking-wide text-gray-500 font-medium mb-1'>
										Cost Efficiency
									</div>
									<div className='text-sm font-semibold text-gray-800'>
										{analytics.costEfficiency.toFixed(2)}x
									</div>
								</div>
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='text-[9px] uppercase tracking-wide text-gray-500 font-medium mb-1'>
										Margin Efficiency
									</div>
									<div className='text-sm font-semibold text-gray-800'>
										{formatInr(analytics.marginEfficiency, 0)}
									</div>
								</div>
							</div>

							{/* Top Performers */}
							<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								{/* Top Users */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<Award className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Top 5 Users
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.topUsers.map((user, idx) => (
											<div
												key={user.userId}
												onClick={() => {
													setDrillDownType('user');
													setDrillDownId(user.userId);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600'>
													{idx + 1}. {user.userId}
												</span>
												<span
													className={`font-semibold ${
														user.pnl >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													{formatInr(user.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>

								{/* Top Strategies */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<Award className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Top 5 Strategies
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.topStrategies.map((strategy, idx) => (
											<div
												key={strategy.strategy}
												onClick={() => {
													setDrillDownType('strategy');
													setDrillDownId(strategy.strategy);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600 truncate flex-1 mr-2'>
													{idx + 1}. {strategy.strategy}
												</span>
												<span
													className={`font-semibold ${
														strategy.pnl >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{formatInr(strategy.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>

								{/* Top Brokers */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<Award className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Top 5 Brokers
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.topBrokers.map((broker, idx) => (
											<div
												key={broker.broker}
												onClick={() => {
													setDrillDownType('broker');
													setDrillDownId(broker.broker);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600 truncate flex-1 mr-2'>
													{idx + 1}. {broker.broker}
												</span>
												<span
													className={`font-semibold ${
														broker.pnl >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													{formatInr(broker.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>
							</div>

							{/* Bottom Performers */}
							<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								{/* Bottom Users */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<AlertTriangle className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Bottom 5 Users
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.bottomUsers.map((user, idx) => (
											<div
												key={user.userId}
												onClick={() => {
													setDrillDownType('user');
													setDrillDownId(user.userId);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600'>
													{idx + 1}. {user.userId}
												</span>
												<span
													className={`font-semibold ${
														user.pnl >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													{formatInr(user.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>

								{/* Bottom Strategies */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<AlertTriangle className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Bottom 5 Strategies
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.bottomStrategies.map((strategy, idx) => (
											<div
												key={strategy.strategy}
												onClick={() => {
													setDrillDownType('strategy');
													setDrillDownId(strategy.strategy);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600 truncate flex-1 mr-2'>
													{idx + 1}. {strategy.strategy}
												</span>
												<span
													className={`font-semibold ${
														strategy.pnl >= 0
															? 'text-green-600'
															: 'text-red-600'
													}`}
												>
													{formatInr(strategy.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>

								{/* Bottom Brokers */}
								<div className='bg-white border border-gray-200 rounded p-3'>
									<div className='flex items-center gap-2 mb-3'>
										<AlertTriangle className='w-4 h-4 text-gray-700' />
										<h3 className='text-xs font-bold text-gray-900'>
											Bottom 5 Brokers
										</h3>
									</div>
									<div className='space-y-2'>
										{analytics.bottomBrokers.map((broker, idx) => (
											<div
												key={broker.broker}
												onClick={() => {
													setDrillDownType('broker');
													setDrillDownId(broker.broker);
												}}
												className='flex items-center justify-between text-xs p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors'
											>
												<span className='text-gray-600 truncate flex-1 mr-2'>
													{idx + 1}. {broker.broker}
												</span>
												<span
													className={`font-semibold ${
														broker.pnl >= 0 ? 'text-green-600' : 'text-red-600'
													}`}
												>
													{formatInr(broker.pnl, 0)}
												</span>
											</div>
										))}
									</div>
								</div>
							</div>

							{/* Day of Week Performance Chart */}
							{analytics.dayOfWeekPerformance.length > 0 && (
								<div className='bg-white border border-gray-200 rounded p-4'>
									<h3 className='text-xs font-bold text-gray-900 mb-3'>
										Day of Week Performance
									</h3>
									<div style={{ height: '200px', width: '100%' }}>
										<ResponsiveContainer
											width='100%'
											height='100%'
										>
											<BarChart data={analytics.dayOfWeekPerformance}>
												<XAxis
													dataKey='day'
													stroke='#666'
													fontSize={11}
													tick={{ fill: '#666' }}
												/>
												<YAxis
													stroke='#666'
													fontSize={11}
													tick={{ fill: '#666' }}
													tickFormatter={(v) => {
														const n = Number(v) || 0;
														return Math.abs(n) >= 100000
															? `${(n / 100000).toFixed(1)}L`
															: `${Math.round(n)}`;
													}}
												/>
												<Tooltip
													contentStyle={{
														backgroundColor: 'white',
														border: '1px solid #e5e7eb',
														borderRadius: '6px',
														padding: '8px',
														fontSize: '11px',
													}}
													formatter={(value: any) => [
														formatInr(Number(value), 0),
														'Avg P&L',
													]}
												/>
												<Bar
													dataKey='avgPnl'
													radius={[4, 4, 0, 0]}
												>
													{analytics.dayOfWeekPerformance.map(
														(entry, index) => (
															<Cell
																key={`cell-${index}`}
																fill={entry.avgPnl >= 0 ? '#10b981' : '#ef4444'}
															/>
														)
													)}
												</Bar>
											</BarChart>
										</ResponsiveContainer>
									</div>
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default TradingAnalyticsModal;
