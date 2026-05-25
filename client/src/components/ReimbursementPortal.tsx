// components/ReimbursementPortal.tsx
import { useState, useEffect } from 'react';
import {
	Receipt,
	Plus,
	Eye,
	CheckCircle,
	XCircle,
	Clock,
	DollarSign,
	FileText,
} from 'lucide-react';
import api from '../services/api';

interface ReimbursementCategory {
	id: string;
	name: string;
	description?: string;
	maxAmount?: number;
	requiresReceipt: boolean;
}

interface Reimbursement {
	id: string;
	description: string;
	amount: number;
	status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
	receiptUrl?: string;
	claimDate: string;
	submittedAt: string;
	reviewComments?: string;
	paymentMethod?: 'PAYROLL' | 'DIRECT';
	category: ReimbursementCategory;
	employee?: {
		id: string;
		name: string;
		email: string;
	};
	reviewer?: {
		id: string;
		name: string;
	};
}

interface DashboardStats {
	stats: {
		pending: number;
		approved: number;
		rejected: number;
		totalApprovedAmount: number;
	};
	recentReimbursements: Reimbursement[];
}

const ReimbursementPortal = () => {
	const [activeTab, setActiveTab] = useState<
		'dashboard' | 'submit' | 'history' | 'pending'
	>('dashboard');
	const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
	const [categories, setCategories] = useState<ReimbursementCategory[]>([]);
	const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(
		null
	);
	const [loading, setLoading] = useState(false);
	const [userRole, setUserRole] = useState<string>('Employee');

	// Form state
	const [formData, setFormData] = useState({
		categoryId: '',
		amount: '',
		description: '',
		receipt: null as File | null,
	});
	const [submitting, setSubmitting] = useState(false);
	const [message, setMessage] = useState('');

	useEffect(() => {
		// Get user role from localStorage
		const userData = localStorage.getItem('userData');
		if (userData) {
			const user = JSON.parse(userData);
			setUserRole(user.role || 'Employee');
		}

		fetchDashboardStats();
		fetchReimbursements();
		fetchCategories();
	}, []);

	const fetchDashboardStats = async () => {
		try {
			const response = await api.get('/reimbursements/dashboard');
			setDashboardStats(response.data);
		} catch (error) {
			console.error('Error fetching dashboard stats:', error);
		}
	};

	const fetchReimbursements = async () => {
		setLoading(true);
		try {
			const response = await api.get('/reimbursements');
			setReimbursements(response.data.reimbursements || []);
		} catch (error) {
			console.error('Error fetching reimbursements:', error);
		} finally {
			setLoading(false);
		}
	};

	const fetchCategories = async () => {
		try {
			const response = await api.get('/reimbursements/categories');
			setCategories(response.data);
		} catch (error) {
			console.error('Error fetching categories:', error);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!formData.categoryId || !formData.amount || !formData.description) {
			setMessage('Please fill in all required fields');
			return;
		}

		setSubmitting(true);
		setMessage('');

		const submitData = new FormData();
		submitData.append('categoryId', formData.categoryId);
		submitData.append('amount', formData.amount);
		submitData.append('description', formData.description);
		if (formData.receipt) {
			submitData.append('receipt', formData.receipt);
		}

		try {
			const response = await api.post('/reimbursements', submitData, {
				headers: {
					'Content-Type': 'multipart/form-data',
				},
			});
      console.log('Reimbursement submitted:', response.data);
			setMessage('Reimbursement submitted successfully!');
			setFormData({
				categoryId: '',
				amount: '',
				description: '',
				receipt: null,
			});

			// Refresh data
			fetchReimbursements();
			fetchDashboardStats();

			// Switch to history tab after 1.5 seconds
			setTimeout(() => {
				setActiveTab('history');
			}, 1500);
		} catch (error: any) {
			setMessage(
				error.response?.data?.message || 'Failed to submit reimbursement'
			);
		} finally {
			setSubmitting(false);
		}
	};

	const handleReview = async (
		id: string,
		status: 'APPROVED' | 'REJECTED',
		comments?: string,
		paymentMethod?: string
	) => {
		try {
			await api.put(`/reimbursements/${id}/review`, {
				status,
				comments,
				paymentMethod:
					status === 'APPROVED' ? paymentMethod || 'PAYROLL' : undefined,
			});

			fetchReimbursements();
			fetchDashboardStats();
		} catch (error: any) {
			alert(error.response?.data?.message || 'Failed to update reimbursement');
		}
	};

	const getStatusBadge = (status: string) => {
		const statusConfig = {
			PENDING: {
				icon: Clock,
				class: 'bg-yellow-100 text-yellow-800 border-yellow-200',
				label: 'Pending',
			},
			APPROVED: {
				icon: CheckCircle,
				class: 'bg-green-100 text-green-800 border-green-200',
				label: 'Approved',
			},
			REJECTED: {
				icon: XCircle,
				class: 'bg-red-100 text-red-800 border-red-200',
				label: 'Rejected',
			},
			PAID: {
				icon: DollarSign,
				class: 'bg-blue-100 text-blue-800 border-blue-200',
				label: 'Paid',
			},
		};

		const config = statusConfig[status as keyof typeof statusConfig];
		const Icon = config?.icon || Clock;

		return (
			<span
				className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${
					config?.class || statusConfig.PENDING.class
				}`}
			>
				<Icon className='w-3 h-3' />
				{config?.label || status}
			</span>
		);
	};

	const getPendingCount = () => {
		return reimbursements.filter((r) => r.status === 'PENDING').length;
	};

	// Dashboard Tab
	const DashboardTab = () => (
		<div className='space-y-6'>
			{/* Stats Grid */}
			<div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
				<div className='bg-gradient-to-r from-yellow-50 to-yellow-100 p-6 rounded-2xl border border-yellow-200'>
					<div className='flex items-center gap-4'>
						<div className='bg-yellow-200 p-3 rounded-xl'>
							<Clock className='w-6 h-6 text-yellow-700' />
						</div>
						<div>
							<p className='text-2xl font-bold text-yellow-900'>
								{dashboardStats?.stats.pending || 0}
							</p>
							<p className='text-sm text-yellow-700'>Pending</p>
						</div>
					</div>
				</div>

				<div className='bg-gradient-to-r from-green-50 to-green-100 p-6 rounded-2xl border border-green-200'>
					<div className='flex items-center gap-4'>
						<div className='bg-green-200 p-3 rounded-xl'>
							<CheckCircle className='w-6 h-6 text-green-700' />
						</div>
						<div>
							<p className='text-2xl font-bold text-green-900'>
								{dashboardStats?.stats.approved || 0}
							</p>
							<p className='text-sm text-green-700'>Approved</p>
						</div>
					</div>
				</div>

				<div className='bg-gradient-to-r from-red-50 to-red-100 p-6 rounded-2xl border border-red-200'>
					<div className='flex items-center gap-4'>
						<div className='bg-red-200 p-3 rounded-xl'>
							<XCircle className='w-6 h-6 text-red-700' />
						</div>
						<div>
							<p className='text-2xl font-bold text-red-900'>
								{dashboardStats?.stats.rejected || 0}
							</p>
							<p className='text-sm text-red-700'>Rejected</p>
						</div>
					</div>
				</div>

				<div className='bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-2xl border border-blue-200'>
					<div className='flex items-center gap-4'>
						<div className='bg-blue-200 p-3 rounded-xl'>
							<DollarSign className='w-6 h-6 text-blue-700' />
						</div>
						<div>
							<p className='text-2xl font-bold text-blue-900'>
								₹
								{(
									dashboardStats?.stats.totalApprovedAmount || 0
								).toLocaleString()}
							</p>
							<p className='text-sm text-blue-700'>Total Approved</p>
						</div>
					</div>
				</div>
			</div>

			{/* Recent Reimbursements */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h3 className='text-lg font-semibold text-gray-900'>
						Recent Reimbursements
					</h3>
				</div>
				<div className='p-6'>
					{dashboardStats?.recentReimbursements?.length === 0 ? (
						<p className='text-center text-gray-500'>
							No recent reimbursements found.
						</p>
					) : (
						<div className='space-y-4'>
							{dashboardStats?.recentReimbursements?.map((reimbursement) => (
								<div
									key={reimbursement.id}
									className='flex items-center justify-between p-4 border border-gray-100 rounded-xl'
								>
									<div className='flex items-center gap-4'>
										<div className='bg-gray-100 p-2 rounded-lg'>
											<Receipt className='w-5 h-5 text-gray-600' />
										</div>
										<div>
											<p className='font-medium text-gray-900'>
												{reimbursement.category.name}
											</p>
											<p className='text-sm text-gray-500'>
												{reimbursement.description}
											</p>
											{userRole === 'Admin' && reimbursement.employee && (
												<p className='text-xs text-gray-400'>
													by {reimbursement.employee.name}
												</p>
											)}
										</div>
									</div>
									<div className='flex items-center gap-4'>
										<div className='text-right'>
											<p className='font-semibold text-gray-900'>
												₹{reimbursement.amount.toLocaleString()}
											</p>
											<p className='text-xs text-gray-500'>
												{new Date(
													reimbursement.submittedAt
												).toLocaleDateString()}
											</p>
										</div>
										{getStatusBadge(reimbursement.status)}
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);

	// Submit Form Tab
	const SubmitTab = () => (
		<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
			<div className='p-6 border-b border-gray-100'>
				<h3 className='text-lg font-semibold text-gray-900'>
					Submit Reimbursement Request
				</h3>
				<p className='text-sm text-gray-500 mt-1'>
					Fill in the details below to submit your claim
				</p>
			</div>
			<div className='p-6'>
				<form
					onSubmit={handleSubmit}
					className='space-y-6'
				>
					<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Category *
							</label>
							<select
								value={formData.categoryId}
								onChange={(e) =>
									setFormData({ ...formData, categoryId: e.target.value })
								}
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
								required
							>
								<option value=''>Select Category</option>
								{categories.map((cat) => (
									<option
										key={cat.id}
										value={cat.id}
									>
										{cat.name}{' '}
										{cat.maxAmount &&
											`(Max: ₹${cat.maxAmount.toLocaleString()})`}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Amount (₹) *
							</label>
							<input
								type='number'
								value={formData.amount}
								onChange={(e) =>
									setFormData({ ...formData, amount: e.target.value })
								}
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
								step='0.01'
								min='0.01'
								required
							/>
						</div>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Description *
						</label>
						<textarea
							value={formData.description}
							onChange={(e) =>
								setFormData({ ...formData, description: e.target.value })
							}
							className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
							rows={4}
							required
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Receipt/Invoice
						</label>
						<input
							type='file'
							onChange={(e) =>
								setFormData({
									...formData,
									receipt: e.target.files?.[0] || null,
								})
							}
							className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900'
							accept='.pdf,.jpg,.jpeg,.png'
						/>
						<p className='text-xs text-gray-500 mt-1'>
							Accepted formats: PDF, JPG, PNG (Max 5MB)
						</p>
					</div>

					<div className='flex justify-end gap-4'>
						<button
							type='button'
							onClick={() =>
								setFormData({
									categoryId: '',
									amount: '',
									description: '',
									receipt: null,
								})
							}
							className='px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors'
						>
							Clear
						</button>
						<button
							type='submit'
							disabled={submitting}
							className='px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 flex items-center gap-2'
						>
							{submitting ? (
								<>
									<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
									Submitting...
								</>
							) : (
								<>
									<Plus className='w-4 h-4' />
									Submit Request
								</>
							)}
						</button>
					</div>

					{message && (
						<div
							className={`p-4 rounded-xl ${
								message.includes('success')
									? 'bg-green-50 text-green-800 border border-green-200'
									: 'bg-red-50 text-red-800 border border-red-200'
							}`}
						>
							{message}
						</div>
					)}
				</form>
			</div>
		</div>
	);

	// History/List Tab
	const HistoryTab = ({
		showActions = false,
		title = 'Reimbursement History',
	}) => {
		const displayReimbursements = showActions
			? reimbursements.filter((r) => r.status === 'PENDING')
			: reimbursements;

		return (
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h3 className='text-lg font-semibold text-gray-900'>{title}</h3>
					<p className='text-sm text-gray-500 mt-1'>
						{displayReimbursements.length} records found
					</p>
				</div>

				{loading ? (
					<div className='text-center py-12'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto'></div>
						<p className='text-gray-500 mt-4'>Loading...</p>
					</div>
				) : displayReimbursements.length === 0 ? (
					<div className='text-center py-12'>
						<Receipt className='w-12 h-12 text-gray-400 mx-auto mb-4' />
						<p className='text-gray-500'>No reimbursements found</p>
					</div>
				) : (
					<div className='divide-y divide-gray-100'>
						{displayReimbursements.map((reimbursement) => (
							<div
								key={reimbursement.id}
								className='p-6 hover:bg-gray-50 transition-colors'
							>
								<div className='flex items-center justify-between'>
									<div className='flex items-center gap-4'>
										<div className='bg-gray-100 p-3 rounded-xl'>
											<Receipt className='w-6 h-6 text-gray-600' />
										</div>
										<div>
											<h4 className='font-medium text-gray-900'>
												{reimbursement.category.name}
											</h4>
											<p className='text-sm text-gray-600 mt-1'>
												{reimbursement.description}
											</p>
											<div className='flex items-center gap-4 mt-2 text-xs text-gray-500'>
												<span>
													Submitted:{' '}
													{new Date(
														reimbursement.submittedAt
													).toLocaleDateString()}
												</span>
												{userRole === 'Admin' && reimbursement.employee && (
													<span>by {reimbursement.employee.name}</span>
												)}
											</div>
											{reimbursement.reviewComments && (
												<p className='text-xs text-gray-600 mt-1 bg-gray-50 p-2 rounded'>
													<strong>Review:</strong>{' '}
													{reimbursement.reviewComments}
												</p>
											)}
										</div>
									</div>

									<div className='flex items-center gap-4'>
										<div className='text-right'>
											<p className='font-bold text-lg text-gray-900'>
												₹{reimbursement.amount.toLocaleString()}
											</p>
											{reimbursement.paymentMethod && (
												<p className='text-xs text-gray-500'>
													{reimbursement.paymentMethod}
												</p>
											)}
										</div>
										{getStatusBadge(reimbursement.status)}

										<div className='flex items-center gap-2'>
											{reimbursement.receiptUrl && (
												<a
													href={reimbursement.receiptUrl}
													target='_blank'
													rel='noopener noreferrer'
													className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
													title='View Receipt'
												>
													<Eye className='w-4 h-4 text-gray-600' />
												</a>
											)}

											{showActions &&
												userRole === 'Admin' &&
												reimbursement.status === 'PENDING' && (
													<>
														<button
															onClick={() =>
																handleReview(
																	reimbursement.id,
																	'APPROVED',
																	undefined,
																	'PAYROLL'
																)
															}
															className='px-3 py-1 bg-green-100 text-green-800 rounded-lg text-xs font-medium hover:bg-green-200 transition-colors'
														>
															Approve
														</button>
														<button
															onClick={() => {
																const comment = prompt(
																	'Reason for rejection (optional):'
																);
																if (comment !== null) {
																	handleReview(
																		reimbursement.id,
																		'REJECTED',
																		comment
																	);
																}
															}}
															className='px-3 py-1 bg-red-100 text-red-800 rounded-lg text-xs font-medium hover:bg-red-200 transition-colors'
														>
															Reject
														</button>
													</>
												)}
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		);
	};

	return (
		<div className='max-w-7xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<h1 className='text-3xl font-bold text-gray-900'>
					Reimbursement Portal
				</h1>
				<p className='text-gray-600 mt-1'>
					Submit and track your expense reimbursements
				</p>
			</div>

			{/* Tab Navigation */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='border-b border-gray-100'>
					<div className='flex space-x-8 px-6'>
						{[
							{ key: 'dashboard', label: 'Dashboard', icon: DollarSign },
							{ key: 'submit', label: 'Submit Request', icon: Plus },
							{ key: 'history', label: 'My Requests', icon: FileText },
							...(userRole === 'Admin'
								? [
										{
											key: 'pending',
											label: `Pending (${getPendingCount()})`,
											icon: Clock,
										},
								  ]
								: []),
						].map((tab) => {
							const Icon = tab.icon;
							return (
								<button
									key={tab.key}
									onClick={() => setActiveTab(tab.key as any)}
									className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
										activeTab === tab.key
											? 'border-gray-900 text-gray-900'
											: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
									}`}
								>
									<Icon className='w-4 h-4' />
									{tab.label}
								</button>
							);
						})}
					</div>
				</div>
			</div>

			{/* Tab Content */}
			<div>
				{activeTab === 'dashboard' && <DashboardTab />}
				{activeTab === 'submit' && <SubmitTab />}
				{activeTab === 'history' && <HistoryTab />}
				{activeTab === 'pending' && userRole === 'Admin' && (
					<HistoryTab
						showActions={true}
						title='Pending Approvals'
					/>
				)}
			</div>
		</div>
	);
};

export default ReimbursementPortal;
