// components/AccountsReimbursement.tsx
import { useState, useEffect } from 'react';
import {
	Receipt,
	CheckCircle,
	XCircle,
	Clock,
	DollarSign,
	Eye,
	Users,
	TrendingUp,
} from 'lucide-react';
import api from '../services/api';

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
	category: string;
	employee: {
		id: string;
		name: string;
		email: string;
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

const AccountsReimbursement = () => {
	const [activeTab, setActiveTab] = useState<'dashboard' | 'pending' | 'all'>(
		'dashboard'
	);
	const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
	const [loading, setLoading] = useState(false);
	const [actionLoading, setActionLoading] = useState<{
		[key: string]: boolean;
	}>({});
	const [filterStatus, setFilterStatus] = useState('ALL');
	const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(
		null
	);

	useEffect(() => {
		fetchDashboardStats();
		fetchReimbursements();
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

	const handleReview = async (
		id: string,
		status: 'APPROVED' | 'REJECTED',
		comments?: string,
		paymentMethod?: string
	) => {
		setActionLoading((prev) => ({ ...prev, [id]: true }));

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
		} finally {
			setActionLoading((prev) => ({ ...prev, [id]: false }));
		}
	};

	const handleBulkApprove = async () => {
		const pendingIds = reimbursements
			.filter((r) => r.status === 'PENDING')
			.map((r) => r.id);

		if (pendingIds.length === 0) {
			alert('No pending reimbursements to approve');
			return;
		}

		if (
			!window.confirm(
				`Approve all ${pendingIds.length} pending reimbursements?`
			)
		)
			return;

		try {
			await api.put('/reimbursements/bulk-review', {
				reimbursementIds: pendingIds,
				status: 'APPROVED',
				paymentMethod: 'PAYROLL',
			});

			fetchReimbursements();
			fetchDashboardStats();
		} catch (error: any) {
			alert(error.response?.data?.message || 'Bulk approval failed');
		}
	};

	const getStatusBadge = (status: string) => {
		const statusConfig = {
			PENDING: {
				icon: Clock,
				class: 'bg-yellow-100 text-yellow-800',
				label: 'Pending',
			},
			APPROVED: {
				icon: CheckCircle,
				class: 'bg-green-100 text-green-800',
				label: 'Approved',
			},
			REJECTED: {
				icon: XCircle,
				class: 'bg-red-100 text-red-800',
				label: 'Rejected',
			},
			PAID: {
				icon: DollarSign,
				class: 'bg-blue-100 text-blue-800',
				label: 'Paid',
			},
		};

		const config = statusConfig[status as keyof typeof statusConfig];
		const Icon = config?.icon || Clock;

		return (
			<span
				className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${config?.class}`}
			>
				<Icon className='w-3 h-3' />
				{config?.label || status}
			</span>
		);
	};

	const getPendingCount = () =>
		reimbursements.filter((r) => r.status === 'PENDING').length;

	const filteredReimbursements = reimbursements.filter(
		(r) => filterStatus === 'ALL' || r.status === filterStatus
	);

	// Dashboard Tab
	const Dashboard = () => (
		<div className='space-y-6'>
			{/* Stats Cards */}
			<div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
				<div className='bg-gradient-to-r from-yellow-50 to-yellow-100 p-6 rounded-2xl border border-yellow-200'>
					<div className='flex items-center gap-4'>
						<div className='bg-yellow-200 p-3 rounded-xl'>
							<Clock className='w-6 h-6 text-yellow-700' />
						</div>
						<div>
							<p className='text-2xl font-bold text-yellow-900'>
								{dashboardStats?.stats?.pending || 0}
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
								{dashboardStats?.stats?.approved || 0}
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
								{dashboardStats?.stats?.rejected || 0}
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
									dashboardStats?.stats?.totalApprovedAmount || 0
								).toLocaleString()}
							</p>
							<p className='text-sm text-blue-700'>Total Approved</p>
						</div>
					</div>
				</div>
			</div>

			{/* Quick Actions */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 p-6'>
				<h3 className='text-lg font-semibold text-gray-900 mb-4'>
					Quick Actions
				</h3>
				<div className='flex gap-4'>
					<button
						onClick={handleBulkApprove}
						className='flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors'
					>
						<CheckCircle className='w-4 h-4' />
						Bulk Approve Pending ({getPendingCount()})
					</button>
					<button
						onClick={() => setActiveTab('pending')}
						className='flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors'
					>
						<Eye className='w-4 h-4' />
						Review Pending
					</button>
				</div>
			</div>

			{/* Recent Activity */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='p-6 border-b border-gray-100'>
					<h3 className='text-lg font-semibold text-gray-900'>
						Recent Activity
					</h3>
				</div>
				<div className='p-6'>
					{dashboardStats?.recentReimbursements?.length === 0 ? (
						<p className='text-center text-gray-500'>No recent activity</p>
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
												{reimbursement.category}
											</p>
											<p className='text-sm text-gray-500'>
												{reimbursement.description}
											</p>
											<p className='text-xs text-gray-400'>
												by {reimbursement.employee.name}
											</p>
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

	// Reimbursement List Component
	const ReimbursementList = ({ showActions = false }) => {
		const displayReimbursements = showActions
			? reimbursements.filter((r) => r.status === 'PENDING')
			: filteredReimbursements;

		return (
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100'>
				<div className='p-6 border-b border-gray-100'>
					<div className='flex justify-between items-center'>
						<div>
							<h3 className='text-lg font-semibold text-gray-900'>
								{showActions ? 'Pending Approvals' : 'All Reimbursements'}
							</h3>
							<p className='text-sm text-gray-500'>
								{displayReimbursements.length} records
							</p>
						</div>

						{!showActions && (
							<select
								value={filterStatus}
								onChange={(e) => setFilterStatus(e.target.value)}
								className='px-3 py-2 border border-gray-200 rounded-lg text-sm'
							>
								<option value='ALL'>All Status</option>
								<option value='PENDING'>Pending</option>
								<option value='APPROVED'>Approved</option>
								<option value='REJECTED'>Rejected</option>
								<option value='PAID'>Paid</option>
							</select>
						)}
					</div>
				</div>

				{loading ? (
					<div className='text-center py-12'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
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
								<div className='flex items-start justify-between'>
									<div className='flex gap-4 flex-1'>
										<div className='bg-gray-100 p-3 rounded-xl shrink-0'>
											<Receipt className='w-6 h-6 text-gray-600' />
										</div>
										<div className='flex-1 min-w-0'>
											<div className='flex items-center gap-3 mb-2'>
												<h4 className='font-semibold text-gray-900'>
													{reimbursement.category}
												</h4>
												{getStatusBadge(reimbursement.status)}
											</div>
											<p className='text-gray-600 mb-3'>
												{reimbursement.description}
											</p>
											<div className='flex items-center gap-4 text-sm text-gray-500 mb-2'>
												<span className='flex items-center gap-1'>
													<Users className='w-3 h-3' />
													{reimbursement.employee.name}
												</span>
												<span>
													Submitted:{' '}
													{new Date(
														reimbursement.submittedAt
													).toLocaleDateString()}
												</span>
												<span className='font-semibold text-green-600'>
													₹{reimbursement.amount.toLocaleString()}
												</span>
											</div>
											{reimbursement.reviewComments && (
												<div className='mt-2 p-2 bg-gray-50 rounded text-sm text-gray-700'>
													<strong>Review:</strong>{' '}
													{reimbursement.reviewComments}
												</div>
											)}
										</div>
									</div>

									<div className='flex items-center gap-3 shrink-0'>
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

										{showActions && reimbursement.status === 'PENDING' && (
											<div className='flex gap-2'>
												<button
													onClick={() =>
														handleReview(
															reimbursement.id,
															'APPROVED',
															undefined,
															'PAYROLL'
														)
													}
													disabled={actionLoading[reimbursement.id]}
													className='px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors disabled:opacity-50'
												>
													{actionLoading[reimbursement.id]
														? 'Processing...'
														: 'Approve'}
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
													disabled={actionLoading[reimbursement.id]}
													className='px-3 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 transition-colors disabled:opacity-50'
												>
													{actionLoading[reimbursement.id]
														? 'Processing...'
														: 'Reject'}
												</button>
											</div>
										)}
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
					Reimbursement Management
				</h1>
				<p className='text-gray-600 mt-1'>
					Manage and approve employee reimbursement requests
				</p>
			</div>

			{/* Tab Navigation */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='border-b border-gray-100'>
					<div className='flex px-6'>
						{[
							{ key: 'dashboard', label: 'Dashboard', icon: TrendingUp },
							{
								key: 'pending',
								label: `Pending (${getPendingCount()})`,
								icon: Clock,
							},
							{ key: 'all', label: 'All Requests', icon: Receipt },
						].map((tab) => {
							const Icon = tab.icon;
							return (
								<button
									key={tab.key}
									onClick={() => setActiveTab(tab.key as any)}
									className={`flex items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
										activeTab === tab.key
											? 'border-blue-600 text-blue-600'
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
			{activeTab === 'dashboard' && <Dashboard />}
			{activeTab === 'pending' && <ReimbursementList showActions={true} />}
			{activeTab === 'all' && <ReimbursementList />}
		</div>
	);
};

export default AccountsReimbursement;
