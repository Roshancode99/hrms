import React, { useState, useEffect, useCallback } from 'react';
import {
	Search,
	ArrowUpDown,
	Eye,
	Calendar,
	DollarSign,
	User,
} from 'lucide-react';
import api from '../services/api';
import type { Transaction, SortBy, SortOrder } from '../types/ledger';

interface TransactionHistoryProps {
	year: number;
	month?: number | null;
	employeeId?: string;
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({
	year,
	month,
	employeeId,
}) => {
	const [transactions, setTransactions] = useState<Transaction[]>([]);
	const [loading, setLoading] = useState<boolean>(false);
	const [searchTerm, setSearchTerm] = useState<string>('');
	const [typeFilter, setTypeFilter] = useState<string>('');
	const [statusFilter, setStatusFilter] = useState<string>('');
	const [sortBy, setSortBy] = useState<SortBy>('date');
	const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
	const [page, setPage] = useState<number>(1);
	const [hasMore, setHasMore] = useState<boolean>(true);

	const fetchTransactions = useCallback(
		async (reset: boolean = false): Promise<void> => {
			try {
				setLoading(true);
				const params: Record<string, string | number> = {
					year,
					page: reset ? 1 : page,
					limit: 50,
				};

				if (month) params.month = month;
				if (employeeId) params.employeeId = employeeId;
				if (typeFilter) params.type = typeFilter;

				const response = await api.get<{
					transactions: Transaction[];
					hasMore: boolean;
				}>('/ledger/transactions', { params });

				if (reset) {
					setTransactions(response.data.transactions);
					setPage(1);
				} else {
					setTransactions((prev) => [...prev, ...response.data.transactions]);
				}

				setHasMore(response.data.hasMore);
				if (!reset) setPage((prev) => prev + 1);
			} catch (error) {
				console.error('Error fetching transactions:', error);
			} finally {
				setLoading(false);
			}
		},
		[year, month, employeeId, typeFilter, page]
	);

	useEffect(() => {
		fetchTransactions(true);
	}, [year, month, employeeId, typeFilter, sortBy, sortOrder]);

	const getTypeColor = (type: string): string => {
		switch (type) {
			case 'payroll':
				return 'bg-blue-100 text-blue-800';
			case 'reimbursement':
				return 'bg-green-100 text-green-800';
			case 'expense':
				return 'bg-yellow-100 text-yellow-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	const getStatusColor = (status: string): string => {
		switch (status.toLowerCase()) {
			case 'paid':
				return 'bg-green-100 text-green-800';
			case 'pending':
				return 'bg-yellow-100 text-yellow-800';
			case 'approved':
				return 'bg-blue-100 text-blue-800';
			case 'rejected':
				return 'bg-red-100 text-red-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	const formatCurrency = (amount: number): string => {
		return `₹${amount.toLocaleString()}`;
	};

	const filteredTransactions = transactions
		.filter(
			(transaction) =>
				transaction.employeeName
					.toLowerCase()
					.includes(searchTerm.toLowerCase()) ||
				transaction.description
					.toLowerCase()
					.includes(searchTerm.toLowerCase()) ||
				transaction.category.toLowerCase().includes(searchTerm.toLowerCase())
		)
		.filter(
			(transaction) =>
				!statusFilter ||
				transaction.status.toLowerCase() === statusFilter.toLowerCase()
		)
		.sort((a, b) => {
			let compareValue = 0;

			switch (sortBy) {
				case 'date':
					compareValue =
						new Date(a.date).getTime() - new Date(b.date).getTime();
					break;
				case 'amount':
					compareValue = a.amount - b.amount;
					break;
				case 'employee':
					compareValue = a.employeeName.localeCompare(b.employeeName);
					break;
			}

			return sortOrder === 'desc' ? -compareValue : compareValue;
		});

	const totalAmount = filteredTransactions.reduce(
		(sum, t) => sum + t.amount,
		0
	);

	return (
		<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
			<div className='p-6 border-b border-gray-100'>
				<div className='flex items-center justify-between mb-6'>
					<h3 className='text-xl font-semibold text-gray-900'>
						Transaction History
					</h3>
					<div className='flex items-center gap-4'>
						<div className='text-sm text-gray-500'>
							Total:{' '}
							<span className='font-bold text-gray-900'>
								{formatCurrency(totalAmount)}
							</span>
						</div>
						<div className='text-sm text-gray-500'>
							Count:{' '}
							<span className='font-bold text-gray-900'>
								{filteredTransactions.length}
							</span>
						</div>
					</div>
				</div>

				{/* Filters */}
				<div className='flex items-center gap-4 flex-wrap'>
					<div className='relative flex-1 min-w-[200px]'>
						<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
						<input
							type='text'
							placeholder='Search transactions...'
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className='w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
						/>
					</div>

					<select
						value={typeFilter}
						onChange={(e) => setTypeFilter(e.target.value)}
						className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
					>
						<option value=''>All Types</option>
						<option value='payroll'>Payroll</option>
						<option value='reimbursement'>Reimbursement</option>
						<option value='expense'>Expense</option>
					</select>

					<select
						value={statusFilter}
						onChange={(e) => setStatusFilter(e.target.value)}
						className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
					>
						<option value=''>All Status</option>
						<option value='paid'>Paid</option>
						<option value='pending'>Pending</option>
						<option value='approved'>Approved</option>
						<option value='rejected'>Rejected</option>
					</select>

					<div className='flex items-center gap-2'>
						<select
							value={sortBy}
							onChange={(e) => setSortBy(e.target.value as SortBy)}
							className='px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900'
						>
							<option value='date'>Sort by Date</option>
							<option value='amount'>Sort by Amount</option>
							<option value='employee'>Sort by Employee</option>
						</select>

						<button
							onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
							className='p-2 border border-gray-200 rounded-lg hover:bg-gray-50'
						>
							<ArrowUpDown className='w-4 h-4' />
						</button>
					</div>
				</div>
			</div>

			<div className='overflow-x-auto'>
				<table className='w-full'>
					<thead className='bg-gray-50 border-b border-gray-200'>
						<tr>
							<th className='text-left py-4 px-6 font-semibold text-gray-900'>
								Date
							</th>
							<th className='text-left py-4 px-6 font-semibold text-gray-900'>
								Type
							</th>
							<th className='text-left py-4 px-6 font-semibold text-gray-900'>
								Employee
							</th>
							<th className='text-left py-4 px-6 font-semibold text-gray-900'>
								Description
							</th>
							<th className='text-left py-4 px-6 font-semibold text-gray-900'>
								Category
							</th>
							<th className='text-right py-4 px-6 font-semibold text-gray-900'>
								Amount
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
						{filteredTransactions.map((transaction) => (
							<tr
								key={`${transaction.type}-${transaction.id}`}
								className='hover:bg-gray-50 transition-colors'
							>
								<td className='py-4 px-6'>
									<div className='flex items-center gap-2'>
										<Calendar className='w-4 h-4 text-gray-400' />
										<span className='text-sm'>
											{new Date(transaction.date).toLocaleDateString()}
										</span>
									</div>
								</td>
								<td className='py-4 px-6'>
									<span
										className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium capitalize ${getTypeColor(
											transaction.type
										)}`}
									>
										{transaction.type}
									</span>
								</td>
								<td className='py-4 px-6'>
									<div className='flex items-center gap-2'>
										<User className='w-4 h-4 text-gray-400' />
										<span className='font-medium text-gray-900'>
											{transaction.employeeName}
										</span>
									</div>
								</td>
								<td className='py-4 px-6'>
									<div
										className='max-w-xs truncate'
										title={transaction.description}
									>
										{transaction.description}
									</div>
								</td>
								<td className='py-4 px-6'>
									<span className='text-sm text-gray-600'>
										{transaction.category}
									</span>
								</td>
								<td className='py-4 px-6 text-right'>
									<div className='flex items-center justify-end gap-1'>
										<DollarSign className='w-4 h-4 text-gray-400' />
										<span className='font-bold text-gray-900'>
											{formatCurrency(transaction.amount)}
										</span>
									</div>
								</td>
								<td className='py-4 px-6 text-center'>
									<span
										className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(
											transaction.status
										)}`}
									>
										{transaction.status}
									</span>
								</td>
								<td className='py-4 px-6 text-center'>
									<button
										className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
										title='View Details'
									>
										<Eye className='w-4 h-4 text-gray-600' />
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{loading && (
				<div className='text-center py-8'>
					<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto'></div>
					<p className='text-gray-500 mt-2'>Loading transactions...</p>
				</div>
			)}

			{!loading && filteredTransactions.length === 0 && (
				<div className='text-center py-12'>
					<Calendar className='w-12 h-12 text-gray-400 mx-auto mb-4' />
					<p className='text-gray-500'>No transactions found</p>
					<p className='text-sm text-gray-400 mt-1'>
						Try adjusting your filters
					</p>
				</div>
			)}

			{hasMore && !loading && (
				<div className='p-6 border-t border-gray-100 text-center'>
					<button
						onClick={() => fetchTransactions()}
						className='bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition-colors'
					>
						Load More Transactions
					</button>
				</div>
			)}
		</div>
	);
};

export default TransactionHistory;
