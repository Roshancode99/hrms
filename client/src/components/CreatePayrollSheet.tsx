import { useState, useEffect } from 'react';
import { X, DollarSign, Users, Calendar } from 'lucide-react';
import api from '../services/api';

interface Employee {
	id: string;
	name: string;
	email: string;
	position: string;
}

interface CreatePayrollSheetProps {
	onClose: () => void;
	onSuccess: () => void;
}

const CreatePayrollSheet = ({
	onClose,
	onSuccess,
}: CreatePayrollSheetProps) => {
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
	const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
	const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
	const [title, setTitle] = useState('');
	const [loading, setLoading] = useState(false);
	const [generating, setGenerating] = useState(false);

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

	useEffect(() => {
		fetchEmployeesWithSalaryRecords();
		setTitle(`${months[selectedMonth - 1]} ${selectedYear} Payroll`);
	}, [selectedMonth, selectedYear]);

	const fetchEmployeesWithSalaryRecords = async () => {
		try {
			setLoading(true);
			// Get employees who have salary records for the selected period
			const response = await api.get('/accounts/salary-records', {
				params: { month: selectedMonth, year: selectedYear },
			});

			const employeesWithRecords = response.data.map(
				(record: any) => record.employee
			);
			setEmployees(employeesWithRecords);
		} catch (error) {
			console.error('Error fetching employees:', error);
			setEmployees([]);
		} finally {
			setLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (selectedEmployees.length === 0) {
			alert('Please select at least one employee');
			return;
		}

		try {
			setGenerating(true);
			await api.post('/payroll/generate', {
				month: selectedMonth,
				year: selectedYear,
				title,
				employeeIds: selectedEmployees,
			});

			onSuccess();
		} catch (error: any) {
			console.error('Error generating payroll sheet:', error);
			alert(
				error.response?.data?.message || 'Failed to generate payroll sheet'
			);
		} finally {
			setGenerating(false);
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

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-100'>
					<div className='flex items-center gap-3'>
						<div className='bg-gray-100 p-2 rounded-lg'>
							<DollarSign className='w-6 h-6 text-gray-700' />
						</div>
						<div>
							<h2 className='text-xl font-semibold text-gray-900'>
								Generate Payroll Sheet
							</h2>
							<p className='text-sm text-gray-500'>
								Create payroll from calculated salary records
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

				{/* Form */}
				<form
					onSubmit={handleSubmit}
					className='p-6 space-y-6'
				>
					{/* Period Selection */}
					<div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Month *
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
								Year *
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

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Title *
							</label>
							<input
								type='text'
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								required
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
							/>
						</div>
					</div>

					{/* Employee Selection */}
					<div>
						<div className='flex items-center justify-between mb-4'>
							<label className='block text-sm font-medium text-gray-700'>
								Select Employees ({selectedEmployees.length} selected)
							</label>
							<div className='flex gap-2'>
								<button
									type='button'
									onClick={selectAllEmployees}
									className='px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Select All
								</button>
								<button
									type='button'
									onClick={clearSelection}
									className='px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Clear
								</button>
							</div>
						</div>

						{loading ? (
							<div className='text-center py-8'>
								<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto'></div>
								<p className='text-gray-500 mt-2'>Loading employees...</p>
							</div>
						) : employees.length === 0 ? (
							<div className='text-center py-8'>
								<Users className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<p className='text-gray-500'>
									No employees found with salary records for{' '}
									{months[selectedMonth - 1]} {selectedYear}
								</p>
								<p className='text-sm text-gray-400 mt-1'>
									Please calculate salaries first before generating payroll
								</p>
							</div>
						) : (
							<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-xl p-4'>
								{employees.map((employee) => (
									<label
										key={employee.id}
										className='flex items-center space-x-3 p-3 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer'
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
											<p className='text-xs text-gray-500'>
												{employee.position || employee.email}
											</p>
										</div>
									</label>
								))}
							</div>
						)}
					</div>

					{/* Actions */}
					<div className='flex justify-end gap-3 pt-6 border-t border-gray-100'>
						<button
							type='button'
							onClick={onClose}
							className='px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors'
						>
							Cancel
						</button>
						<button
							type='submit'
							disabled={generating || selectedEmployees.length === 0}
							className='px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2'
						>
							{generating ? (
								<>
									<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
									Generating...
								</>
							) : (
								<>
									<Calendar className='w-4 h-4' />
									Generate Payroll
								</>
							)}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default CreatePayrollSheet;
