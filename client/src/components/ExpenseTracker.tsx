import { useState, useEffect, useRef } from 'react';
import {
	Plus,
	Edit3,
	Trash2,
	Eye,
	Calendar,
	Receipt,
	DollarSign,
	TrendingUp,
	FileText,
	Send,
	Archive,
	X,
} from 'lucide-react';
import api from '../services/api';

const EXPENSE_CATEGORIES = [
	{ id: 'travel', name: 'Travel' },
	{ id: 'meals', name: 'Meals' },
	{ id: 'office-supplies', name: 'Office Supplies' },
	{ id: 'training', name: 'Training' },
	{ id: 'medical', name: 'Medical' },
	{ id: 'communication', name: 'Communication' },
	{ id: 'miscellaneous', name: 'Miscellaneous' },
];

interface Expense {
	id: string;
	category: string;
	title: string;
	description?: string;
	amount: number;
	expenseDate: string;
	receiptUrl?: string;
	location?: string;
	status: 'DRAFT' | 'RECORDED' | 'SUBMITTED' | 'ARCHIVED';
	reimbursementSubmitted: boolean;
	reimbursementId?: string;
	createdAt: string;
	updatedAt: string;
}

interface DashboardStats {
	totalExpenses: number;
	totalAmount: number;
	thisMonthExpenses: number;
	thisMonthAmount: number;
	pendingReimbursements: number;
	categoryBreakdown: { category: string; amount: number; count: number }[];
}

