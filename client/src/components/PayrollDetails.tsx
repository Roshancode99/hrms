import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
	ArrowLeft,
	Download,
	CheckCircle,
	Users,
	DollarSign,
	FileText,
	Receipt,
	RefreshCw,
	Trash2,
} from 'lucide-react';
import api from '../services/api';
import SalarySlipGenerator from './SalarySlipGenerator';

interface PayrollEntry {
	id: string;
	employeeName: string;
	employeeEmail: string;
	position: string;
	presentDays: number;
	totalWorkingDays: number;
	basicPay: number;
	hra: number;
	allowances: number;
	deductions: number;
	grossSalary: number;
	netSalary: number;
	paymentStatus: string;
	employee: {
		id: string;
		name: string;
		email: string;
	};
}

interface PayrollSheet {
	id: string;
	title: string;
	month: number;
	year: number;
	totalEmployees: number;
	totalGrossSalary: number;
	totalNetSalary: number;
	totalDeductions: number;
	status: string;
	generatedAt: string;
	finalizedAt?: string;
	payrollEntries: PayrollEntry[];
}

const PayrollDetails = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [payrollSheet, setPayrollSheet] = useState<PayrollSheet | null>(null);
	const [loading, setLoading] = useState(true);
	const [finalizing, setFinalizing] = useState(false);
	const [regenerating, setRegenerating] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [showSalarySlips, setShowSalarySlips] = useState(false);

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
		if (id) {
			fetchPayrollDetails();
		}
	}, [id]);

	const fetchPayrollDetails = async () => {
		try {
			setLoading(true);
			const response = await api.get(`/payroll/sheets`);
			const sheet = response.data.find((s: PayrollSheet) => s.id === id);
			setPayrollSheet(sheet || null);
		} catch (error) {
			console.error('Error fetching payroll details:', error);
			setPayrollSheet(null);
		} finally {
			setLoading(false);
		}
	};

	const handleExportExcel = async () => {
		if (!payrollSheet) return;

		try {
			const response = await api.get(`/payroll/export/${payrollSheet.id}`, {
				responseType: 'blob',
			});

			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement('a');
			link.href = url;
			link.setAttribute('download', `${payrollSheet.title}.xlsx`);
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error exporting payroll:', error);
			alert('Failed to export payroll sheet');
		}
	};

	const handleRegenerateFromDetails = async () => {
		if (!payrollSheet) return;

		let confirmMessage =
			`Are you sure you want to regenerate "${payrollSheet.title}"?\n\n` +
			'This will:\n' +
			'• Update all salary amounts with current salary structures\n' +
			'• Delete any existing salary slips for this period\n' +
			'• Recalculate all totals\n';

		if (payrollSheet.status === 'Finalized') {
			confirmMessage += '• Reset payroll status from Finalized to Draft\n';
		}

		confirmMessage += '\nThis action cannot be undone.';

		const confirmRegenerate = window.confirm(confirmMessage);
		if (!confirmRegenerate) return;

		try {
			setRegenerating(true);
			const response = await api.put(`/payroll/regenerate/${payrollSheet.id}`, {
				force: payrollSheet.status === 'Finalized',
			});
			alert(response.data.message || 'Payroll sheet regenerated successfully');
			fetchPayrollDetails(); // Refresh the details
		} catch (error: any) {
			console.error('Error regenerating payroll:', error);
			alert(
				error.response?.data?.message || 'Failed to regenerate payroll sheet'
			);
		} finally {
			setRegenerating(false);
		}
	};

	const handleDeleteFromDetails = async () => {
		if (!payrollSheet) return;

		let confirmMessage =
			`Are you sure you want to DELETE "${payrollSheet.title}"?\n\n` 
			

		if (payrollSheet.status === 'Finalized') {
			confirmMessage += '\This is a FINALIZED payroll sheet!\n';
		}

		

		const confirmDelete = window.confirm(confirmMessage);
		if (!confirmDelete) return;

		try {
			setDeleting(true);
			const response = await api.delete(`/payroll/delete/${payrollSheet.id}`, {
				data: { force: payrollSheet.status === 'Finalized' },
			});

			alert(response.data.message || 'Payroll sheet deleted successfully');
			navigate('/accounts/payroll'); // Redirect back to payroll list
		} catch (error: any) {
			console.error('Error deleting payroll:', error);
			alert(error.response?.data?.message || 'Failed to delete payroll sheet');
		} finally {
			setDeleting(false);
		}
	};

	const handleFinalizePayroll = async () => {
		if (!payrollSheet) return;

		try {
			setFinalizing(true);
			await api.put(`/payroll/finalize/${payrollSheet.id}`);
			fetchPayrollDetails(); // Refresh data
			alert('Payroll sheet finalized successfully');
		} catch (error) {
			console.error('Error finalizing payroll:', error);
			alert('Failed to finalize payroll sheet');
		} finally {
			setFinalizing(false);
		}
	};

	if (loading) {
		return (
			<div className='max-w-7xl mx-auto p-6'>
				<div className='text-center py-12'>
					<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto'></div>
					<p className='text-gray-500 mt-4'>Loading payroll details...</p>
				</div>
			</div>
		);
	}

	if (!payrollSheet) {
		return (
			<div className='max-w-7xl mx-auto p-6'>
				<div className='text-center py-12'>
					<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
					<p className='text-gray-500'>Payroll sheet not found</p>
					<button
						onClick={() => navigate('/accounts/payroll')}
						className='mt-4 text-blue-600 hover:text-blue-800'
					>
						Back to Payroll Management
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<div className='flex items-center gap-4 mb-4'>
					<button
						onClick={() => navigate('/accounts/payroll')}
						className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
					>
						<ArrowLeft className='w-5 h-5 text-gray-600' />
					</button>
					<div className='flex-1'>
						<h1 className='text-3xl font-bold text-gray-900'>
							{payrollSheet.title}
						</h1>
						<p className='text-gray-600 mt-1'>
							{months[payrollSheet.month - 1]} {payrollSheet.year} • Generated
							on {new Date(payrollSheet.generatedAt).toLocaleDateString()}
						</p>
					</div>
					<div className='flex items-center gap-3'>
						<span
							className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
								payrollSheet.status === 'Finalized'
									? 'bg-green-100 text-green-800'
									: 'bg-yellow-100 text-yellow-800'
							}`}
						>
							{payrollSheet.status === 'Finalized' && (
								<CheckCircle className='w-4 h-4 mr-1' />
							)}
							{payrollSheet.status}
						</span>
					</div>
				</div>

				{/* Action Buttons */}
				<div className='flex items-center gap-3 flex-wrap'>
					<button
						onClick={handleExportExcel}
						className='bg-green-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-green-700 transition-colors flex items-center gap-2'
					>
						<Download className='w-4 h-4' />
						Export Excel
					</button>

					<button
						onClick={() => setShowSalarySlips(true)}
						className='bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors flex items-center gap-2'
					>
						<Receipt className='w-4 h-4' />
						Salary Slips
					</button>

					<button
						onClick={handleRegenerateFromDetails}
						disabled={regenerating}
						className='bg-orange-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center gap-2'
					>
						{regenerating ? (
							<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
						) : (
							<RefreshCw className='w-4 h-4' />
						)}
						{regenerating ? 'Regenerating...' : 'Regenerate'}
					</button>

					<button
						onClick={handleDeleteFromDetails}
						disabled={deleting}
						className={`px-4 py-2 rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2 ${
							payrollSheet.status === 'Finalized'
								? 'bg-red-700 hover:bg-red-800 text-white'
								: 'bg-red-600 hover:bg-red-700 text-white'
						}`}
					>
						{deleting ? (
							<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
						) : (
							<Trash2 className='w-4 h-4' />
						)}
						{deleting ? 'Deleting...' : 'Delete'}
					</button>

					{payrollSheet.status === 'Draft' && (
						<button
							onClick={handleFinalizePayroll}
							disabled={finalizing}
							className='bg-purple-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-2'
						>
							{finalizing ? (
								<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
							) : (
								<CheckCircle className='w-4 h-4' />
							)}
							{finalizing ? 'Finalizing...' : 'Finalize Payroll'}
						</button>
					)}
				</div>
			</div>

			{/* Summary Cards */}
			<div className='grid grid-cols-1 md:grid-cols-4 gap-6 mb-8'>
				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-blue-50 p-3 rounded-lg'>
							<Users className='w-6 h-6 text-blue-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								{payrollSheet.totalEmployees}
							</p>
							<p className='text-sm text-gray-500'>Total Employees</p>
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-green-50 p-3 rounded-lg'>
							<DollarSign className='w-6 h-6 text-green-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								₹{payrollSheet.totalGrossSalary.toLocaleString()}
							</p>
							<p className='text-sm text-gray-500'>Total Gross Salary</p>
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-red-50 p-3 rounded-lg'>
							<FileText className='w-6 h-6 text-red-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								₹{payrollSheet.totalDeductions.toLocaleString()}
							</p>
							<p className='text-sm text-gray-500'>Total Deductions</p>
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-purple-50 p-3 rounded-lg'>
							<DollarSign className='w-6 h-6 text-purple-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-purple-600'>
								₹{payrollSheet.totalNetSalary.toLocaleString()}
							</p>
							<p className='text-sm text-gray-500'>Total Net Salary</p>
						</div>
					</div>
				</div>
			</div>

			{/* Payroll Entries Table */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h2 className='text-xl font-semibold text-gray-900'>
						Employee Payroll Details
					</h2>
				</div>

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
									Basic Pay
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									HRA
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Allowances
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Gross Salary
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Deductions
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Net Salary
								</th>
								<th className='text-center py-4 px-6 font-semibold text-gray-900'>
									Status
								</th>
							</tr>
						</thead>
						<tbody className='divide-y divide-gray-100'>
							{payrollSheet.payrollEntries.map((entry) => (
								<tr
									key={entry.id}
									className='hover:bg-gray-50 transition-colors'
								>
									<td className='py-4 px-6'>
										<div>
											<p className='font-medium text-gray-900'>
												{entry.employeeName}
											</p>
											<p className='text-sm text-gray-500'>
												{entry.employeeEmail}
											</p>
											{entry.position && (
												<p className='text-xs text-gray-400'>
													{entry.position}
												</p>
											)}
										</div>
									</td>
									<td className='py-4 px-6 text-center'>
										<div className='text-sm'>
											<p className='font-medium text-gray-900'>
												{entry.presentDays}/{entry.totalWorkingDays}
											</p>
											<p className='text-gray-500'>days</p>
										</div>
									</td>
									<td className='py-4 px-6 text-right font-medium'>
										₹{entry.basicPay.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-right font-medium'>
										₹{entry.hra.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-right font-medium'>
										₹{entry.allowances.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-right font-bold text-green-600'>
										₹{entry.grossSalary.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-right font-medium text-red-600'>
										₹{entry.deductions.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-right font-bold text-purple-600'>
										₹{entry.netSalary.toLocaleString()}
									</td>
									<td className='py-4 px-6 text-center'>
										<span
											className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
												entry.paymentStatus === 'Paid'
													? 'bg-green-100 text-green-800'
													: 'bg-yellow-100 text-yellow-800'
											}`}
										>
											{entry.paymentStatus}
										</span>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>

			{/* Salary Slip Generator Modal */}
			{showSalarySlips && (
				<SalarySlipGenerator
					payrollSheet={payrollSheet}
					onClose={() => setShowSalarySlips(false)}
				/>
			)}
		</div>
	);
};

export default PayrollDetails;
