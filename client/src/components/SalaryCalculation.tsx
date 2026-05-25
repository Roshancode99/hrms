import { useState, useEffect } from 'react';
import {
	Calendar,
	Calculator,
	Play,
	CheckCircle,
	AlertCircle,
	Eye,
	X,
} from 'lucide-react';
import api from '../services/api';

interface Employee {
	id: string;
	name: string;
	email: string;
	position: string;
}

interface SalaryRecord {
	id: string;
	employee: Employee;
	month: number;
	year: number;
	presentDays: number;
	absentDays: number;
	totalWorkingDays: number;
	basicSalaryEarned: number;
	hraEarned: number;
	allowancesEarned: number;
	overtimePay: number;
	lateDeductions: number;
	leaveDeductions: number;
	grossSalary: number;
	totalDeductions: number;
	netSalary: number;
	status: string;
	salaryStructure: {
		basicPay: number;
		hra: number;
		allowances: number;
		deductions: number;
	};
}

// New Breakdown Modal Component
const SalaryBreakdownModal = ({
	record,
	onClose,
}: {
	record: SalaryRecord | null;
	onClose: () => void;
}) => {
	if (!record) return null;

	const dailyBasicRate = record.salaryStructure.basicPay / 30;
	const dailyHraRate = record.salaryStructure.hra / 30;
	const dailyAllowanceRate = record.salaryStructure.allowances / 30;

	const months = [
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

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-100'>
					<div className='flex items-center gap-3'>
						<div className='bg-gray-100 p-2 rounded-lg'>
							<Calculator className='w-6 h-6 text-gray-700' />
						</div>
						<div>
							<h2 className='text-xl font-semibold text-gray-900'>
								Salary Breakdown
							</h2>
							<p className='text-sm text-gray-500'>
								{record.employee.name} - {months[record.month - 1]}{' '}
								{record.year}
							</p>
						</div>
					</div>
					<button
						onClick={onClose}
						className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
					>
						<X className='w-5 h-5 text-gray-500' />
					</button>
				</div>

				{/* Content */}
				<div className='p-6 space-y-6'>
					{/* Employee & Attendance Info */}
					<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
						<div className='bg-blue-50 p-4 rounded-xl'>
							<h3 className='font-semibold text-blue-900 mb-3'>
								Employee Details
							</h3>
							<div className='space-y-2 text-sm'>
								<div className='flex justify-between'>
									<span className='text-blue-700'>Name:</span>
									<span className='font-medium text-blue-900'>
										{record.employee.name}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-blue-700'>Position:</span>
									<span className='font-medium text-blue-900'>
										{record.employee.position || 'N/A'}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-blue-700'>Email:</span>
									<span className='font-medium text-blue-900'>
										{record.employee.email}
									</span>
								</div>
							</div>
						</div>

						<div className='bg-green-50 p-4 rounded-xl'>
							<h3 className='font-semibold text-green-900 mb-3'>
								Attendance Summary
							</h3>
							<div className='space-y-2 text-sm'>
								<div className='flex justify-between'>
									<span className='text-green-700'>Present Days:</span>
									<span className='font-bold text-green-900'>
										{record.presentDays}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-green-700'>Absent Days:</span>
									<span className='font-medium text-green-900'>
										{record.absentDays}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-green-700'>Working Days:</span>
									<span className='font-medium text-green-900'>
										{record.totalWorkingDays}
									</span>
								</div>
							</div>
						</div>
					</div>

					{/* Daily Rates */}
					<div className='bg-gray-50 p-4 rounded-xl'>
						<h3 className='font-semibold text-gray-900 mb-3'>
							Daily Rates (Based on 30 Days)
						</h3>
						<div className='grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
							<div className='flex justify-between'>
								<span className='text-gray-600'>Daily Basic Rate:</span>
								<span className='font-medium'>
									₹{dailyBasicRate.toLocaleString()}
								</span>
							</div>
							<div className='flex justify-between'>
								<span className='text-gray-600'>Daily HRA Rate:</span>
								<span className='font-medium'>
									₹{dailyHraRate.toLocaleString()}
								</span>
							</div>
							<div className='flex justify-between'>
								<span className='text-gray-600'>Daily Allowance Rate:</span>
								<span className='font-medium'>
									₹{dailyAllowanceRate.toLocaleString()}
								</span>
							</div>
						</div>
					</div>

					{/* Earnings Breakdown */}
					<div className='bg-white border border-gray-200 rounded-xl p-4'>
						<h3 className='font-semibold text-gray-900 mb-4'>
							Earnings Calculation
						</h3>
						<div className='space-y-3'>
							<div className='flex justify-between items-center py-2 border-b border-gray-100'>
								<div>
									<span className='text-gray-700'>Basic Salary</span>
									<div className='text-xs text-gray-500'>
										{record.presentDays} days × ₹
										{dailyBasicRate.toLocaleString()}
									</div>
								</div>
								<span className='font-medium text-gray-900'>
									₹{record.basicSalaryEarned.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center py-2 border-b border-gray-100'>
								<div>
									<span className='text-gray-700'>HRA</span>
									<div className='text-xs text-gray-500'>
										{record.presentDays} days × ₹{dailyHraRate.toLocaleString()}
									</div>
								</div>
								<span className='font-medium text-gray-900'>
									₹{record.hraEarned.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center py-2 border-b border-gray-100'>
								<div>
									<span className='text-gray-700'>Allowances</span>
									<div className='text-xs text-gray-500'>
										{record.presentDays} days × ₹
										{dailyAllowanceRate.toLocaleString()}
									</div>
								</div>
								<span className='font-medium text-gray-900'>
									₹{record.allowancesEarned.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center py-2 bg-green-50 px-3 rounded-lg'>
								<span className='font-semibold text-green-800'>
									Gross Salary
								</span>
								<span className='font-bold text-green-800 text-lg'>
									₹{record.grossSalary.toLocaleString()}
								</span>
							</div>
						</div>
					</div>

					{/* Deductions Breakdown */}
					<div className='bg-white border border-gray-200 rounded-xl p-4'>
						<h3 className='font-semibold text-gray-900 mb-4'>Deductions</h3>
						<div className='space-y-3'>
							<div className='flex justify-between items-center py-2 border-b border-gray-100'>
								<span className='text-gray-700'>Fixed Deductions</span>
								<span className='font-medium text-red-600'>
									₹{record.salaryStructure.deductions.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center py-2 border-b border-gray-100'>
								<div>
									<span className='text-gray-700'>Leave Deductions</span>
									<div className='text-xs text-gray-500'>
										(No deductions - you only get paid for days worked)
									</div>
								</div>
								<span className='font-medium text-gray-900'>
									₹{record.leaveDeductions.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center py-2 bg-red-50 px-3 rounded-lg'>
								<span className='font-semibold text-red-800'>
									Total Deductions
								</span>
								<span className='font-bold text-red-800 text-lg'>
									₹{record.totalDeductions.toLocaleString()}
								</span>
							</div>
						</div>
					</div>

					{/* Final Calculation */}
					<div className='bg-gradient-to-r from-blue-50 to-green-50 border-2 border-blue-200 rounded-xl p-6'>
						<h3 className='font-semibold text-gray-900 mb-4 text-center'>
							Final Calculation
						</h3>
						<div className='space-y-3'>
							<div className='flex justify-between items-center text-lg'>
								<span className='text-gray-700'>Gross Salary:</span>
								<span className='font-semibold text-green-600'>
									₹{record.grossSalary.toLocaleString()}
								</span>
							</div>

							<div className='flex justify-between items-center text-lg'>
								<span className='text-gray-700'>Total Deductions:</span>
								<span className='font-semibold text-red-600'>
									-₹{record.totalDeductions.toLocaleString()}
								</span>
							</div>

							<div className='border-t-2 border-gray-300 pt-3'>
								<div className='flex justify-between items-center text-xl'>
									<span className='font-bold text-gray-900'>Net Salary:</span>
									<span className='font-bold text-blue-600 text-2xl'>
										₹{record.netSalary.toLocaleString()}
									</span>
								</div>
							</div>
						</div>
					</div>

					{/* Summary */}
					<div className='bg-gray-100 p-4 rounded-xl'>
						<h4 className='font-semibold text-gray-900 mb-2'>
							Calculation Summary
						</h4>
						<p className='text-sm text-gray-600'>
							This salary is calculated based on{' '}
							<span className='font-semibold'>
								{record.presentDays} working days
							</span>{' '}
							out of
							<span className='font-semibold'>
								{' '}
								{record.totalWorkingDays} total working days
							</span>{' '}
							in {months[record.month - 1]} {record.year}. Each salary component
							(Basic, HRA, Allowances) is calculated using daily rates based on
							a 30-day month. You are only paid for the days you worked - no
							deductions are made for absent days.
						</p>
					</div>
				</div>

				{/* Footer */}
				<div className='flex justify-end gap-3 p-6 border-t border-gray-100'>
					<button
						onClick={onClose}
						className='px-6 py-2 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors'
					>
						Close
					</button>
				</div>
			</div>
		</div>
	);
};

const SalaryCalculation = () => {
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [salaryRecords, setSalaryRecords] = useState<SalaryRecord[]>([]);
	const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
	const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
	const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [calculating, setCalculating] = useState(false);
	const [showBreakdown, setShowBreakdown] = useState(false);
	const [selectedRecord, setSelectedRecord] = useState<SalaryRecord | null>(
		null
	);

	useEffect(() => {
		fetchEmployees();
		fetchSalaryRecords();
	}, [selectedMonth, selectedYear]);

	const fetchEmployees = async () => {
		try {
			const response = await api.get('/employees');
			setEmployees(response.data);
		} catch (error) {
			console.error('Error fetching employees:', error);
		}
	};

	const fetchSalaryRecords = async () => {
		setLoading(true);
		try {
			const response = await api.get('/accounts/salary-records', {
				params: { month: selectedMonth, year: selectedYear },
			});
			setSalaryRecords(response.data);
		} catch (error) {
			console.error('Error fetching salary records:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleBulkCalculation = async () => {
		if (selectedEmployees.length === 0) {
			alert('Please select at least one employee');
			return;
		}

		setCalculating(true);
		try {
			const response = await api.post('/accounts/bulk-calculate-salaries', {
				month: selectedMonth,
				year: selectedYear,
				employeeIds: selectedEmployees,
			});

			console.log('Calculation results:', response.data);
			fetchSalaryRecords();
			alert(
				`Successfully calculated salaries for ${response.data.success} employees`
			);
		} catch (error) {
			console.error('Error calculating salaries:', error);
			alert('Failed to calculate salaries');
		} finally {
			setCalculating(false);
		}
	};

	const toggleEmployeeSelection = (employeeId: string) => {
		setSelectedEmployees((prev) =>
			prev.includes(employeeId)
				? prev.filter((id) => id !== employeeId)
				: [...prev, employeeId]
		);
	};

	const selectAllEmployees = () => {
		setSelectedEmployees(employees.map((emp) => emp.id));
	};

	const clearSelection = () => {
		setSelectedEmployees([]);
	};

	const handleViewBreakdown = (record: SalaryRecord) => {
		setSelectedRecord(record);
		setShowBreakdown(true);
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case 'Approved':
				return <CheckCircle className='w-4 h-4 text-green-600' />;
			case 'Paid':
				return <CheckCircle className='w-4 h-4 text-blue-600' />;
			default:
				return <AlertCircle className='w-4 h-4 text-yellow-600' />;
		}
	};

	const months = [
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

	return (
		<div className='max-w-7xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<div className='flex items-center justify-between'>
					<div>
						<h1 className='text-3xl font-bold text-gray-900'>
							Salary Calculation
						</h1>
						<p className='text-gray-600 mt-1'>
							Calculate monthly salaries based on attendance
						</p>
					</div>
				</div>
			</div>

			{/* Calculation Controls */}
			<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-6'>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Month
						</label>
						<select
							value={selectedMonth}
							onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
							className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
						>
							{months.map((month, index) => (
								<option
									key={index}
									value={index + 1}
								>
									{month}
								</option>
							))}
						</select>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Year
						</label>
						<select
							value={selectedYear}
							onChange={(e) => setSelectedYear(parseInt(e.target.value))}
							className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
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

					<div className='flex items-end'>
						<button
							onClick={selectAllEmployees}
							className='px-4 py-3 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 mr-2'
						>
							Select All
						</button>
						<button
							onClick={clearSelection}
							className='px-4 py-3 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50'
						>
							Clear
						</button>
					</div>

					<div className='flex items-end'>
						<button
							onClick={handleBulkCalculation}
							disabled={calculating || selectedEmployees.length === 0}
							className='w-full bg-gray-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2'
						>
							{calculating ? (
								<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
							) : (
								<Play className='w-4 h-4' />
							)}
							{calculating ? 'Calculating...' : 'Calculate Salaries'}
						</button>
					</div>
				</div>

				{/* Employee Selection */}
				<div className='border-t border-gray-100 pt-4'>
					<h3 className='text-lg font-medium text-gray-900 mb-4'>
						Select Employees ({selectedEmployees.length} selected)
					</h3>
					<div className='grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-48 overflow-y-auto'>
						{employees.map((employee) => (
							<label
								key={employee.id}
								className='flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer'
							>
								<input
									type='checkbox'
									checked={selectedEmployees.includes(employee.id)}
									onChange={() => toggleEmployeeSelection(employee.id)}
									className='rounded border-gray-300 text-gray-900 focus:ring-gray-900'
								/>
								<div className='flex-1'>
									<p className='text-sm font-medium text-gray-900'>
										{employee.name}
									</p>
									<p className='text-xs text-gray-500'>{employee.position}</p>
								</div>
							</label>
						))}
					</div>
				</div>
			</div>

			{/* Salary Records */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<div className='flex items-center justify-between'>
						<h2 className='text-xl font-semibold text-gray-900'>
							Salary Records - {months[selectedMonth - 1]} {selectedYear}
						</h2>
						<div className='flex items-center gap-2'>
							<Calculator className='w-5 h-5 text-gray-500' />
							<span className='text-sm text-gray-500'>
								{salaryRecords.length} records
							</span>
						</div>
					</div>
				</div>

				{loading ? (
					<div className='text-center py-12'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto'></div>
						<p className='text-gray-500 mt-4'>Loading salary records...</p>
					</div>
				) : (
					<div className='overflow-x-auto'>
						<table className='w-full'>
							<thead className='bg-gray-50 border-b border-gray-200'>
								<tr>
									<th className='text-left py-4 px-6 font-semibold text-gray-900'>
										Employee
									</th>
									<th className='text-center py-4 px-6 font-semibold text-gray-900'>
										Attendance
									</th>
									<th className='text-right py-4 px-6 font-semibold text-gray-900'>
										Gross Salary
									</th>
									<th className='text-right py-4 px-6 font-semibold text-gray-900'>
										Net Salary
									</th>
									<th className='text-center py-4 px-6 font-semibold text-gray-900'>
										Status
									</th>
									<th className='text-center py-4 px-6 font-semibold text-gray-900'>
										Actions
									</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-gray-100'>
								{salaryRecords.map((record) => (
									<tr
										key={record.id}
										className='hover:bg-gray-50 transition-colors'
									>
										<td className='py-4 px-6'>
											<div>
												<p className='font-medium text-gray-900'>
													{record.employee.name}
												</p>
												<p className='text-sm text-gray-500'>
													{record.employee.email}
												</p>
											</div>
										</td>
										<td className='py-4 px-6 text-center'>
											<div className='text-sm'>
												<p className='font-medium text-gray-900'>
													{record.presentDays}/{record.totalWorkingDays}
												</p>
												<p className='text-gray-500'>Present Days</p>
											</div>
										</td>
										<td className='py-4 px-6 text-right font-medium'>
											₹{record.grossSalary.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right font-bold text-green-600'>
											₹{record.netSalary.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-center'>
											<div className='flex items-center justify-center gap-2'>
												{getStatusIcon(record.status)}
												<span className='text-sm font-medium'>
													{record.status}
												</span>
											</div>
										</td>
										<td className='py-4 px-6 text-center'>
											<button
												onClick={() => handleViewBreakdown(record)}
												className='bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors p-2 rounded-lg flex items-center gap-1 mx-auto'
												title='View Salary Breakdown'
											>
												<Eye className='w-4 h-4' />
												<span className='text-xs font-medium'>Breakdown</span>
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				{!loading && salaryRecords.length === 0 && (
					<div className='text-center py-12'>
						<Calendar className='w-12 h-12 text-gray-400 mx-auto mb-4' />
						<p className='text-gray-500'>
							No salary records found for {months[selectedMonth - 1]}{' '}
							{selectedYear}
						</p>
						<p className='text-sm text-gray-400 mt-1'>
							Select employees and click "Calculate Salaries" to generate
							records
						</p>
					</div>
				)}
			</div>

			{/* Salary Breakdown Modal */}
			{showBreakdown && (
				<SalaryBreakdownModal
					record={selectedRecord}
					onClose={() => {
						setShowBreakdown(false);
						setSelectedRecord(null);
					}}
				/>
			)}
		</div>
	);
};

export default SalaryCalculation;