const ExpenseTracker = () => {
	const [activeTab, setActiveTab] = useState<
		'dashboard' | 'add' | 'list' | 'reports'
	>('dashboard');
	const [expenses, setExpenses] = useState<Expense[]>([]);
	const [loading, setLoading] = useState(false);
	const [stats, setStats] = useState<DashboardStats | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [message, setMessage] = useState('');
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);

	const categoryRef = useRef<HTMLSelectElement>(null);
	const titleRef = useRef<HTMLInputElement>(null);
	const descriptionRef = useRef<HTMLTextAreaElement>(null);
	const amountRef = useRef<HTMLInputElement>(null);
	const dateRef = useRef<HTMLInputElement>(null);
	const locationRef = useRef<HTMLInputElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	const [filterCategory, setFilterCategory] = useState('ALL');
	const [filterStatus, setFilterStatus] = useState('ALL');
	const [dateRange, setDateRange] = useState({ start: '', end: '' });

	useEffect(() => {
		fetchExpenses();
		fetchDashboardStats();
	}, []);

	useEffect(() => {
		if (dateRef.current && !editingId) {
			dateRef.current.value = new Date().toISOString().split('T')[0];
		}
	}, [editingId]);

	const fetchExpenses = async () => {
		setLoading(true);
		try {
			const response = await api.get('/expenses');
			setExpenses(response.data.expenses || []);
		} catch (error) {
			console.error('Error fetching expenses:', error);
		} finally {
			setLoading(false);
		}
	};

	const fetchDashboardStats = async () => {
		try {
			const response = await api.get('/expenses/dashboard');
			setStats(response.data);
		} catch (error) {
			console.error('Error fetching dashboard stats:', error);
		}
	};

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0] || null;

		if (file && file.type.startsWith('image/')) {
			const reader = new FileReader();
			reader.onload = (e) => setPreviewUrl(e.target?.result as string);
			reader.readAsDataURL(file);
		} else {
			setPreviewUrl(null);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const category = categoryRef.current?.value || '';
		const title = titleRef.current?.value || '';
		const description = descriptionRef.current?.value || '';
		const amount = amountRef.current?.value || '';
		const expenseDate = dateRef.current?.value || '';
		const location = locationRef.current?.value || '';
		const file = fileRef.current?.files?.[0] || null;

		if (!category || !title || !amount) {
			setMessage('Please fill in all required fields');
			return;
		}

		setSubmitting(true);
		setMessage('');

		const submitData = new FormData();
		submitData.append('category', category);
		submitData.append('title', title);
		submitData.append('amount', amount);
		submitData.append('expenseDate', expenseDate);
		if (description) submitData.append('description', description);
		if (location) submitData.append('location', location);
		if (file) submitData.append('receipt', file);

		try {
			if (editingId) {
				await api.put(`/expenses/${editingId}`, submitData);
				setMessage('Expense updated successfully!');
			} else {
				await api.post('/expenses', submitData);
				setMessage('Expense added successfully!');
			}

			await fetchExpenses();
			await fetchDashboardStats();
			resetForm();
			setActiveTab('list');
		} catch (error: any) {
			setMessage(error.response?.data?.message || 'Failed to save expense');
		} finally {
			setSubmitting(false);
		}
	};

	const resetForm = () => {
		if (categoryRef.current) categoryRef.current.value = '';
		if (titleRef.current) titleRef.current.value = '';
		if (descriptionRef.current) descriptionRef.current.value = '';
		if (amountRef.current) amountRef.current.value = '';
		if (dateRef.current) dateRef.current.value = '';
		if (locationRef.current) locationRef.current.value = '';
		if (fileRef.current) fileRef.current.value = '';
		setPreviewUrl(null);
		setEditingId(null);
		setMessage('');
	};

	const handleEdit = (expense: Expense) => {
		setEditingId(expense.id);
		setActiveTab('add');

		setTimeout(() => {
			if (categoryRef.current) categoryRef.current.value = expense.category;
			if (titleRef.current) titleRef.current.value = expense.title;
			if (descriptionRef.current)
				descriptionRef.current.value = expense.description || '';
			if (amountRef.current)
				amountRef.current.value = expense.amount.toString();
			if (dateRef.current) dateRef.current.value = expense.expenseDate;
			if (locationRef.current)
				locationRef.current.value = expense.location || '';
			if (expense.receiptUrl) setPreviewUrl(expense.receiptUrl);
		}, 100);
	};

	const handleDelete = async (id: string) => {
		if (!confirm('Are you sure you want to delete this expense?')) return;

		try {
			await api.delete(`/expenses/${id}`);
			setMessage('Expense deleted successfully!');
			await fetchExpenses();
			await fetchDashboardStats();
		} catch (error: any) {
			setMessage(error.response?.data?.message || 'Failed to delete expense');
		}
	};

	const handleArchive = async (id: string) => {
		try {
			await api.put(`/expenses/${id}/archive`);
			setMessage('Expense archived successfully!');
			await fetchExpenses();
			await fetchDashboardStats();
		} catch (error: any) {
			setMessage(error.response?.data?.message || 'Failed to archive expense');
		}
	};

	const handleSubmitReimbursement = async (id: string) => {
		try {
			await api.post(`/expenses/${id}/submit-reimbursement`);
			setMessage('Reimbursement submitted successfully!');
			await fetchExpenses();
		} catch (error: any) {
			setMessage(
				error.response?.data?.message || 'Failed to submit reimbursement'
			);
		}
	};

	const filteredExpenses = expenses.filter((expense) => {
		const categoryMatch =
			filterCategory === 'ALL' || expense.category === filterCategory;
		const statusMatch =
			filterStatus === 'ALL' || expense.status === filterStatus;

		let dateMatch = true;
		if (dateRange.start && dateRange.end) {
			const expenseDate = new Date(expense.expenseDate);
			const startDate = new Date(dateRange.start);
			const endDate = new Date(dateRange.end);
			dateMatch = expenseDate >= startDate && expenseDate <= endDate;
		}

		return categoryMatch && statusMatch && dateMatch;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'DRAFT':
				return 'bg-gray-100 text-gray-800';
			case 'RECORDED':
				return 'bg-blue-100 text-blue-800';
			case 'SUBMITTED':
				return 'bg-yellow-100 text-yellow-800';
			case 'ARCHIVED':
				return 'bg-gray-100 text-gray-600';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: 'INR',
		}).format(amount);
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-IN');
	};

	return (
		<div className='min-h-screen bg-gray-50 p-6'>
			<div className='max-w-7xl mx-auto'>
				<div className='mb-8'>
					<h1 className='text-3xl font-bold text-gray-900'>Expense Tracker</h1>
					<p className='text-gray-600 mt-2'>
						Manage your business expenses efficiently
					</p>
				</div>

				{message && (
					<div
						className={`mb-6 p-4 rounded-lg ${
							message.includes('success')
								? 'bg-green-100 text-green-800'
								: 'bg-red-100 text-red-800'
						}`}
					>
						{message}
					</div>
				)}

				<div className='bg-white rounded-lg shadow-sm border border-gray-200'>
					<div className='border-b border-gray-200'>
						<nav className='flex space-x-8 px-6'>
							{[
								{ id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
								{ id: 'add', label: 'Add Expense', icon: Plus },
								{ id: 'list', label: 'All Expenses', icon: FileText },
								{ id: 'reports', label: 'Reports', icon: Receipt },
							].map(({ id, label, icon: Icon }) => (
								<button
									key={id}
									onClick={() => setActiveTab(id as any)}
									className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
										activeTab === id
											? 'border-blue-500 text-blue-600'
											: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
									}`}
								>
									<Icon className='w-5 h-5' />
									<span>{label}</span>
								</button>
							))}
						</nav>
					</div>

					<div className='p-6'>
						{activeTab === 'dashboard' && (
							<div className='space-y-6'>
								{stats ? (
									<>
										<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
											<div className='bg-blue-50 p-6 rounded-lg'>
												<div className='flex items-center'>
													<FileText className='w-8 h-8 text-blue-600' />
													<div className='ml-4'>
														<p className='text-sm font-medium text-blue-600'>
															Total Expenses
														</p>
														<p className='text-2xl font-bold text-blue-900'>
															{stats.totalExpenses}
														</p>
													</div>
												</div>
											</div>
											<div className='bg-green-50 p-6 rounded-lg'>
												<div className='flex items-center'>
													<DollarSign className='w-8 h-8 text-green-600' />
													<div className='ml-4'>
														<p className='text-sm font-medium text-green-600'>
															Total Amount
														</p>
														<p className='text-2xl font-bold text-green-900'>
															{formatCurrency(stats.totalAmount)}
														</p>
													</div>
												</div>
											</div>
											<div className='bg-yellow-50 p-6 rounded-lg'>
												<div className='flex items-center'>
													<Calendar className='w-8 h-8 text-yellow-600' />
													<div className='ml-4'>
														<p className='text-sm font-medium text-yellow-600'>
															This Month
														</p>
														<p className='text-2xl font-bold text-yellow-900'>
															{stats.thisMonthExpenses}
														</p>
													</div>
												</div>
											</div>
											<div className='bg-purple-50 p-6 rounded-lg'>
												<div className='flex items-center'>
													<Send className='w-8 h-8 text-purple-600' />
													<div className='ml-4'>
														<p className='text-sm font-medium text-purple-600'>
															Pending
														</p>
														<p className='text-2xl font-bold text-purple-900'>
															{stats.pendingReimbursements}
														</p>
													</div>
												</div>
											</div>
										</div>

										<div className='bg-white border border-gray-200 rounded-lg p-6'>
											<h3 className='text-lg font-semibold text-gray-900 mb-4'>
												Category Breakdown
											</h3>
											<div className='space-y-3'>
												{stats.categoryBreakdown.map((category) => (
													<div
														key={category.category}
														className='flex items-center justify-between'
													>
														<span className='text-sm font-medium text-gray-700'>
															{EXPENSE_CATEGORIES.find(
																(c) => c.id === category.category
															)?.name || category.category}
														</span>
														<div className='flex items-center space-x-4'>
															<span className='text-sm text-gray-500'>
																{category.count} expenses
															</span>
															<span className='text-sm font-semibold text-gray-900'>
																{formatCurrency(category.amount)}
															</span>
														</div>
													</div>
												))}
											</div>
										</div>
									</>
								) : (
									<div className='text-center py-12'>
										<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
										<p className='mt-4 text-gray-600'>Loading dashboard...</p>
									</div>
								)}
							</div>
						)}

						{activeTab === 'add' && (
							<div className='max-w-2xl'>
								<h2 className='text-xl font-semibold text-gray-900 mb-6'>
									{editingId ? 'Edit Expense' : 'Add New Expense'}
								</h2>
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
												ref={categoryRef}
												required
												className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
											>
												<option value=''>Select Category</option>
												{EXPENSE_CATEGORIES.map((category) => (
													<option
														key={category.id}
														value={category.id}
													>
														{category.name}
													</option>
												))}
											</select>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Title *
											</label>
											<input
												ref={titleRef}
												type='text'
												required
												className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
												placeholder='Enter expense title'
											/>
										</div>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Description
										</label>
										<textarea
											ref={descriptionRef}
											rows={3}
											className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
											placeholder='Enter expense description'
										/>
									</div>

									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Amount *
											</label>
											<input
												ref={amountRef}
												type='number'
												step='0.01'
												required
												className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
												placeholder='0.00'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Date *
											</label>
											<input
												ref={dateRef}
												type='date'
												required
												className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
											/>
										</div>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Location
										</label>
										<input
											ref={locationRef}
											type='text'
											className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
											placeholder='Enter location'
										/>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Receipt
										</label>
										<input
											ref={fileRef}
											type='file'
											accept='image/*'
											onChange={handleFileChange}
											className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
										/>
										{previewUrl && (
											<div className='mt-2'>
												<img
													src={previewUrl}
													alt='Receipt preview'
													className='w-32 h-32 object-cover rounded-lg border border-gray-300'
												/>
											</div>
										)}
									</div>

									<div className='flex space-x-4'>
										<button
											type='submit'
											disabled={submitting}
											className='flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50'
										>
											{submitting ? (
												<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
											) : (
												<Plus className='w-4 h-4' />
											)}
											<span>
												{submitting
													? 'Saving...'
													: editingId
													? 'Update Expense'
													: 'Add Expense'}
											</span>
										</button>

										<button
											type='button'
											onClick={() => {
												resetForm();
												setActiveTab('list');
											}}
											className='px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500'
										>
											Cancel
										</button>
									</div>
								</form>
							</div>
						)}

						{activeTab === 'list' && (
							<div>
								<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0'>
									<h2 className='text-xl font-semibold text-gray-900'>
										All Expenses
									</h2>

									<div className='flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4'>
										<select
											value={filterCategory}
											onChange={(e) => setFilterCategory(e.target.value)}
											className='px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
										>
											<option value='ALL'>All Categories</option>
											{EXPENSE_CATEGORIES.map((category) => (
												<option
													key={category.id}
													value={category.id}
												>
													{category.name}
												</option>
											))}
										</select>

										<select
											value={filterStatus}
											onChange={(e) => setFilterStatus(e.target.value)}
											className='px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
										>
											<option value='ALL'>All Status</option>
											<option value='DRAFT'>Draft</option>
											<option value='RECORDED'>Recorded</option>
											<option value='SUBMITTED'>Submitted</option>
											<option value='ARCHIVED'>Archived</option>
										</select>
									</div>
								</div>

								<div className='grid grid-cols-1 md:grid-cols-2 gap-4 mb-6'>
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Start Date
										</label>
										<input
											type='date'
											value={dateRange.start}
											onChange={(e) =>
												setDateRange({ ...dateRange, start: e.target.value })
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
										/>
									</div>
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											End Date
										</label>
										<input
											type='date'
											value={dateRange.end}
											onChange={(e) =>
												setDateRange({ ...dateRange, end: e.target.value })
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
										/>
									</div>
								</div>

								{loading ? (
									<div className='text-center py-12'>
										<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
										<p className='mt-4 text-gray-600'>Loading expenses...</p>
									</div>
								) : filteredExpenses.length === 0 ? (
									<div className='text-center py-12'>
										<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
										<p className='text-gray-600'>No expenses found</p>
									</div>
								) : (
									<div className='space-y-4'>
										{filteredExpenses.map((expense) => (
											<div
												key={expense.id}
												className='bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow'
											>
												<div className='flex items-start justify-between'>
													<div className='flex-1'>
														<div className='flex items-center space-x-3 mb-2'>
															<h3 className='text-lg font-semibold text-gray-900'>
																{expense.title}
															</h3>
															<span
																className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
																	expense.status
																)}`}
															>
																{expense.status}
															</span>
														</div>

														<div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600'>
															<div>
																<span className='font-medium'>Category:</span>{' '}
																{EXPENSE_CATEGORIES.find(
																	(c) => c.id === expense.category
																)?.name || expense.category}
															</div>
															<div>
																<span className='font-medium'>Amount:</span>{' '}
																{formatCurrency(expense.amount)}
															</div>
															<div>
																<span className='font-medium'>Date:</span>{' '}
																{formatDate(expense.expenseDate)}
															</div>
															{expense.location && (
																<div>
																	<span className='font-medium'>Location:</span>{' '}
																	{expense.location}
																</div>
															)}
														</div>

														{expense.description && (
															<p className='mt-2 text-sm text-gray-600'>
																{expense.description}
															</p>
														)}

														{expense.receiptUrl && (
															<div className='mt-3'>
																<button
																	onClick={() =>
																		setPreviewUrl(expense.receiptUrl!)
																	}
																	className='flex items-center space-x-2 text-blue-600 hover:text-blue-800'
																>
																	<Eye className='w-4 h-4' />
																	<span>View Receipt</span>
																</button>
															</div>
														)}
													</div>

													<div className='flex space-x-2 ml-4'>
														<button
															onClick={() => handleEdit(expense)}
															className='p-2 text-blue-600 hover:bg-blue-50 rounded-md'
															title='Edit'
														>
															<Edit3 className='w-4 h-4' />
														</button>

														{expense.status !== 'ARCHIVED' && (
															<button
																onClick={() => handleArchive(expense.id)}
																className='p-2 text-gray-600 hover:bg-gray-50 rounded-md'
																title='Archive'
															>
																<Archive className='w-4 h-4' />
															</button>
														)}

														{!expense.reimbursementSubmitted &&
															expense.status === 'RECORDED' && (
																<button
																	onClick={() =>
																		handleSubmitReimbursement(expense.id)
																	}
																	className='p-2 text-green-600 hover:bg-green-50 rounded-md'
																	title='Submit for Reimbursement'
																>
																	<Send className='w-4 h-4' />
																</button>
															)}

														<button
															onClick={() => handleDelete(expense.id)}
															className='p-2 text-red-600 hover:bg-red-50 rounded-md'
															title='Delete'
														>
															<Trash2 className='w-4 h-4' />
														</button>
													</div>
												</div>
											</div>
										))}
									</div>
								)}
							</div>
						)}

						{activeTab === 'reports' && (
							<div>
								<h2 className='text-xl font-semibold text-gray-900 mb-6'>
									Expense Reports
								</h2>
								<div className='text-center py-12'>
									<Receipt className='w-12 h-12 text-gray-400 mx-auto mb-4' />
									<p className='text-gray-600'>
										Reports feature coming soon...
									</p>
								</div>
							</div>
						)}
					</div>
				</div>
			</div>

			{previewUrl && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg p-6 max-w-2xl max-h-[90vh] overflow-auto'>
						<div className='flex justify-between items-center mb-4'>
							<h3 className='text-lg font-semibold'>Receipt Preview</h3>
							<button
								onClick={() => setPreviewUrl(null)}
								className='text-gray-500 hover:text-gray-700'
							>
								<X className='w-6 h-6' />
							</button>
						</div>
						<img
							src={previewUrl}
							alt='Receipt preview'
							className='w-full h-auto rounded-lg'
						/>
					</div>
				</div>
			)}
		</div>
	);
};

export default ExpenseTracker;
