// components/PersonalExpenseTracker.tsx
import { useState, useEffect, useRef } from 'react';
import {
	Plus,
	Receipt,
	Calendar,
	MapPin,
	Eye,
	Edit3,
	Trash2,
	Send,
	DollarSign,
	TrendingUp,
	FileText,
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
}

const PersonalExpenseTracker = () => {
	const [activeTab, setActiveTab] = useState<
		'quick-add' | 'my-expenses' | 'dashboard'
	>('quick-add');
	const [expenses, setExpenses] = useState<Expense[]>([]);
	const [loading, setLoading] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [message, setMessage] = useState('');
	const [selectedExpenses, setSelectedExpenses] = useState<string[]>([]);

	// NEW: Add editing state
	const [editingId, setEditingId] = useState<string | null>(null);

	// Form refs
	const categoryRef = useRef<HTMLSelectElement>(null);
	const titleRef = useRef<HTMLInputElement>(null);
	const amountRef = useRef<HTMLInputElement>(null);
	const dateRef = useRef<HTMLInputElement>(null);
	const locationRef = useRef<HTMLInputElement>(null);
	const descriptionRef = useRef<HTMLTextAreaElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		fetchExpenses();
		// Set default date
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

	// NEW: Handle edit functionality
	const handleEdit = (expense: Expense) => {
		setEditingId(expense.id);

		// Populate form fields with expense data
		if (categoryRef.current) categoryRef.current.value = expense.category;
		if (titleRef.current) titleRef.current.value = expense.title;
		if (amountRef.current) amountRef.current.value = expense.amount.toString();
		if (dateRef.current)
			dateRef.current.value = expense.expenseDate.split('T')[0];
		if (locationRef.current) locationRef.current.value = expense.location || '';
		if (descriptionRef.current)
			descriptionRef.current.value = expense.description || '';
		if (fileRef.current) fileRef.current.value = ''; // Reset file input

		// Switch to quick-add tab for editing
		setActiveTab('quick-add');
		setMessage('');
	};

	// NEW: Cancel edit mode
	const cancelEdit = () => {
		setEditingId(null);
		clearForm();
		setMessage('');
	};

	const handleQuickAdd = async (e: React.FormEvent) => {
		e.preventDefault();

		// Get values from refs
		const category = categoryRef.current?.value || '';
		const title = titleRef.current?.value || '';
		const amount = amountRef.current?.value || '';
		const expenseDate = dateRef.current?.value || '';
		const location = locationRef.current?.value || '';
		const description = descriptionRef.current?.value || '';
		const file = fileRef.current?.files?.[0] || null;

		if (!category || !title || !amount) {
			setMessage('Please fill in required fields (Category, Title, Amount)');
			return;
		}

		setSubmitting(true);
		setMessage('');

		const submitData = new FormData();
		submitData.append('category', category);
		submitData.append('title', title);
		submitData.append('amount', amount);
		submitData.append('expenseDate', expenseDate);
		if (location) submitData.append('location', location);
		if (description) submitData.append('description', description);
		if (file) submitData.append('receipt', file);

		try {
			if (editingId) {
				// UPDATE existing expense
				await api.put(`/expenses/${editingId}`, submitData, {
					headers: { 'Content-Type': 'multipart/form-data' },
				});
				setMessage('Expense updated successfully! ');
			} else {
				// CREATE new expense
				await api.post('/expenses', submitData, {
					headers: { 'Content-Type': 'multipart/form-data' },
				});
				setMessage('Expense recorded successfully! ');
			}

			// Clear form and reset editing state
			clearForm();
			setEditingId(null);
			fetchExpenses();

			setTimeout(() => {
				setMessage('');
				if (editingId) {
					setActiveTab('my-expenses'); // Go back to list after edit
				}
			}, 2000);
		} catch (error: any) {
			setMessage(
				error.response?.data?.message ||
					`Failed to ${editingId ? 'update' : 'record'} expense`
			);
		} finally {
			setSubmitting(false);
		}
	};

	const handleDelete = async (id: string) => {
		if (!window.confirm('Delete this expense?')) return;

		try {
			await api.delete(`/expenses/${id}`);
			fetchExpenses();
		} catch (error: any) {
			alert('Failed to delete expense');
		}
	};

	const handleSubmitSelected = async (expenseIds: string[]) => {
		try {
			const response = await api.post('/expenses/submit-reimbursement', {
				expenseIds,
			});
			alert(`${response.data.count} expenses submitted for reimbursement!`);
			fetchExpenses();
			setSelectedExpenses([]);
		} catch (error: any) {
			alert('Failed to submit expenses for reimbursement');
		}
	};

	const clearForm = () => {
		if (categoryRef.current) categoryRef.current.value = '';
		if (titleRef.current) titleRef.current.value = '';
		if (amountRef.current) amountRef.current.value = '';
		if (dateRef.current)
			dateRef.current.value = new Date().toISOString().split('T')[0];
		if (locationRef.current) locationRef.current.value = '';
		if (descriptionRef.current) descriptionRef.current.value = '';
		if (fileRef.current) fileRef.current.value = '';
		setMessage('');
	};

	const toggleSelection = (id: string) => {
		setSelectedExpenses((prev) =>
			prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
		);
	};

	// Quick Add Form Component - UPDATED with edit mode
	const QuickAddForm = () => (
		<div className='max-w-2xl mx-auto'>
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div
					className={`p-6 border-b border-gray-100 ${
						editingId
							? 'bg-gradient-to-r from-orange-50 to-orange-100'
							: 'bg-gradient-to-r from-blue-50 to-blue-100'
					}`}
				>
					<div className='flex items-center justify-between'>
						<div className='flex items-center gap-3'>
							<div
								className={`p-2 rounded-lg ${
									editingId ? 'bg-orange-500' : 'bg-blue-500'
								}`}
							>
								{editingId ? (
									<Edit3 className='w-5 h-5 text-white' />
								) : (
									<Plus className='w-5 h-5 text-white' />
								)}
							</div>
							<div>
								<h3 className='text-lg font-semibold text-gray-900'>
									{editingId ? 'Edit Expense' : 'Quick Expense Entry'}
								</h3>
								<p className='text-sm text-gray-600 mt-1'>
									{editingId
										? 'Update your expense details'
										: 'Record your business expenses on the go'}
								</p>
							</div>
						</div>

						{editingId && (
							<button
								onClick={cancelEdit}
								className='p-2 hover:bg-orange-200 rounded-lg transition-colors'
								title='Cancel Edit'
							>
								<X className='w-5 h-5 text-orange-700' />
							</button>
						)}
					</div>
				</div>

				<div className='p-6'>
					<form
						onSubmit={handleQuickAdd}
						className='space-y-4'
					>
						<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
							<div>
								<label
									htmlFor='expense-category'
									className='block text-sm font-medium text-gray-700 mb-1'
								>
									Category *
								</label>
								<select
									id='expense-category'
									ref={categoryRef}
									className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									required
								>
									<option value=''>Select Category</option>
									{EXPENSE_CATEGORIES.map((cat) => (
										<option
											key={cat.id}
											value={cat.name}
										>
											{cat.name}
										</option>
									))}
								</select>
							</div>

							<div>
								<label
									htmlFor='expense-amount'
									className='block text-sm font-medium text-gray-700 mb-1'
								>
									Amount (₹) *
								</label>
								<input
									type='number'
									id='expense-amount'
									ref={amountRef}
									className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									step='0.01'
									min='0.01'
									placeholder='0.00'
									required
								/>
							</div>
						</div>

						<div>
							<label
								htmlFor='expense-title'
								className='block text-sm font-medium text-gray-700 mb-1'
							>
								Expense Title *
							</label>
							<input
								type='text'
								id='expense-title'
								ref={titleRef}
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
								placeholder='e.g., Lunch with client, Uber to airport, Office supplies'
								required
							/>
						</div>

						<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
							<div>
								<label
									htmlFor='expense-date'
									className='block text-sm font-medium text-gray-700 mb-1'
								>
									Date
								</label>
								<input
									type='date'
									id='expense-date'
									ref={dateRef}
									className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
								/>
							</div>

							<div>
								<label
									htmlFor='expense-location'
									className='block text-sm font-medium text-gray-700 mb-1'
								>
									Location
								</label>
								<input
									type='text'
									id='expense-location'
									ref={locationRef}
									className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
									placeholder='Where did this expense occur?'
								/>
							</div>
						</div>

						<div>
							<label
								htmlFor='expense-receipt'
								className='block text-sm font-medium text-gray-700 mb-1'
							>
								Receipt/Photo
							</label>
							<input
								type='file'
								id='expense-receipt'
								ref={fileRef}
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none text-sm'
								accept='.pdf,.jpg,.jpeg,.png'
							/>
							<p className='text-xs text-gray-500 mt-1'>
								{editingId
									? 'Upload new receipt to replace existing (optional)'
									: 'Optional: Upload receipt image or PDF'}
							</p>
						</div>

						<div>
							<label
								htmlFor='expense-description'
								className='block text-sm font-medium text-gray-700 mb-1'
							>
								Notes
							</label>
							<textarea
								id='expense-description'
								ref={descriptionRef}
								className='w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
								rows={2}
								placeholder='Additional details about this expense...'
							/>
						</div>

						<div className='flex gap-3 pt-4'>
							<button
								type='button'
								onClick={editingId ? cancelEdit : clearForm}
								className='flex-1 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium'
							>
								{editingId ? 'Cancel' : 'Clear'}
							</button>
							<button
								type='submit'
								disabled={submitting}
								className={`flex-1 px-4 py-2 ${
									editingId
										? 'bg-orange-600 hover:bg-orange-700'
										: 'bg-blue-600 hover:bg-blue-700'
								} text-white rounded-lg transition-colors disabled:opacity-50 text-sm font-medium flex items-center justify-center gap-2`}
							>
								{submitting ? (
									<>
										<div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
										{editingId ? 'Updating...' : 'Recording...'}
									</>
								) : (
									<>
										{editingId ? (
											<Edit3 className='w-4 h-4' />
										) : (
											<Receipt className='w-4 h-4' />
										)}
										{editingId ? 'Update Expense' : 'Record Expense'}
									</>
								)}
							</button>
						</div>

						{message && (
							<div
								className={`p-3 rounded-lg text-sm ${
									message.includes('success') || message.includes('')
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
		</div>
	);

	// My Expenses List Component - UPDATED with working edit button
	const MyExpenses = () => {
		const recordedExpenses = expenses.filter(
			(exp) => exp.status === 'RECORDED' && !exp.reimbursementSubmitted
		);

		return (
			<div className='space-y-6'>
				{/* Action Bar */}
				{recordedExpenses.length > 0 && (
					<div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
						<div className='flex items-center justify-between'>
							<div>
								<h4 className='font-medium text-blue-900'>
									Ready for Reimbursement
								</h4>
								<p className='text-sm text-blue-700'>
									{recordedExpenses.length} expenses ready to submit
								</p>
							</div>
							<div className='flex gap-2'>
								<button
									onClick={() =>
										setSelectedExpenses(recordedExpenses.map((exp) => exp.id))
									}
									className='px-3 py-1 text-sm border border-blue-300 text-blue-700 rounded hover:bg-blue-100'
								>
									Select All
								</button>
								{selectedExpenses.length > 0 && (
									<button
										onClick={() => handleSubmitSelected(selectedExpenses)}
										className='px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700'
									>
										Submit {selectedExpenses.length} for Reimbursement
									</button>
								)}
							</div>
						</div>
					</div>
				)}

				{/* Expenses List */}
				<div className='bg-white rounded-2xl shadow-sm border border-gray-100'>
					<div className='p-6 border-b border-gray-100'>
						<h3 className='text-lg font-semibold text-gray-900'>
							My Recorded Expenses
						</h3>
						<p className='text-sm text-gray-500 mt-1'>
							{expenses.length} total expenses
						</p>
					</div>

					{loading ? (
						<div className='text-center py-12'>
							<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto'></div>
							<p className='text-gray-500 mt-4'>Loading your expenses...</p>
						</div>
					) : expenses.length === 0 ? (
						<div className='text-center py-12'>
							<Receipt className='w-12 h-12 text-gray-400 mx-auto mb-4' />
							<p className='text-gray-500'>No expenses recorded yet</p>
							<button
								onClick={() => setActiveTab('quick-add')}
								className='mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
							>
								Record Your First Expense
							</button>
						</div>
					) : (
						<div className='divide-y divide-gray-100'>
							{expenses.map((expense) => (
								<div
									key={expense.id}
									className={`p-4 hover:bg-gray-50 transition-colors ${
										editingId === expense.id
											? 'bg-orange-50 border border-orange-200'
											: ''
									}`}
								>
									<div className='flex items-start gap-4'>
										{/* Selection checkbox for ready expenses */}
										{expense.status === 'RECORDED' &&
											!expense.reimbursementSubmitted && (
												<input
													type='checkbox'
													checked={selectedExpenses.includes(expense.id)}
													onChange={() => toggleSelection(expense.id)}
													className='mt-1 w-4 h-4 text-blue-600 rounded'
												/>
											)}

										<div className='bg-gray-100 p-2 rounded-lg shrink-0'>
											<Receipt className='w-5 h-5 text-gray-600' />
										</div>

										<div className='flex-1 min-w-0'>
											<div className='flex items-center gap-2 mb-1'>
												<h4 className='font-medium text-gray-900'>
													{expense.title}
												</h4>
												<span className='text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded'>
													{expense.category}
												</span>
												{editingId === expense.id && (
													<span className='text-xs text-orange-600 bg-orange-100 px-2 py-1 rounded font-medium'>
														Editing
													</span>
												)}
											</div>

											{expense.description && (
												<p className='text-sm text-gray-600 mb-2'>
													{expense.description}
												</p>
											)}

											<div className='flex items-center gap-4 text-xs text-gray-500'>
												<span className='flex items-center gap-1'>
													<Calendar className='w-3 h-3' />
													{new Date(expense.expenseDate).toLocaleDateString()}
												</span>
												{expense.location && (
													<span className='flex items-center gap-1'>
														<MapPin className='w-3 h-3' />
														{expense.location}
													</span>
												)}
												<span className='font-medium text-green-600'>
													₹{expense.amount.toLocaleString()}
												</span>
											</div>

											{expense.reimbursementSubmitted && (
												<div className='text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded inline-block mt-2'>
													Submitted for reimbursement
												</div>
											)}
										</div>

										<div className='flex items-center gap-1 shrink-0'>
											{expense.receiptUrl && (
												<a
													href={expense.receiptUrl}
													target='_blank'
													rel='noopener noreferrer'
													className='p-1 hover:bg-gray-100 rounded transition-colors'
													title='View Receipt'
												>
													<Eye className='w-4 h-4 text-gray-600' />
												</a>
											)}

											{expense.status === 'DRAFT' &&
												!expense.reimbursementSubmitted && (
													<>
														<button
															onClick={() => handleEdit(expense)}
															className='p-1 hover:bg-blue-100 rounded transition-colors'
															title='Edit Expense'
															disabled={editingId !== null}
														>
															<Edit3 className='w-4 h-4 text-blue-600' />
														</button>
														<button
															onClick={() => handleDelete(expense.id)}
															className='p-1 hover:bg-red-100 rounded transition-colors'
															title='Delete'
														>
															<Trash2 className='w-4 h-4 text-red-600' />
														</button>
													</>
												)}
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		);
	};

	// Dashboard component remains the same...
	const Dashboard = () => {
		const stats = {
			totalAmount: expenses.reduce((sum, exp) => sum + exp.amount, 0),
			readyForReimbursement: expenses.filter(
				(exp) => exp.status === 'RECORDED' && !exp.reimbursementSubmitted
			).length,
		};

		return (
			<div className='space-y-6'>
				{/* Stats Cards */}
				<div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
					<div className='bg-white p-6 rounded-2xl border border-gray-100'>
						<div className='flex items-center gap-3'>
							<div className='bg-blue-100 p-2 rounded-lg'>
								<Receipt className='w-5 h-5 text-blue-600' />
							</div>
							<div>
								<p className='text-2xl font-bold text-gray-900'>
									{expenses.length}
								</p>
								<p className='text-sm text-gray-500'>Total Expenses</p>
							</div>
						</div>
					</div>

					<div className='bg-white p-6 rounded-2xl border border-gray-100'>
						<div className='flex items-center gap-3'>
							<div className='bg-green-100 p-2 rounded-lg'>
								<DollarSign className='w-5 h-5 text-green-600' />
							</div>
							<div>
								<p className='text-2xl font-bold text-gray-900'>
									₹{stats.totalAmount.toLocaleString()}
								</p>
								<p className='text-sm text-gray-500'>Total Amount</p>
							</div>
						</div>
					</div>

					<div className='bg-white p-6 rounded-2xl border border-gray-100'>
						<div className='flex items-center gap-3'>
							<div className='bg-orange-100 p-2 rounded-lg'>
								<Send className='w-5 h-5 text-orange-600' />
							</div>
							<div>
								<p className='text-2xl font-bold text-gray-900'>
									{stats.readyForReimbursement}
								</p>
								<p className='text-sm text-gray-500'>Ready to Submit</p>
							</div>
						</div>
					</div>
				</div>

				{/* Quick Actions */}
				<div className='bg-white rounded-2xl shadow-sm border border-gray-100 p-6'>
					<h3 className='text-lg font-semibold text-gray-900 mb-4'>
						Quick Actions
					</h3>
					<div className='flex flex-wrap gap-4'>
						<button
							onClick={() => setActiveTab('quick-add')}
							className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
						>
							<Plus className='w-4 h-4' />
							Add New Expense
						</button>
						<button
							onClick={() => setActiveTab('my-expenses')}
							className='flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors'
						>
							<Eye className='w-4 h-4' />
							View My Expenses
						</button>
					</div>
				</div>

				{/* Recent Expenses */}
				<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
					<div className='p-6 border-b border-gray-100'>
						<h3 className='text-lg font-semibold text-gray-900'>
							Recent Expenses
						</h3>
					</div>
					<div className='p-6'>
						{expenses.slice(0, 5).length === 0 ? (
							<p className='text-center text-gray-500'>
								No expenses recorded yet
							</p>
						) : (
							<div className='space-y-3'>
								{expenses.slice(0, 5).map((expense) => (
									<div
										key={expense.id}
										className='flex items-center justify-between p-3 border border-gray-100 rounded-lg'
									>
										<div className='flex items-center gap-3'>
											<Receipt className='w-4 h-4 text-gray-400' />
											<div>
												<p className='font-medium text-gray-900'>
													{expense.title}
												</p>
												<p className='text-sm text-gray-500'>
													{expense.category}
												</p>
											</div>
										</div>
										<div className='text-right'>
											<p className='font-semibold text-gray-900'>
												₹{expense.amount.toLocaleString()}
											</p>
											<p className='text-xs text-gray-500'>
												{new Date(expense.expenseDate).toLocaleDateString()}
											</p>
										</div>
									</div>
								))}
							</div>
						)}
					</div>
				</div>
			</div>
		);
	};

	return (
		<div className='max-w-6xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<h1 className='text-3xl font-bold text-gray-900'>My Expense Tracker</h1>
				<p className='text-gray-600 mt-1'>
					Record your daily business expenses and submit for reimbursement
				</p>
				{editingId && (
					<div className='mt-2 p-2 bg-orange-100 border border-orange-200 rounded-lg text-sm text-orange-800'>
						<strong>Edit Mode:</strong> You're currently editing an expense.
						Make your changes in the Quick Add tab.
					</div>
				)}
			</div>

			{/* Tab Navigation */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='border-b border-gray-100'>
					<div className='flex px-6'>
						<button
							onClick={() => setActiveTab('quick-add')}
							className={`flex items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
								activeTab === 'quick-add'
									? 'border-blue-600 text-blue-600'
									: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
							}`}
						>
							{editingId ? (
								<Edit3 className='w-4 h-4' />
							) : (
								<Plus className='w-4 h-4' />
							)}
							{editingId ? 'Edit Expense' : 'Quick Add'}
						</button>
						<button
							onClick={() => setActiveTab('my-expenses')}
							className={`flex items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
								activeTab === 'my-expenses'
									? 'border-blue-600 text-blue-600'
									: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
							}`}
						>
							<FileText className='w-4 h-4' />
							My Expenses
						</button>
						<button
							onClick={() => setActiveTab('dashboard')}
							className={`flex items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
								activeTab === 'dashboard'
									? 'border-blue-600 text-blue-600'
									: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
							}`}
						>
							<TrendingUp className='w-4 h-4' />
							Overview
						</button>
					</div>
				</div>
			</div>

			{/* Tab Content */}
			{activeTab === 'quick-add' && <QuickAddForm />}
			{activeTab === 'my-expenses' && <MyExpenses />}
			{activeTab === 'dashboard' && <Dashboard />}
		</div>
	);
};

export default PersonalExpenseTracker;
