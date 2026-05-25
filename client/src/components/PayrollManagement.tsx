import { useState, useEffect } from 'react';
import {
	Plus,
	Download,
	CheckCircle,
	FileText,
	Eye,
	DollarSign,
	Users,
	Calendar,
	RefreshCw,
	Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import CreatePayrollSheet from './CreatePayrollSheet';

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
	payrollEntries: any[];
}

const PayrollManagement = () => {
	const [payrollSheets, setPayrollSheets] = useState<PayrollSheet[]>([]);
	const [loading, setLoading] = useState(false);
	const [showCreateModal, setShowCreateModal] = useState(false);
	const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
	const [regenerating, setRegenerating] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<string | null>(null);
	const navigate = useNavigate();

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
		fetchPayrollSheets();
	}, [selectedYear]);

	const fetchPayrollSheets = async () => {
		try {
			setLoading(true);
			const response = await api.get('/payroll/sheets', {
				params: { year: selectedYear },
			});
			setPayrollSheets(response.data);
		} catch (error) {
			console.error('Error fetching payroll sheets:', error);
			setPayrollSheets([]);
		} finally {
			setLoading(false);
		}
	};

	const handleExportExcel = async (payrollId: string, title: string) => {
		try {
			const response = await api.get(`/payroll/export/${payrollId}`, {
				responseType: 'blob',
			});

			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement('a');
			link.href = url;
			link.setAttribute('download', `${title}.xlsx`);
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error exporting payroll:', error);
			alert('Failed to export payroll sheet');
		}
	};

	const handleRegeneratePayroll = async (
		payrollId: string,
		title: string,
		status: string
	) => {
		let confirmMessage =
			`Are you sure you want to regenerate "${title}"?\n\n` +
			'This will:\n' +
			'• Update all salary amounts with current salary structures\n' +
			'• Delete any existing salary slips for this period\n' +
			'• Recalculate all totals\n';

		if (status === 'Finalized') {
			confirmMessage += '• Reset payroll status from Finalized to Draft\n';
		}

		confirmMessage += '\nThis action cannot be undone.';

		const confirmRegenerate = window.confirm(confirmMessage);
		if (!confirmRegenerate) return;

		try {
			setRegenerating(payrollId);
			const response = await api.put(`/payroll/regenerate/${payrollId}`, {
				force: status === 'Finalized', // Send force flag for finalized payrolls
			});

			alert(response.data.message || 'Payroll sheet regenerated successfully');
			fetchPayrollSheets(); // Refresh the list
		} catch (error: any) {
			if (error.response?.data?.requiresForce) {
				const forceRegenerate = window.confirm(
					`${error.response.data.message}\n\nDo you want to force regenerate this finalized payroll?`
				);
				if (forceRegenerate) {
					try {
						const response = await api.put(`/payroll/regenerate/${payrollId}`, {
							force: true,
						});
						alert(
							response.data.message || 'Payroll sheet regenerated successfully'
						);
						fetchPayrollSheets();
					} catch (forceError: any) {
						console.error('Error force regenerating payroll:', forceError);
						alert(
							forceError.response?.data?.message ||
								'Failed to regenerate payroll sheet'
						);
					}
				}
			} else {
				console.error('Error regenerating payroll:', error);
				alert(
					error.response?.data?.message || 'Failed to regenerate payroll sheet'
				);
			}
		} finally {
			setRegenerating(null);
		}
	};

	const handleDeletePayroll = async (
		payrollId: string,
		title: string,
		status: string
	) => {
		let confirmMessage = `Are you sure you want to DELETE "${title}"?\n\n`;

		if (status === 'Finalized') {
			confirmMessage += '\n WARNING: This is a FINALIZED payroll sheet!\n';
		}

		const confirmDelete = window.confirm(confirmMessage);
		if (!confirmDelete) return;

		try {
			setDeleting(payrollId);
			const response = await api.delete(`/payroll/delete/${payrollId}`, {
				data: { force: status === 'Finalized' },
			});

			alert(response.data.message || 'Payroll sheet deleted successfully');
			fetchPayrollSheets(); // Refresh the list
		} catch (error: any) {
			if (error.response?.data?.requiresForce) {
				const forceDelete = window.confirm(
					`${error.response.data.message}\n\n⚠️ Do you want to FORCE DELETE this finalized payroll?\n\n🚨 THIS CANNOT BE UNDONE! 🚨`
				);
				if (forceDelete) {
					try {
						const response = await api.delete(`/payroll/delete/${payrollId}`, {
							data: { force: true },
						});
						alert(
							response.data.message || 'Payroll sheet deleted successfully'
						);
						fetchPayrollSheets();
					} catch (forceError: any) {
						console.error('Error force deleting payroll:', forceError);
						alert(
							forceError.response?.data?.message ||
								'Failed to delete payroll sheet'
						);
					}
				}
			} else {
				console.error('Error deleting payroll:', error);
				alert(
					error.response?.data?.message || 'Failed to delete payroll sheet'
				);
			}
		} finally {
			setDeleting(null);
		}
	};

	const handleViewDetails = (id: string) => {
		navigate(`/accounts/payroll/${id}`);
	};

	const onPayrollCreated = () => {
		setShowCreateModal(false);
		fetchPayrollSheets();
	};

	return (
		<div className='max-w-7xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<div className='flex items-center justify-between'>
					<div>
						<h1 className='text-3xl font-bold text-gray-900'>
							Payroll Management
						</h1>
						<p className='text-gray-600 mt-1'>
							Generate and manage monthly payroll sheets
						</p>
					</div>
					<button
						onClick={() => setShowCreateModal(true)}
						className='bg-gray-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors flex items-center gap-2'
					>
						<Plus className='w-5 h-5' />
						Generate Payroll
					</button>
				</div>
			</div>

			{/* Filters */}
			<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='flex items-center gap-4'>
					<label className='block text-sm font-medium text-gray-700'>
						Filter by Year:
					</label>
					<select
						value={selectedYear}
						onChange={(e) => setSelectedYear(parseInt(e.target.value))}
						className='px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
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
			</div>

			{/* Stats Cards */}
			<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-6'>
				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-blue-50 p-3 rounded-lg'>
							<FileText className='w-6 h-6 text-blue-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								{payrollSheets.length}
							</p>
							<p className='text-sm text-gray-500'>Total Payroll Sheets</p>
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-green-50 p-3 rounded-lg'>
							<Users className='w-6 h-6 text-green-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								{payrollSheets.reduce(
									(sum, sheet) => sum + sheet.totalEmployees,
									0
								)}
							</p>
							<p className='text-sm text-gray-500'>Total Employee Payments</p>
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center gap-4'>
						<div className='bg-purple-50 p-3 rounded-lg'>
							<DollarSign className='w-6 h-6 text-purple-600' />
						</div>
						<div>
							<p className='text-2xl font-bold text-gray-900'>
								₹
								{payrollSheets
									.reduce((sum, sheet) => sum + sheet.totalNetSalary, 0)
									.toLocaleString()}
							</p>
							<p className='text-sm text-gray-500'>Total Net Payout</p>
						</div>
					</div>
				</div>
			</div>

			{/* Payroll Sheets List */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h2 className='text-xl font-semibold text-gray-900'>
						Payroll Sheets - {selectedYear}
					</h2>
				</div>

				{loading ? (
					<div className='text-center py-12'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto'></div>
						<p className='text-gray-500 mt-4'>Loading payroll sheets...</p>
					</div>
				) : (
					<div className='overflow-x-auto'>
						<table className='w-full'>
							<thead className='bg-gray-50 border-b border-gray-200'>
								<tr>
									<th className='text-left py-4 px-6 font-semibold text-gray-900'>
										Title
									</th>
									<th className='text-center py-4 px-6 font-semibold text-gray-900'>
										Period
									</th>
									<th className='text-right py-4 px-6 font-semibold text-gray-900'>
										Employees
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
								{payrollSheets.map((sheet) => (
									<tr
										key={sheet.id}
										className='hover:bg-gray-50 transition-colors'
									>
										<td className='py-4 px-6'>
											<div>
												<p className='font-medium text-gray-900'>
													{sheet.title}
												</p>
												<p className='text-sm text-gray-500'>
													Generated on{' '}
													{new Date(sheet.generatedAt).toLocaleDateString()}
												</p>
											</div>
										</td>
										<td className='py-4 px-6 text-center'>
											<div className='flex items-center justify-center gap-2'>
												<Calendar className='w-4 h-4 text-gray-500' />
												<span className='font-medium'>
													{months[sheet.month - 1]} {sheet.year}
												</span>
											</div>
										</td>
										<td className='py-4 px-6 text-right font-medium'>
											{sheet.totalEmployees}
										</td>
										<td className='py-4 px-6 text-right font-medium'>
											₹{sheet.totalGrossSalary.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right font-bold text-green-600'>
											₹{sheet.totalNetSalary.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-center'>
											<span
												className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
													sheet.status === 'Finalized'
														? 'bg-green-100 text-green-800'
														: 'bg-yellow-100 text-yellow-800'
												}`}
											>
												{sheet.status === 'Finalized' && (
													<CheckCircle className='w-3 h-3 mr-1' />
												)}
												{sheet.status}
											</span>
										</td>
										<td className='py-4 px-6'>
											<div className='flex items-center justify-center gap-1'>
												<button
													onClick={() => handleViewDetails(sheet.id)}
													className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
													title='View Details'
												>
													<Eye className='w-4 h-4 text-gray-600' />
												</button>

												<button
													onClick={(e) => {
														e.stopPropagation();
														handleRegeneratePayroll(
															sheet.id,
															sheet.title,
															sheet.status
														);
													}}
													disabled={regenerating === sheet.id}
													className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
													title={`Regenerate Payroll${
														sheet.status === 'Finalized'
															? ' (Will reset to Draft)'
															: ''
													}`}
												>
													{regenerating === sheet.id ? (
														<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600'></div>
													) : (
														<RefreshCw className='w-4 h-4 text-orange-600' />
													)}
												</button>

												<button
													onClick={(e) => {
														e.stopPropagation();
														handleDeletePayroll(
															sheet.id,
															sheet.title,
															sheet.status
														);
													}}
													disabled={deleting === sheet.id}
													className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
													title={`Delete Payroll${
														sheet.status === 'Finalized'
															? ' (Finalized - Use with caution!)'
															: ''
													}`}
												>
													{deleting === sheet.id ? (
														<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-red-600'></div>
													) : (
														<Trash2
															className={`w-4 h-4 ${
																sheet.status === 'Finalized'
																	? 'text-red-700'
																	: 'text-red-600'
															}`}
														/>
													)}
												</button>

												<button
													onClick={() =>
														handleExportExcel(sheet.id, sheet.title)
													}
													className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
													title='Export to Excel'
												>
													<Download className='w-4 h-4 text-green-600' />
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				{!loading && payrollSheets.length === 0 && (
					<div className='text-center py-12'>
						<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
						<p className='text-gray-500'>
							No payroll sheets found for {selectedYear}
						</p>
						<p className='text-sm text-gray-400 mt-1'>
							Create your first payroll sheet to get started
						</p>
					</div>
				)}
			</div>

			{/* Create Payroll Modal */}
			{showCreateModal && (
				<CreatePayrollSheet
					onClose={() => setShowCreateModal(false)}
					onSuccess={onPayrollCreated}
				/>
			)}
		</div>
	);
};

export default PayrollManagement;
