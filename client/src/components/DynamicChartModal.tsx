import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, RefreshCw, AlertCircle } from 'lucide-react';
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	Legend,
	ResponsiveContainer,
} from 'recharts';
import * as pako from 'pako';

interface DynamicChartModalProps {
	metric: 'm2m' | 'straddle' | 'delta';
	serverName: string;
	tradeDate: string;
	userNumber: number;
	onClose: () => void;
}

interface ChartPoint {
	time: string;
	value: number;
	value2?: number;
}

const DynamicChartModal = ({
	metric,
	serverName,
	tradeDate,
	userNumber,
	onClose,
}: DynamicChartModalProps) => {
	const [data, setData] = useState<ChartPoint[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const abortControllerRef = useRef<AbortController | null>(null);

	// Use all data points (no decimation)
	const decimatedData = useMemo(() => {
		return data;
	}, [data]);

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);
				setError(null);

				// Create new AbortController for this fetch
				const controller = new AbortController();
				abortControllerRef.current = controller;

				// Get the API endpoint based on metric
				const endpointMap = {
					m2m: 'm2m',
					straddle: 'spot-straddle',
					delta: 'delta',
				};

				const endpoint = endpointMap[metric];
				const url = `https://microservice.bullscatch.com/api/data/fetch-raw-data/${endpoint}?servername=${serverName}&date=${tradeDate}&usernumber=${userNumber}`;

				console.log(`[DynamicChart] Fetching URL:`, url);
				console.log(`[DynamicChart] Params:`, {
					metric,
					serverName,
					tradeDate,
					userNumber,
				});

				const startTime = performance.now();
				const response = await fetch(url, {
					signal: controller.signal,
				});

				if (!response.ok) {
					throw new Error(`HTTP error! status: ${response.status}`);
				}

				// Check if the response is gzipped or plain JSON
				const contentType = response.headers.get('content-type') || '';
				let jsonData;

				if (
					contentType.includes('application/gzip') ||
					contentType.includes('application/x-gzip')
				) {
					// Decompress gzipped response
					const arrayBuffer = await response.arrayBuffer();
					const decompressed = pako.inflate(new Uint8Array(arrayBuffer), {
						to: 'string',
					});
					jsonData = JSON.parse(decompressed);
				} else {
					// Plain JSON response
					jsonData = await response.json();
				}
				const parseTime = performance.now() - startTime;

				console.log(
					`[DynamicChart] Fetched and parsed in ${parseTime.toFixed(2)}ms`
				);
				console.log(`[DynamicChart] Raw data:`, jsonData);

				// Extract the data array from the "1" key
				const rawSeries = jsonData.data?.['1'] || [];

				console.log(`[DynamicChart] Raw series length:`, rawSeries.length);
				console.log(`[DynamicChart] First few points:`, rawSeries.slice(0, 3));

				// Transform data based on metric type (optimized)
				const transformStart = performance.now();
				let transformedData: ChartPoint[] = [];

				if (metric === 'm2m') {
					transformedData = rawSeries.map(
						(point: { Time: string; M2M: string }) => ({
							time: point.Time || '',
							value: Number(point.M2M) || 0, // Use Number() instead of parseFloat - slightly faster
						})
					);
				} else if (metric === 'straddle') {
					transformedData = rawSeries.map(
						(point: {
							Time: string;
							StraddlePrice: string;
							Underlying: string;
						}) => ({
							time: point.Time || '',
							value: Number(point.StraddlePrice) || 0,
							value2: Number(point.Underlying) || undefined,
						})
					);
				} else if (metric === 'delta') {
					transformedData = rawSeries.map(
						(point: { Time: string; Delta: string }) => ({
							time: point.Time || '',
							value: Number(point.Delta) || 0,
						})
					);
				}

				const transformTime = performance.now() - transformStart;
				console.log(
					`[DynamicChart] Transformed data length:`,
					transformedData.length
				);
				console.log(
					`[DynamicChart] First few transformed points:`,
					transformedData.slice(0, 3)
				);
				console.log(
					`[DynamicChart] Transform time: ${transformTime.toFixed(2)}ms`
				);

				setData(transformedData);
			} catch (err) {
				if (err instanceof Error && err.name === 'AbortError') {
					console.log('[DynamicChart] Request aborted');
					return;
				}
				const error = err instanceof Error ? err : new Error('Unknown error');
				console.error('[DynamicChart] Error fetching chart data:', error);
				console.error('[DynamicChart] Error details:', {
					name: error.name,
					message: error.message,
					stack: error.stack,
				});
				setError(error.message || 'Failed to fetch chart data');
			} finally {
				setLoading(false);
			}
		};

		fetchData();

		// Cleanup: abort request on unmount
		return () => {
			if (abortControllerRef.current) {
				abortControllerRef.current.abort();
			}
		};
	}, [metric, serverName, tradeDate, userNumber]);

	const getChartTitle = () => {
		const titleMap = {
			m2m: 'M2M Performance',
			straddle: 'Spot Straddle Curve',
			delta: 'Delta Curve',
		};
		return titleMap[metric];
	};

	// Memoized chart component for performance
	const MemoizedChart = useMemo(() => {
		const colorMap = {
			m2m: '#3b82f6',
			straddle: '#10b981',
			delta: '#8b5cf6',
		};
		const chartColor = colorMap[metric];

		// For straddle charts, use dual y-axes
		if (metric === 'straddle') {
			// Calculate domains for better scaling
			const straddleValues = decimatedData
				.map((d) => d.value)
				.filter((v) => v !== undefined);
			const spotValues = decimatedData
				.map((d) => d.value2)
				.filter((v) => v !== undefined);

			const straddleMin = Math.min(...straddleValues);
			const straddleMax = Math.max(...straddleValues);
			const spotMin = Math.min(...spotValues);
			const spotMax = Math.max(...spotValues);

			// Add 5% padding to domains for better visualization
			const straddlePadding = (straddleMax - straddleMin) * 0.05;
			const spotPadding = (spotMax - spotMin) * 0.05;

			const straddleDomain = [
				straddleMin - straddlePadding,
				straddleMax + straddlePadding,
			];
			const spotDomain = [spotMin - spotPadding, spotMax + spotPadding];

			return (
				<ResponsiveContainer
					width='100%'
					height='100%'
				>
					<LineChart
						data={decimatedData}
						margin={{ top: 8, right: 20, bottom: 8, left: 20 }}
					>
						<CartesianGrid
							strokeDasharray='3 3'
							stroke='#f0f0f0'
						/>
						<XAxis
							dataKey='time'
							stroke='#666'
							fontSize={12}
							tick={{ fill: '#666' }}
							tickFormatter={(value) => {
								
								if (value && typeof value === 'string') {
									return value.length > 10 ? value.substring(0, 10) : value;
								}
								return value;
							}}
						/>
						{/* Left Y-axis for Straddle Price */}
						<YAxis
							yAxisId='left'
							orientation='left'
							stroke='#3b82f6'
							fontSize={12}
							tick={{ fill: '#3b82f6' }}
							domain={straddleDomain}
							label={{
								value: 'Straddle Price',
								angle: -90,
								position: 'insideLeft',
								fill: '#3b82f6',
							}}
						/>
						{/* Right Y-axis for Spot Price */}
						<YAxis
							yAxisId='right'
							orientation='right'
							stroke='#ef4444'
							fontSize={12}
							tick={{ fill: '#ef4444' }}
							domain={spotDomain}
							label={{
								value: 'Spot Price',
								angle: 90,
								position: 'insideRight',
								fill: '#ef4444',
							}}
						/>
						<Tooltip
							contentStyle={{
								backgroundColor: 'white',
								border: '1px solid #e5e7eb',
								borderRadius: '6px',
								padding: '8px',
							}}
						/>
						<Legend />
						{/* Straddle Price line */}
						<Line
							type='monotone'
							dataKey='value'
							yAxisId='left'
							stroke='#3b82f6'
							dot={false}
							isAnimationActive={false}
							strokeWidth={1}
							name='Straddle Price'
						/>
						{/* Spot Price line */}
						<Line
							type='monotone'
							dataKey='value2'
							yAxisId='right'
							stroke='#ef4444'
							dot={false}
							isAnimationActive={false}
							strokeWidth={1}
							name='Spot Price'
						/>
					</LineChart>
				</ResponsiveContainer>
			);
		}

		// For other charts (m2m, delta), use single y-axis with proper scaling
		// Calculate domain for better scaling
		const values = decimatedData
			.map((d) => d.value)
			.filter((v) => v !== undefined);
		const minValue = Math.min(...values);
		const maxValue = Math.max(...values);

		// Add 5% padding to domain for better visualization
		const padding = (maxValue - minValue) * 0.05;
		const domain = [minValue - padding, maxValue + padding];

		return (
			<ResponsiveContainer
				width='100%'
				height='100%'
			>
				<LineChart
					data={decimatedData}
					margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
				>
					<CartesianGrid
						strokeDasharray='3 3'
						stroke='#f0f0f0'
					/>
					<XAxis
						dataKey='time'
						stroke='#666'
						fontSize={12}
						tick={{ fill: '#666' }}
						tickFormatter={(value) => {
							// Show simplified time labels
							if (value && typeof value === 'string') {
								return value.length > 10 ? value.substring(0, 10) : value;
							}
							return value;
						}}
					/>
					<YAxis
						stroke='#666'
						fontSize={12}
						tick={{ fill: '#666' }}
						domain={domain}
					/>
					<Tooltip
						contentStyle={{
							backgroundColor: 'white',
							border: '1px solid #e5e7eb',
							borderRadius: '6px',
							padding: '8px',
						}}
					/>
					<Legend />
					<Line
						type='monotone'
						dataKey='value'
						stroke={chartColor}
						dot={false}
						isAnimationActive={false}
						strokeWidth={1}
						name={metric === 'm2m' ? 'M2M' : 'Delta'}
					/>
				</LineChart>
			</ResponsiveContainer>
		);
	}, [decimatedData, metric]);

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center'
			onClick={onClose}
		>
			<motion.div
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				exit={{ scale: 0.95, opacity: 0 }}
				className='bg-white rounded-lg shadow-2xl w-full max-w-[95vw] max-h-[95vh] overflow-hidden flex flex-col'
				onClick={(e) => e.stopPropagation()}
			>
				{/* Header */}
				<div className='flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100'>
					<div className='flex-1'>
						<h3 className='text-lg font-semibold text-gray-900'>
							{getChartTitle()} - Dynamic View
						</h3>
						<div className='flex items-center gap-4 mt-1 text-xs text-gray-600'>
							<span>Server: {serverName}</span>
							<span>Date: {tradeDate}</span>
							<span>User: #{userNumber}</span>
						</div>
					</div>
					<div className='flex items-center gap-2'>
						<button
							onClick={onClose}
							className='p-2 hover:bg-red-100 rounded-lg transition-colors text-red-600'
							title='Close'
						>
							<X className='w-5 h-5' />
						</button>
					</div>
				</div>

				{/* Chart Area */}
				<div className='flex-1 p-4 min-h-[500px] bg-white'>
					{loading ? (
						<div className='flex items-center justify-center h-full'>
							<div className='flex items-center gap-3 text-gray-600'>
								<RefreshCw className='w-6 h-6 animate-spin text-blue-600' />
								<span>Loading chart data...</span>
							</div>
						</div>
					) : error ? (
						<div className='flex items-center justify-center h-full'>
							<div className='text-center'>
								<AlertCircle className='w-12 h-12 text-red-500 mx-auto mb-4' />
								<p className='text-red-600 font-medium mb-2'>{error}</p>
								<button
									onClick={() => window.location.reload()}
									className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors'
								>
									Retry
								</button>
							</div>
						</div>
					) : decimatedData.length > 0 ? (
						<div style={{ height: '600px', width: '100%' }}>
							{MemoizedChart}
						</div>
					) : (
						<div className='flex items-center justify-center h-full'>
							<div className='text-center text-gray-500'>
								<AlertCircle className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<p className='text-sm'>No data available</p>
							</div>
						</div>
					)}
				</div>
			</motion.div>
		</motion.div>
	);
};

export default DynamicChartModal;
