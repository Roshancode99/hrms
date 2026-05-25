import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
	
	Download,
	Mail,
	Save,
	Loader2,
	Search,
	IndianRupee,
} from 'lucide-react';
import jsPDF from 'jspdf';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import type { AppRootState } from '../redux/store';

interface Employee {
	id: string;
	name: string;
	email: string;
	salary?: number;
	// Other fields...
}

const Accounts = () => {
	const user = useSelector((state: AppRootState) => state.auth.user);
	const { toast } = useToast();
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [loading, setLoading] = useState(false);
	const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
		null
	);
	const [monthlySalary, setMonthlySalary] = useState<number>(0);
	const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
	const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
	const [calculatedSalary, setCalculatedSalary] = useState<number | null>(null);
	const [searchTerm, setSearchTerm] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [isGenerating, setIsGenerating] = useState(false);

	useEffect(() => {
		fetchEmployees();
	}, []);

	const fetchEmployees = async () => {
		setLoading(true);
		try {
			const response = await api.get('/employees');
			setEmployees(response.data);
			console.log('Fetched employees:', response.data);
		} catch (err) {
			toast({
				title: 'Failed to fetch employees',
				variant: 'destructive',
			});
		} finally {
			setLoading(false);
		}
	};

	const handleSelectEmployee = (emp: Employee) => {
		setSelectedEmployee(emp);
		setMonthlySalary(emp.salary || 0);
		setCalculatedSalary(null);
	};

	const handleSetSalary = async () => {
		if (!selectedEmployee) return;
		setIsSaving(true);
		try {
			await api.put(`/employees/${selectedEmployee.id}/salary`, {
				salary: monthlySalary,
			});
			toast({
				title: 'Salary updated successfully',
				variant: 'success',
			});
			fetchEmployees();
		} catch (err) {
			toast({
				title: 'Failed to update salary',
				variant: 'destructive',
			});
		} finally {
			setIsSaving(false);
		}
	};

