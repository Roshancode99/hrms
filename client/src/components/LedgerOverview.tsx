import React, { useState, useEffect, useCallback } from 'react';
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	PieChart,
	Pie,
	Cell,
} from 'recharts';
// import type { TooltipProps } from 'recharts';
import {
	TrendingDown,
	FileText,
	Download,
	Calendar,
	CreditCard,
	Wallet,
	AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import TransactionHistory from './TransactionHistory';
// import { TooltipPayload } from 'recharts';
import type {
	LedgerData,
	Employee,
	ViewType,
	CategoryBreakdown,
} from '../types/ledger';
interface CustomTooltipProps {
	active?: boolean;
	payload?: {
		color?: string;
		name?: string;
		value?: number | string;
	}[];
	label?: string | number;
}
interface PayloadItem {
	color?: string;
	name?: string;
	value?: number | string;
	payload?: any; // category lives here
}
interface PieTooltipProps {
	active?: boolean;
	payload?: PayloadItem[];
}


const LedgerOverview: React.FC = () => {
	const [ledgerData, setLedgerData] = useState<LedgerData | null>(null);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedYear, setSelectedYear] = useState<number>(
		new Date().getFullYear()
	);
	const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
	const [selectedEmployee, setSelectedEmployee] = useState<string>('');
	const [activeView, setActiveView] = useState<ViewType>('overview');
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [exporting, setExporting] = useState<boolean>(false);

	const months: string[] = [
		'All Months',
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December',
	];

	const COLORS: string[] = [
		'#3B82F6',
		'#10B981',
		'#F59E0B',
		'#EF4444',
		'#8B5CF6',
		'#F97316',
	];

	const fetchEmployees = useCallback(async (): Promise<void> => {
		try {
			const response = await api.get<Employee[]>('/employees');
			setEmployees(response.data || []);
		} catch (error) {
			console.error('Error fetching employees:', error);
			setEmployees([]);
		}
	}, []);

	const fetchLedgerData = useCallback(async (): Promise<void> => {
		try {
			setLoading(true);
			setError(null);

			const params: Record<string, string | number> = { year: selectedYear };
			if (selectedMonth) params.month = selectedMonth;
			if (selectedEmployee) params.employeeId = selectedEmployee;

			const response = await api.get<LedgerData>('/ledger/overview', {
				params,
			});

			if (response.data) {
				setLedgerData(response.data);
			} else {
				setError('No data received from server');
			}
		} catch (error: any) {
			console.error('Error fetching ledger data:', error);
			setError(error.response?.data?.message || 'Failed to fetch ledger data');
			setLedgerData(null);
		} finally {
			setLoading(false);
		}
	}, [selectedYear, selectedMonth, selectedEmployee]);

	useEffect(() => {
		fetchLedgerData();
		fetchEmployees();
	}, [fetchLedgerData, fetchEmployees]);

	const handleExportLedger = async (): Promise<void> => {
		try {
			setExporting(true);
			const params: Record<string, string | number> = { year: selectedYear };
			if (selectedMonth) params.month = selectedMonth;

			const response = await api.get('/ledger/export', {
				params,
				responseType: 'blob',
			});

			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement('a');
			link.href = url;
			link.setAttribute(
				'download',
				`ledger-${selectedYear}${selectedMonth ? `-${selectedMonth}` : ''}.xlsx`
			);
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error exporting ledger:', error);
			alert('Failed to export ledger. Please try again.');
		} finally {
			setExporting(false);
		}
	};

	const formatCurrency = (value: number | undefined): string => {
		if (typeof value !== 'number' || isNaN(value)) {
			return '₹0';
		}
		return `₹${value.toLocaleString('en-IN')}`;
	};

	const formatChartValue = (value: number): string => {
		if (typeof value !== 'number' || isNaN(value)) {
			return '₹0';
		}
		return `₹${Math.round(value / 1000)}K`;
	};

	// const CustomTooltip: React.FC<TooltipProps<number, string>> = ({
	// 	active,
	// 	payload,
	// 	label,
	// }) => {
	// 	if (active && payload && payload.length) {
	// 		return (
	// 			<div className='bg-white p-3 border border-gray-200 rounded-lg shadow-lg'>
	// 				<p className='font-medium'>
	// 					{months[Number(label)] || `Month ${label}`}
	// 				</p>
	// 				{payload.map((entry :any, index:any) => (
	// 					<p
	// 						key={index}
	// 						style={{ color: entry.color }}
	// 					>
	// 						{`${entry.name}: ${formatCurrency(Number(entry.value))}`}
	// 					</p>
	// 				))}
	// 			</div>
	// 		);
	// 	}
	// 	return null;
	// };
	

	const CustomTooltip: React.FC<CustomTooltipProps> = ({
		active,
		payload,
		label,
	}) => {
		if (active && payload && payload.length) {
			return (
				<div className='bg-white p-3 border border-gray-200 rounded-lg shadow-lg'>
					<p className='font-medium'>
						{months[Number(label)] || `Month ${label}`}
					</p>
					{payload.map((entry, index) => (
						<p
							key={index}
							style={{ color: entry.color }}
						>
							{`${entry.name}: ${formatCurrency(Number(entry.value))}`}
						</p>
					))}
				</div>
			);
		}
		return null;
	};

	const PieTooltip: React.FC<PieTooltipProps> = ({ active, payload }) => {
		if (active && payload && payload.length) {
			const data = payload[0].payload;
			return (
				<div className='bg-white p-3 border border-gray-200 rounded-lg shadow-lg'>
					<p className='font-medium'>{data.category}</p>
					<p style={{ color: payload[0].color }}>
						{`Amount: ${formatCurrency(Number(payload[0].value))}`}
					</p>
				</div>
			);
		}
		return null;
	};

	// Loading state
	if (loading) {
		return (
			<div className='flex items-center justify-center h-64'>
				<div className='text-center'>
					<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto'></div>
					<p className='text-gray-500 mt-4'>Loading financial data...</p>
				</div>
			</div>
		);
	}

	// Error state
	if (error) {
		return (
			<div className='max-w-7xl mx-auto space-y-6'>
				<div className='text-center py-12'>
					<AlertCircle className='w-12 h-12 text-red-400 mx-auto mb-4' />
					<h3 className='text-lg font-medium text-gray-900 mb-2'>
						Error Loading Data
					</h3>
					<p className='text-gray-500 mb-4'>{error}</p>
					<button
						onClick={fetchLedgerData}
						className='bg-gray-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-800 transition-colors'
					>
						Try Again
					</button>
				</div>
			</div>
		);
	}

	// No data state
	if (!ledgerData) {
		return (
			<div className='max-w-7xl mx-auto space-y-6'>
				<div className='text-center py-12'>
					<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
					<h3 className='text-lg font-medium text-gray-900 mb-2'>
						No Data Available
					</h3>
					<p className='text-gray-500'>
						No ledger data found for the selected criteria
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto space-y-6'>
			{/* Header */}
			<div className='flex items-center justify-between'>
				<div>
					<h1 className='text-3xl font-bold text-gray-900'>Financial Ledger</h1>
					<p className='text-gray-600 mt-1'>
						Comprehensive financial overview and transaction history
					</p>
				</div>
				<div className='flex items-center gap-4'>
					<div className='flex bg-gray-100 rounded-lg p-1'>
						<button
							onClick={() => setActiveView('overview')}
							className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
								activeView === 'overview'
									? 'bg-white text-gray-900 shadow-sm'
									: 'text-gray-500 hover:text-gray-700'
							}`}
						>
							Overview
						</button>
						<button
							onClick={() => setActiveView('transactions')}
							className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
								activeView === 'transactions'
									? 'bg-white text-gray-900 shadow-sm'
									: 'text-gray-500 hover:text-gray-700'
							}`}
						>
							Transactions
						</button>
					</div>
					<button
						onClick={handleExportLedger}
						disabled={exporting}
						className='bg-gray-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed'
					>
						<Download className='w-4 h-4' />
						{exporting ? 'Exporting...' : 'Export'}
					</button>
				</div>
			</div>

			{/* Filters */}
			<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
				<div className='flex items-center gap-4 flex-wrap'>
					<div className='flex items-center gap-2'>
						<Calendar className='w-4 h-4 text-gray-500' />
						<select
							value={selectedYear}
							onChange={(e) => setSelectedYear(parseInt(e.target.value))}
							className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
						>
							{Array.from(
								{ length: 5 },
								(_, i) => new Date().getFullYear() - 2 + i
							).map((year) => (
								<option
									key={year}
									value={year}
								>
									{year}
								</option>
							))}
						</select>
					</div>

					<select
						value={selectedMonth || ''}
						onChange={(e) =>
							setSelectedMonth(e.target.value ? parseInt(e.target.value) : null)
						}
						className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
					>
						{months.map((month, index) => (
							<option
								key={index}
								value={index === 0 ? '' : index}
							>
								{month}
							</option>
						))}
					</select>

					<select
						value={selectedEmployee}
						onChange={(e) => setSelectedEmployee(e.target.value)}
						className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 min-w-[200px]'
					>
						<option value=''>All Employees</option>
						{employees.map((emp) => (
							<option
								key={emp.id}
								value={emp.id}
							>
								{emp.name}
							</option>
						))}
					</select>
				</div>
			</div>

			{activeView === 'overview' ? (
				<>
					{/* Summary Cards */}
					<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<div className='flex items-center gap-4'>
								<div className='bg-blue-50 p-3 rounded-lg'>
									<Wallet className='w-6 h-6 text-blue-600' />
								</div>
								<div>
									<p className='text-2xl font-bold text-gray-900'>
										{formatCurrency(ledgerData.summary?.totalPayroll)}
									</p>
									<p className='text-sm text-gray-500'>Total Payroll</p>
								</div>
							</div>
						</div>

						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<div className='flex items-center gap-4'>
								<div className='bg-green-50 p-3 rounded-lg'>
									<CreditCard className='w-6 h-6 text-green-600' />
								</div>
								<div>
									<p className='text-2xl font-bold text-gray-900'>
										{formatCurrency(ledgerData.summary?.totalReimbursements)}
									</p>
									<p className='text-sm text-gray-500'>Paid Reimbursements</p>
								</div>
							</div>
						</div>

						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<div className='flex items-center gap-4'>
								<div className='bg-yellow-50 p-3 rounded-lg'>
									<FileText className='w-6 h-6 text-yellow-600' />
								</div>
								<div>
									<p className='text-2xl font-bold text-gray-900'>
										{formatCurrency(ledgerData.summary?.pendingReimbursements)}
									</p>
									<p className='text-sm text-gray-500'>
										Pending Reimbursements
									</p>
								</div>
							</div>
						</div>

						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<div className='flex items-center gap-4'>
								<div className='bg-red-50 p-3 rounded-lg'>
									<TrendingDown className='w-6 h-6 text-red-600' />
								</div>
								<div>
									<p className='text-2xl font-bold text-gray-900'>
										{formatCurrency(ledgerData.summary?.totalOutflow)}
									</p>
									<p className='text-sm text-gray-500'>Total Outflow</p>
								</div>
							</div>
						</div>
					</div>

					{/* Charts */}
					<div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
						{/* Monthly Breakdown Chart */}
						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<h3 className='text-xl font-semibold text-gray-900 mb-6'>
								Monthly Financial Breakdown
							</h3>
							{ledgerData.monthlyBreakdown &&
							ledgerData.monthlyBreakdown.length > 0 ? (
								<ResponsiveContainer
									width='100%'
									height={300}
								>
									<BarChart data={ledgerData.monthlyBreakdown}>
										<CartesianGrid strokeDasharray='3 3' />
										<XAxis
											dataKey='month'
											tickFormatter={(value: number) =>
												months[value]?.substring(0, 3) || value.toString()
											}
										/>
										<YAxis tickFormatter={formatChartValue} />
										<Tooltip content={<CustomTooltip />} />
										<Bar
											dataKey='payroll'
											stackId='a'
											fill='#3B82F6'
											name='Payroll'
										/>
										<Bar
											dataKey='reimbursements'
											stackId='a'
											fill='#10B981'
											name='Reimbursements'
										/>
									</BarChart>
								</ResponsiveContainer>
							) : (
								<div className='flex items-center justify-center h-[300px] text-gray-500'>
									No monthly data available
								</div>
							)}
						</div>

						{/* Category Breakdown Pie Chart */}
						<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
							<h3 className='text-xl font-semibold text-gray-900 mb-6'>
								Expense Categories
							</h3>
							{ledgerData.categoryBreakdown &&
							ledgerData.categoryBreakdown.length > 0 ? (
								<>
									<ResponsiveContainer
										width='100%'
										height={300}
									>
										<PieChart>
											<Pie
												data={ledgerData.categoryBreakdown as any}
												cx='50%'
												cy='50%'
												innerRadius={60}
												outerRadius={120}
												paddingAngle={2}
												dataKey='total'
											>
												{ledgerData.categoryBreakdown.map(
													(_entry: CategoryBreakdown, index: number) => (
														<Cell
															key={`cell-${index}`}
															fill={COLORS[index % COLORS.length]}
														/>
													)
												)}
											</Pie>
											<Tooltip content={<PieTooltip />} />
										</PieChart>
									</ResponsiveContainer>
									<div className='mt-4 grid grid-cols-2 gap-2'>
										{ledgerData.categoryBreakdown.map(
											(entry: CategoryBreakdown, index: number) => (
												<div
													key={entry.category}
													className='flex items-center gap-2'
												>
													<div
														className='w-3 h-3 rounded-full'
														style={{
															backgroundColor: COLORS[index % COLORS.length],
														}}
													/>
													<span className='text-sm text-gray-600 truncate'>
														{entry.category}
													</span>
												</div>
											)
										)}
									</div>
								</>
							) : (
								<div className='flex items-center justify-center h-[300px] text-gray-500'>
									No category data available
								</div>
							)}
						</div>
					</div>

					{/* Employee Breakdown Table */}
					<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
						<div className='p-6 border-b border-gray-100'>
							<h3 className='text-xl font-semibold text-gray-900'>
								Employee Financial Summary
							</h3>
						</div>
						<div className='overflow-x-auto'>
							{ledgerData.employeeBreakdown &&
							ledgerData.employeeBreakdown.length > 0 ? (
								<table className='w-full'>
									<thead className='bg-gray-50 border-b border-gray-200'>
										<tr>
											<th className='text-left py-4 px-6 font-semibold text-gray-900'>
												Employee
											</th>
											<th className='text-right py-4 px-6 font-semibold text-gray-900'>
												Salary
											</th>
											<th className='text-right py-4 px-6 font-semibold text-gray-900'>
												Reimbursements
											</th>
											<th className='text-right py-4 px-6 font-semibold text-gray-900'>
												Expenses
											</th>
											<th className='text-right py-4 px-6 font-semibold text-gray-900'>
												Total Paid
											</th>
										</tr>
									</thead>
									<tbody className='divide-y divide-gray-100'>
										{ledgerData.employeeBreakdown.map((employee) => (
											<tr
												key={employee.id}
												className='hover:bg-gray-50 transition-colors'
											>
												<td className='py-4 px-6'>
													<div className='font-medium text-gray-900'>
														{employee.name}
													</div>
												</td>
												<td className='py-4 px-6 text-right font-medium'>
													{formatCurrency(employee.salary)}
												</td>
												<td className='py-4 px-6 text-right font-medium text-green-600'>
													{formatCurrency(employee.reimbursements)}
												</td>
												<td className='py-4 px-6 text-right font-medium text-blue-600'>
													{formatCurrency(employee.expenses)}
												</td>
												<td className='py-4 px-6 text-right font-bold text-gray-900'>
													{formatCurrency(employee.total)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							) : (
								<div className='p-8 text-center text-gray-500'>
									No employee data available
								</div>
							)}
						</div>
					</div>
				</>
			) : (
				<TransactionHistory
					year={selectedYear}
					month={selectedMonth}
					employeeId={selectedEmployee}
				/>
			)}
		</div>
	);
};

export default LedgerOverview;
