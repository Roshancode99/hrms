import { useState, useEffect } from 'react';
import { X, Receipt, Download, Mail, CheckCircle } from 'lucide-react';
import api from '../services/api';

interface PayrollSheet {
	id: string;
	title: string;
	month: number;
	year: number;
	payrollEntries: Array<{
		id: string;
		employeeName: string;
		employeeEmail: string;
		employee: {
			id: string;
			name: string;
			email: string;
		};
	}>;
}

interface SalarySlip {
	id: string;
	slipNumber: string;
	employeeId: string;
	employee: {
		name: string;
		email: string;
	};
	slipData: any;
	pdfPath?: string;
	emailSent: boolean;
	generatedAt: string;
}

interface SalarySlipGeneratorProps {
	payrollSheet: PayrollSheet;
	onClose: () => void;
}

const SalarySlipGenerator = ({
	payrollSheet,
	onClose,
}: SalarySlipGeneratorProps) => {
	const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
	const [generating, setGenerating] = useState(false);
	const [salarySlips, setSalarySlips] = useState<SalarySlip[]>([]);
	const [loading, setLoading] = useState(false);
	const [downloading, setDownloading] = useState<string | null>(null);
	const [sendingEmail, setSendingEmail] = useState<string | null>(null);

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
		fetchExistingSalarySlips();
	}, []);

	const fetchExistingSalarySlips = async () => {
		try {
			setLoading(true);
			console.log(
				'🔍 Fetching salary slips for:',
				payrollSheet.month,
				payrollSheet.year
			);

			const response = await api.get('/payroll/salary-slips', {
				params: {
					month: payrollSheet.month,
					year: payrollSheet.year,
				},
			});

			console.log('🔍 API response:', response.data);

			// SAFETY CHECK: Ensure response.data is an array
			if (Array.isArray(response.data)) {
				setSalarySlips(response.data);
			} else {
				console.error(
					'❌ API returned non-array data:',
					typeof response.data,
					response.data
				);
				setSalarySlips([]);
			}
		} catch (error) {
			console.error('❌ Error fetching salary slips:', error);
			setSalarySlips([]);
		} finally {
			setLoading(false);
		}
	};

	const handleGenerateSlips = async () => {
		if (selectedEmployees.length === 0) {
			alert('Please select at least one employee');
			return;
		}

		try {
			setGenerating(true);
			const response = await api.post('/payroll/salary-slips', {
				payrollSheetId: payrollSheet.id,
				employeeIds: selectedEmployees,
			});

			alert(`Successfully generated ${response.data.count} salary slips`);
			setSelectedEmployees([]);
			fetchExistingSalarySlips();
		} catch (error: any) {
			console.error('Error generating salary slips:', error);
			alert(error.response?.data?.message || 'Failed to generate salary slips');
		} finally {
			setGenerating(false);
		}
	};

	const handleDownloadPDF = async (slipId: string, slipNumber: string) => {
		try {
			setDownloading(slipId);
			const response = await api.get(`/payroll/salary-slip-pdf/${slipId}`, {
				responseType: 'blob',
			});

			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement('a');
			link.href = url;
			link.setAttribute('download', `salary-slip-${slipNumber}.pdf`);
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error downloading salary slip:', error);
			alert('Failed to download salary slip');
		} finally {
			setDownloading(null);
		}
	};

	const handleSendEmail = async (slipId: string) => {
		try {
			setSendingEmail(slipId);
			await api.post(`/payroll/email-salary-slip/${slipId}`);
			alert('Salary slip sent via email successfully');
			fetchExistingSalarySlips(); // Refresh to update email status
		} catch (error) {
			console.error('Error sending email:', error);
			alert('Failed to send salary slip via email');
		} finally {
			setSendingEmail(null);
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
		setSelectedEmployees(
			payrollSheet.payrollEntries.map((entry) => entry.employee.id)
		);
	};

	const clearSelection = () => {
		setSelectedEmployees([]);
	};

	// SAFETY CHECK: Add error handling for hasExistingSlip
	const hasExistingSlip = (employeeId: string) => {
		if (!Array.isArray(salarySlips)) {
			console.error(
				'❌ salarySlips is not an array:',
				typeof salarySlips,
				salarySlips
			);
			return false;
		}
		return salarySlips.some((slip) => slip.employeeId === employeeId);
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-100'>
					<div className='flex items-center gap-3'>
						<div className='bg-gray-100 p-2 rounded-lg'>
							<Receipt className='w-6 h-6 text-gray-700' />
						</div>
						<div>
							<h2 className='text-xl font-semibold text-gray-900'>
								Salary Slip Generator
							</h2>
							<p className='text-sm text-gray-500'>
								Generate salary slips for {months[payrollSheet.month - 1]}{' '}
								{payrollSheet.year}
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

				<div className='p-6'>
					{/* Generation Section */}
					<div className='mb-8'>
						<div className='flex items-center justify-between mb-4'>
							<h3 className='text-lg font-semibold text-gray-900'>
								Generate New Salary Slips ({selectedEmployees.length} selected)
							</h3>
							<div className='flex gap-2'>
								<button
									onClick={selectAllEmployees}
									className='px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Select All
								</button>
								<button
									onClick={clearSelection}
									className='px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors'
								>
									Clear
								</button>
								<button
									onClick={handleGenerateSlips}
									disabled={generating || selectedEmployees.length === 0}
									className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2'
								>
									{generating ? (
										<>
											<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
											Generating...
										</>
									) : (
										<>
											<Receipt className='w-4 h-4' />
											Generate Slips
										</>
									)}
								</button>
							</div>
						</div>

						{/* Employee Selection Grid */}
						<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-xl p-4'>
							{payrollSheet.payrollEntries.map((entry) => {
								const hasSlip = hasExistingSlip(entry.employee.id);
								return (
									<label
										key={entry.employee.id}
										className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
											hasSlip
												? 'border-green-200 bg-green-50'
												: 'border-gray-100 hover:bg-gray-50'
										}`}
									>
										<input
											type='checkbox'
											checked={selectedEmployees.includes(entry.employee.id)}
											onChange={() =>
												toggleEmployeeSelection(entry.employee.id)
											}
											className='rounded border-gray-300 text-blue-600 focus:ring-blue-500'
											disabled={hasSlip}
										/>
										<div className='flex-1'>
											<div className='flex items-center gap-2'>
												<p className='text-sm font-medium text-gray-900'>
													{entry.employeeName}
												</p>
												{hasSlip && (
													<CheckCircle className='w-4 h-4 text-green-600' />
												)}
											</div>
											<p className='text-xs text-gray-500'>
												{entry.employeeEmail}
											</p>
											{hasSlip && (
												<p className='text-xs text-green-600 mt-1'>
													Slip already generated
												</p>
											)}
										</div>
									</label>
								);
							})}
						</div>
					</div>

					{/* Existing Salary Slips */}
					<div>
						<h3 className='text-lg font-semibold text-gray-900 mb-4'>
							Generated Salary Slips (
							{Array.isArray(salarySlips) ? salarySlips.length : 0})
						</h3>

						{loading ? (
							<div className='text-center py-8'>
								<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto'></div>
								<p className='text-gray-500 mt-2'>Loading salary slips...</p>
							</div>
						) : !Array.isArray(salarySlips) || salarySlips.length === 0 ? (
							<div className='text-center py-8 bg-gray-50 rounded-xl'>
								<Receipt className='w-12 h-12 text-gray-400 mx-auto mb-4' />
								<p className='text-gray-500'>No salary slips generated yet</p>
								<p className='text-sm text-gray-400 mt-1'>
									Select employees above to generate salary slips
								</p>
							</div>
						) : (
							<div className='bg-white border border-gray-200 rounded-xl overflow-hidden'>
								<table className='w-full'>
									<thead className='bg-gray-50'>
										<tr>
											<th className='text-left py-3 px-4 font-semibold text-gray-900'>
												Slip Number
											</th>
											<th className='text-left py-3 px-4 font-semibold text-gray-900'>
												Employee
											</th>
											<th className='text-center py-3 px-4 font-semibold text-gray-900'>
												Generated
											</th>
											<th className='text-center py-3 px-4 font-semibold text-gray-900'>
												Email Status
											</th>
											<th className='text-center py-3 px-4 font-semibold text-gray-900'>
												Actions
											</th>
										</tr>
									</thead>
									<tbody className='divide-y divide-gray-100'>
										{salarySlips.map((slip) => (
											<tr
												key={slip.id}
												className='hover:bg-gray-50'
											>
												<td className='py-3 px-4'>
													<p className='font-mono text-sm text-gray-900'>
														{slip.slipNumber}
													</p>
												</td>
												<td className='py-3 px-4'>
													<div>
														<p className='font-medium text-gray-900'>
															{slip.employee.name}
														</p>
														<p className='text-sm text-gray-500'>
															{slip.employee.email}
														</p>
													</div>
												</td>
												<td className='py-3 px-4 text-center'>
													<p className='text-sm text-gray-600'>
														{new Date(slip.generatedAt).toLocaleDateString()}
													</p>
												</td>
												<td className='py-3 px-4 text-center'>
													<span
														className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
															slip.emailSent
																? 'bg-green-100 text-green-800'
																: 'bg-gray-100 text-gray-800'
														}`}
													>
														{slip.emailSent ? 'Sent' : 'Not Sent'}
													</span>
												</td>
												<td className='py-3 px-4'>
													<div className='flex items-center justify-center gap-2'>
														<button
															onClick={() =>
																handleDownloadPDF(slip.id, slip.slipNumber)
															}
															disabled={downloading === slip.id}
															className='p-1 hover:bg-gray-100 rounded transition-colors disabled:opacity-50'
															title='Download PDF'
														>
															{downloading === slip.id ? (
																<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600'></div>
															) : (
																<Download className='w-4 h-4 text-gray-600' />
															)}
														</button>
														<button
															onClick={() => handleSendEmail(slip.id)}
															disabled={sendingEmail === slip.id}
															className='p-1 hover:bg-gray-100 rounded transition-colors disabled:opacity-50'
															title='Send Email'
														>
															{sendingEmail === slip.id ? (
																<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600'></div>
															) : (
																<Mail className='w-4 h-4 text-blue-600' />
															)}
														</button>
													</div>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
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

export default SalarySlipGenerator;