const handleCalculateSalary = async () => {
	if (!selectedEmployee) return;
	setIsGenerating(true);
	try {
		const response = await api.get(
			`/employees/${selectedEmployee.id}/salary/calculate`,
			{
				params: { month: selectedMonth, year: selectedYear },
			}
		);
		setCalculatedSalary(response.data.calculatedSalary);
		toast({
			title: 'Salary calculated',
			variant: 'success',
		});
	} catch (err) {
		toast({
			title: 'Failed to calculate salary',
			description: 'No attendance data available for the selected period',
			variant: 'destructive',
		});
	} finally {
		setIsGenerating(false);
	}
};
	const generatePDF = () => {
		if (!selectedEmployee || calculatedSalary === null) return null;
		const doc = new jsPDF();
		doc.setFontSize(18);
		doc.text('Salary Slip', 20, 20);
		doc.setFontSize(12);
		doc.text(`Employee: ${selectedEmployee.name}`, 20, 30);
		doc.text(`Email: ${selectedEmployee.email}`, 20, 40);
		doc.text(`Month/Year: ${selectedMonth}/${selectedYear}`, 20, 50);
		doc.text(
			`Monthly Salary: ₹${monthlySalary.toLocaleString('en-IN')}`,
			20,
			60
		);
		doc.text(
			`Calculated Salary: ₹${calculatedSalary.toLocaleString('en-IN')}`,
			20,
			70
		);
		doc.text(
			`Generated on: ${new Date().toLocaleDateString('en-US', {
				weekday: 'long',
				year: 'numeric',
				month: 'long',
				day: 'numeric',
			})}`,
			20,
			80
		);
		return doc;
	};

	const handleDownload = () => {
		const doc = generatePDF();
		if (doc)
			doc.save(
				`salary-slip-${selectedEmployee?.name}-${selectedMonth}-${selectedYear}.pdf`
			);
	};

	const handleMail = async () => {
		if (!selectedEmployee) return;
		setIsGenerating(true);
		try {
			const pdf = generatePDF();
			if (!pdf) return;
			const pdfBase64 = pdf.output('datauristring').split(',')[1];
			await api.post(`/employees/${selectedEmployee.id}/slip/mail`, {
				pdfBase64,
				month: selectedMonth,
				year: selectedYear,
			});
			toast({
				title: 'Salary slip mailed successfully',
				variant: 'success',
			});
		} catch (err) {
			toast({
				title: 'Failed to mail slip',
				variant: 'destructive',
			});
		} finally {
			setIsGenerating(false);
		}
	};

	const filteredEmployees = employees.filter((emp) =>
		emp.name.toLowerCase().includes(searchTerm.toLowerCase())
	);

	if (user?.role !== 'Admin' && user?.role !== 'teamLead') {
		return (
			<div className='flex items-center justify-center min-h-screen'>
				<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg'>
					Access Denied - You don't have permission to view this page
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50 p-4 md:p-8'>
			<div className='max-w-6xl mx-auto'>
				{/* Header */}
				<div className='flex flex-col md:flex-row justify-between items-start md:items-center mb-8'>
					<div className='flex items-center mb-4 md:mb-0'>
						<div className='bg-blue-100 p-3 rounded-full mr-4'>
							<IndianRupee className='w-6 h-6 text-blue-600' />
						</div>
						<div>
							<h1 className='text-2xl md:text-3xl font-bold text-gray-800'>
								Accounts Portal
							</h1>
							<p className='text-gray-600'>
								Manage employee salaries and generate pay slips
							</p>
						</div>
					</div>

					{/* Month/Year Selector */}
					<div className='flex gap-2 bg-white p-3 rounded-lg shadow-sm'>
						<select
							value={selectedMonth}
							onChange={(e) => setSelectedMonth(Number(e.target.value))}
							className='bg-gray-50 border border-gray-300 text-gray-700 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500'
						>
							{Array.from({ length: 12 }, (_, i) => (
								<option
									key={i + 1}
									value={i + 1}
								>
									{new Date(2000, i, 1).toLocaleString('default', {
										month: 'short',
									})}
								</option>
							))}
						</select>
						<input
							type='number'
							value={selectedYear}
							onChange={(e) => setSelectedYear(Number(e.target.value))}
							className='w-20 bg-gray-50 border border-gray-300 text-gray-700 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500'
						/>
					</div>
				</div>

				<div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
					{/* Employee List */}
					<div className='lg:col-span-1'>
						<div className='bg-white rounded-xl shadow-md overflow-hidden'>
							<div className='p-4 border-b border-gray-100'>
								<div className='relative'>
									<Search className='absolute left-3 top-3 w-5 h-5 text-gray-400' />
									<input
										type='text'
										placeholder='Search employees...'
										value={searchTerm}
										onChange={(e) => setSearchTerm(e.target.value)}
										className='w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent'
									/>
								</div>
							</div>

							{loading ? (
								<div className='flex justify-center p-8'>
									<Loader2 className='w-8 h-8 animate-spin text-blue-500' />
								</div>
							) : (
								<ul className='divide-y divide-gray-100 max-h-[500px] overflow-y-auto'>
									{filteredEmployees.map((emp) => (
										<li
											key={emp.id}
											onClick={() => handleSelectEmployee(emp)}
											className={`p-4 cursor-pointer transition-all duration-200 ${
												selectedEmployee?.id === emp.id
													? 'bg-blue-50'
													: 'hover:bg-gray-50'
											}`}
										>
											<div className='flex justify-between items-center'>
												<div>
													<h3 className='font-medium text-gray-900'>
														{emp.name}
													</h3>
													<p className='text-sm text-gray-500'>{emp.email}</p>
												</div>
												<div className='flex items-center'>
													<span className='text-sm font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded'>
														₹
														{emp.salary
															? emp.salary.toLocaleString('en-IN')
															: '--'}
													</span>
												</div>
											</div>
										</li>
									))}
								</ul>
							)}
						</div>
					</div>

					{/* Salary Management */}
					{selectedEmployee && (
						<div className='lg:col-span-2'>
							<div className='bg-white rounded-xl shadow-md overflow-hidden'>
								<div className='p-6 border-b border-gray-100'>
									<h2 className='text-xl font-semibold text-gray-800 mb-1'>
										{selectedEmployee.name}
									</h2>
									<p className='text-gray-600 mb-4'>{selectedEmployee.email}</p>

									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										{/* Set Salary Section */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium text-gray-700 mb-3'>
												Set Monthly Salary
											</h3>
											<div className='flex items-center'>
												<span className='mr-2 text-gray-600'>₹</span>
												<input
													type='number'
													value={monthlySalary}
													onChange={(e) =>
														setMonthlySalary(Number(e.target.value))
													}
													className='flex-1 py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400'
												/>
											</div>
											<button
												onClick={handleSetSalary}
												disabled={isSaving}
												className='mt-3 w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors'
											>
												{isSaving ? (
													<Loader2 className='w-4 h-4 animate-spin' />
												) : (
													<Save className='w-4 h-4' />
												)}
												Save Salary
											</button>
										</div>

										{/* Calculate Salary Section */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium text-gray-700 mb-3'>
												Calculate Salary
											</h3>
											<button
												onClick={handleCalculateSalary}
												disabled={isGenerating || monthlySalary === 0}
												className='w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors'
											>
												{isGenerating ? (
													<Loader2 className='w-4 h-4 animate-spin' />
												) : (
													<IndianRupee className='w-4 h-4' />
												)}
												Calculate Salary
											</button>

											{calculatedSalary !== null && (
												<div className='mt-4 p-3 bg-green-50 rounded-lg border border-green-100'>
													<p className='text-sm text-gray-600'>
														Calculated Salary
													</p>
													<p className='text-xl font-bold text-green-700'>
														₹{calculatedSalary.toLocaleString('en-IN')}
													</p>
												</div>
											)}
										</div>
									</div>
								</div>

								{/* Slip Actions */}
								{calculatedSalary !== null && (
									<div className='p-6 bg-gray-50'>
										<h3 className='font-medium text-gray-700 mb-3'>
											Salary Slip Actions
										</h3>
										<div className='flex flex-wrap gap-3'>
											<button
												onClick={handleDownload}
												disabled={isGenerating}
												className='flex-1 md:flex-none items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors'
											>
												<Download className='w-4 h-4' /> Download Slip
											</button>
											<button
												onClick={handleMail}
												disabled={isGenerating}
												className='flex-1 md:flex-none items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors'
											>
												<Mail className='w-4 h-4' /> Mail Slip
											</button>
										</div>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default Accounts;