import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
	Activity,
	ChevronUp,
	ChevronDown,
	RefreshCw,
	AlertCircle,
	Maximize2,
	X,
} from 'lucide-react';
import DynamicChartModal from './DynamicChartModal';

interface TradingJournalEntry {
	id: number;
	userno: number;
	strategy_name: string;
	strategy_type: string;
	instrument: string;
	min_m2m: number;
	max_m2m: number;
	turnover: number;
	cost: number;
	date: string;
	servername: string;
	dte: number;
	trading_type: string;
	binary_num: string;
	created_at: string;
	m2mcurve_url: string;
	spot_straddle_curve_url: string;
	deltacurve_url: string;
}

interface TradingJournalResponse {
	status: string;
	data: TradingJournalEntry[];
}

const TradingNewImplementation = () => {
	const [journalData, setJournalData] = useState<TradingJournalEntry[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [expandedEntry, setExpandedEntry] = useState<number | null>(null);
	const [expandedChart, setExpandedChart] = useState<{
		entryId: number;
		chartType: 'm2m' | 'straddle' | 'delta';
	} | null>(null);
	const [dynamicModal, setDynamicModal] = useState<{
		entryId: number;
		chartType: 'm2m' | 'straddle' | 'delta';
	} | null>(null);

	const fetchJournalData = async () => {
		try {
			setLoading(true);
			setError(null);
			const response = await fetch(
				'https://microservice.bullscatch.com/api/data/trading-journal'
			);
			const data: TradingJournalResponse = await response.json();

			if (data.status === 'success') {
				setJournalData(data.data);
			} else {
				setError('Failed to fetch trading journal data');
			}
		} catch (err) {
			setError('Error fetching trading journal data');
			console.error('Error fetching journal data:', err);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchJournalData();
	}, []);

	// Use all data for now (filtering can be added back later)
	const filteredData = journalData;

	const formatCurrency = (value: number) => {
		return new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: 'INR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0,
		}).format(value);
	};

	const getTradingTypeColor = (type: string) => {
		switch (type) {
			case 'live':
				return 'bg-green-100 text-green-800';
			case 'dummy':
				return 'bg-blue-100 text-blue-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	const toggleEntryExpansion = (entryId: number) => {
		setExpandedEntry(expandedEntry === entryId ? null : entryId);
	};

	const openChartModal = (
		entryId: number,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		setExpandedChart({ entryId, chartType });
	};

	const closeChartModal = () => {
		setExpandedChart(null);
	};

	const openDynamicModal = (
		entryId: number,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		setDynamicModal({ entryId, chartType });
	};

	const closeDynamicModal = () => {
		setDynamicModal(null);
	};

	const getChartUrl = (
		entry: TradingJournalEntry,
		chartType: 'm2m' | 'straddle' | 'delta'
	) => {
		const baseUrl = 'https://microservice.bullscatch.com';
		switch (chartType) {
			case 'm2m':
				return `${baseUrl}${entry.m2mcurve_url}`;
			case 'straddle':
				return `${baseUrl}${entry.spot_straddle_curve_url}`;
			case 'delta':
				return `${baseUrl}${entry.deltacurve_url}`;
		}
	};

	const getChartTitle = (chartType: 'm2m' | 'straddle' | 'delta') => {
		switch (chartType) {
			case 'm2m':
				return 'M2M Performance Curve';
			case 'straddle':
				return 'Spot Straddle Curve';
			case 'delta':
				return 'Delta Curve';
		}
	};

	const HybridChart = ({
		entry,
		chartType,
		height = 160,
	}: {
		entry: TradingJournalEntry;
		chartType: 'm2m' | 'straddle' | 'delta';
		height?: number;
	}) => {
		const chartUrl = getChartUrl(entry, chartType);
		return (
			<div style={{ height }}>
				<img
					src={chartUrl}
					alt={getChartTitle(chartType)}
					className='w-full h-full object-contain rounded'
					onError={(e) => {
						const target = e.target as HTMLImageElement;
						target.style.display = 'none';
						target.nextElementSibling?.classList.remove('hidden');
					}}
				/>
				<div className='hidden text-center py-8 text-gray-500'>
					<Activity className='w-8 h-8 mx-auto mb-2 text-gray-400' />
					<p className='text-sm'>Chart loading...</p>
				</div>
			</div>
		);
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			{/* Main Content */}
			<div className='p-2'>
				{loading ? (
					<div className='flex items-center justify-center py-12'>
						<div className='flex items-center gap-3'>
							<RefreshCw className='w-5 h-5 animate-spin text-blue-600' />
							<span className='text-gray-600'>Loading trading journal...</span>
						</div>
					</div>
				) : error ? (
					<div className='flex items-center justify-center py-12'>
						<div className='text-center'>
							<AlertCircle className='w-12 h-12 text-red-500 mx-auto mb-4' />
							<p className='text-red-600 font-medium'>{error}</p>
							<button
								onClick={fetchJournalData}
								className='mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors'
							>
								Try Again
							</button>
						</div>
					</div>
				) : (
					<div className='bg-white rounded shadow-sm border border-gray-200 overflow-hidden'>
						{/* Table Header */}
						<div className='grid grid-cols-[50px_120px_100px_100px_110px_110px_110px_110px_80px_90px_40px] gap-2 px-3 py-2 bg-gray-100 border-b border-gray-200 font-semibold text-xs text-gray-700 sticky top-0 z-10'>
							<div className='text-center'>User</div>
							<div>Strategy</div>
							<div>Instrument</div>
							<div>Max M2M</div>
							<div>Min M2M</div>
							<div>Turnover</div>
							<div>Cost</div>
							<div>Date</div>
							<div className='text-center'>DTE</div>
							<div>Type</div>
							<div></div>
						</div>

						{/* Table Body */}
						<div className='divide-y divide-gray-100'>
							{filteredData.map((entry) => (
								<motion.div
									key={entry.id}
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									transition={{ duration: 0.15 }}
									onClick={() => toggleEntryExpansion(entry.id)}
									className='cursor-pointer hover:bg-gray-50 transition-colors'
								>
									<div className='grid grid-cols-[50px_120px_100px_100px_110px_110px_110px_110px_80px_90px_40px] gap-2 px-3 py-2 items-center text-xs'>
										{/* User */}
										<div className='flex items-center justify-center'>
											<span className='w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center'>
												<span className='text-[10px] font-bold text-blue-600'>
													{entry.userno}
												</span>
											</span>
										</div>

										{/* Strategy */}
										<div className='font-semibold text-gray-900 truncate'>
											{entry.strategy_name === 'NA'
												? 'No Strategy'
												: entry.strategy_name}
										</div>

										{/* Instrument */}
										<div className='text-gray-600'>{entry.instrument}</div>

										{/* Max M2M */}
										<div
											className={`font-bold ${
												entry.max_m2m > 0 ? 'text-green-600' : 'text-red-600'
											}`}
										>
											{formatCurrency(entry.max_m2m)}
										</div>

										{/* Min M2M */}
										<div className='font-bold text-red-600'>
											{formatCurrency(entry.min_m2m)}
										</div>

										{/* Turnover */}
										<div className='text-gray-700'>
											{formatCurrency(entry.turnover)}
										</div>

										{/* Cost */}
										<div className='text-gray-700'>
											{formatCurrency(entry.cost)}
										</div>

										{/* Date */}
										<div className='text-gray-600'>{entry.date}</div>

										{/* DTE */}
										<div className='text-center bg-gray-100 px-1.5 py-0.5 rounded text-gray-700 font-medium text-[10px]'>
											{entry.dte}
										</div>

										{/* Type */}
										<div>
											<span
												className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${getTradingTypeColor(
													entry.trading_type
												)}`}
											>
												{entry.trading_type}
											</span>
										</div>

										{/* Expand Icon */}
										<div className='flex items-center justify-center'>
											{expandedEntry === entry.id ? (
												<ChevronUp className='w-4 h-4 text-gray-400' />
											) : (
												<ChevronDown className='w-4 h-4 text-gray-400' />
											)}
										</div>
									</div>

									{/* Expandable Details Section */}
									<AnimatePresence>
										{expandedEntry === entry.id && (
											<motion.div
												initial={{ height: 0, opacity: 0 }}
												animate={{ height: 'auto', opacity: 1 }}
												exit={{ height: 0, opacity: 0 }}
												transition={{ duration: 0.2 }}
												className='border-t border-gray-100 bg-gray-50'
											>
												<div className='p-3'>
													{/* All API Fields - Compact Grid */}
													<div className='mb-3'>
														<h4 className='text-xs font-semibold text-gray-700 mb-2'>
															All Details
														</h4>
														<div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-[11px]'>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Strategy Name
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.strategy_name}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Strategy Type
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.strategy_type}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Instrument
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.instrument}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Server
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.servername}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Binary Num
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.binary_num}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Date
																</p>
																<p className='text-gray-900 font-medium'>
																	{entry.date}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Created At
																</p>
																<p className='text-gray-900 font-medium'>
																	{new Date(entry.created_at).toLocaleString(
																		'en-IN',
																		{
																			dateStyle: 'short',
																			timeStyle: 'short',
																		}
																	)}
																</p>
															</div>
															<div className='bg-white rounded px-2 py-1 border border-gray-200'>
																<p className='text-[10px] text-gray-500'>
																	Entry ID
																</p>
																<p className='text-gray-900 font-medium'>
																	#{entry.id}
																</p>
															</div>
														</div>
													</div>

													{/* Charts - Compact View */}
													<div>
														<h4 className='text-xs font-semibold text-gray-700 mb-2'>
															Charts
														</h4>
														<div className='grid grid-cols-1 lg:grid-cols-3 gap-2'>
															{/* M2M Chart */}
															<div className='bg-blue-50 rounded border border-blue-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-blue-200'>
																	<h5 className='text-xs font-semibold text-blue-900'>
																		M2M Performance
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-blue-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-blue-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(entry.id, 'm2m');
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-blue-600 hover:bg-blue-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'm2m');
																			}}
																			className='p-0.5 hover:bg-blue-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-blue-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='m2m'
																		height={140}
																	/>
																</div>
															</div>

															{/* Straddle Chart */}
															<div className='bg-green-50 rounded border border-green-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-green-200'>
																	<h5 className='text-xs font-semibold text-green-900'>
																		Spot Straddle
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-green-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-green-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(
																						entry.id,
																						'straddle'
																					);
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-green-600 hover:bg-green-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'straddle');
																			}}
																			className='p-0.5 hover:bg-green-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-green-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='straddle'
																		height={140}
																	/>
																</div>
															</div>

															{/* Delta Chart */}
															<div className='bg-purple-50 rounded border border-purple-200'>
																<div className='flex items-center justify-between px-2 py-1 border-b border-purple-200'>
																	<h5 className='text-xs font-semibold text-purple-900'>
																		Delta Curve
																	</h5>
																	<div className='flex items-center gap-1'>
																		<div className='flex bg-white rounded border border-purple-200 overflow-hidden'>
																			<button className='px-2 py-0.5 text-[10px] font-medium bg-purple-600 text-white'>
																				Static
																			</button>
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					openDynamicModal(entry.id, 'delta');
																				}}
																				className='px-2 py-0.5 text-[10px] font-medium text-purple-600 hover:bg-purple-50'
																			>
																				Dynamic
																			</button>
																		</div>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				openChartModal(entry.id, 'delta');
																			}}
																			className='p-0.5 hover:bg-purple-100 rounded'
																		>
																			<Maximize2 className='w-3 h-3 text-purple-600' />
																		</button>
																	</div>
																</div>
																<div className='h-[140px] bg-white'>
																	<HybridChart
																		entry={entry}
																		chartType='delta'
																		height={140}
																	/>
																</div>
															</div>
														</div>
													</div>
												</div>
											</motion.div>
										)}
									</AnimatePresence>
								</motion.div>
							))}
						</div>

						{filteredData.length === 0 && (
							<div className='text-center py-12'>
								<AlertCircle className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<p className='text-gray-500'>
									No trading entries found matching your criteria.
								</p>
							</div>
						)}
					</div>
				)}
			</div>

			{/* Chart Modal */}
			<AnimatePresence>
				{expandedChart && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
						onClick={closeChartModal}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.9, opacity: 0 }}
							className='bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden'
							onClick={(e) => e.stopPropagation()}
						>
							<div className='flex items-center justify-between p-4 border-b border-gray-200'>
								<h3 className='text-lg font-semibold text-gray-900'>
									{getChartTitle(expandedChart.chartType)}
								</h3>
								<button
									onClick={closeChartModal}
									className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
								>
									<X className='w-5 h-5 text-gray-600' />
								</button>
							</div>
							<div className='p-4'>
								{(() => {
									const entry = journalData.find(
										(e) => e.id === expandedChart.entryId
									);
									if (!entry) return null;

									return (
										<HybridChart
											entry={entry}
											chartType={expandedChart.chartType}
											height={500}
										/>
									);
								})()}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Dynamic Chart Modal */}
			<AnimatePresence>
				{dynamicModal &&
					(() => {
						const entry = journalData.find(
							(e) => e.id === dynamicModal.entryId
						);
						if (!entry) return null;

						// Map server names
						const serverMapping: { [key: string]: string } = {
							NSE_SERVER: 'NSE_SERVER_1_CNB',
							NSE_DUMMY: 'NSE_DUMMY',
							BSE_SERVER: 'BSE_SERVER_1_CNB',
							BSE_DUMMY: 'BSE_DUMMY',
						};

						const apiServerName =
							serverMapping[entry.servername] || 'NSE_SERVER_1_CNB';
						const apiDate = entry.date; // Already in DD_MM_YYYY format

						return (
							<DynamicChartModal
								metric={dynamicModal.chartType}
								serverName={apiServerName}
								tradeDate={apiDate}
								userNumber={entry.userno}
								onClose={closeDynamicModal}
							/>
						);
					})()}
			</AnimatePresence>
		</div>
	);
};

export default TradingNewImplementation;
