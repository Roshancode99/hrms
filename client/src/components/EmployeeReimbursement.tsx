// components/EmployeeReimbursement.tsx
import { useState, useEffect, useRef } from 'react';
import {
	Receipt,
	Plus,
	Eye,
	CheckCircle,
	XCircle,
	Clock,
	DollarSign,
	FileText,
	Upload,
} from 'lucide-react';
import api from '../services/api';

// Simple static categories
const REIMBURSEMENT_CATEGORIES = [
	{ id: 'travel', name: 'Travel' },
	{ id: 'meals', name: 'Meals' },
	{ id: 'office-supplies', name: 'Office Supplies' },
	{ id: 'training', name: 'Training' },
	{ id: 'medical', name: 'Medical' },
	{ id: 'communication', name: 'Communication' },
	{ id: 'miscellaneous', name: 'Miscellaneous' },
];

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
	reviewer?: {
		id: string;
		name: string;
	};
}

const EmployeeReimbursement = () => {
	const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
	const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
	const [loading, setLoading] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [message, setMessage] = useState('');
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);

	// SOLUTION: Using refs instead of state (uncontrolled components)
	const categoryRef = useRef<HTMLSelectElement>(null);
	const amountRef = useRef<HTMLInputElement>(null);
	const descriptionRef = useRef<HTMLTextAreaElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		fetchReimbursements();
	}, []);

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

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0] || null;

		// Create preview for images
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

		// Get values from refs
		const category = categoryRef.current?.value || '';
		const amount = amountRef.current?.value || '';
		const description = descriptionRef.current?.value || '';
		const file = fileRef.current?.files?.[0] || null;

		if (!category || !amount || !description) {
			setMessage('Please fill in all required fields');
			return;
		}

		setSubmitting(true);
		setMessage('');

		const submitData = new FormData();
		submitData.append('category', category);
		submitData.append('amount', amount);
		submitData.append('description', description);
		if (file) {
			submitData.append('receipt', file);
		}

		try {
			await api.post('/reimbursements', submitData, {
				headers: { 'Content-Type': 'multipart/form-data' },
			});

			setMessage('Reimbursement submitted successfully!');

			// Clear form using refs
			if (categoryRef.current) categoryRef.current.value = '';
			if (amountRef.current) amountRef.current.value = '';
			if (descriptionRef.current) descriptionRef.current.value = '';
			if (fileRef.current) fileRef.current.value = '';
			setPreviewUrl(null);

			fetchReimbursements();

			setTimeout(() => {
				setActiveTab('history');
				setMessage('');
			}, 2000);
		} catch (error: any) {
			setMessage(
				error.response?.data?.message || 'Failed to submit reimbursement'
			);
		} finally {
			setSubmitting(false);
		}
	};

	const clearForm = () => {
		if (categoryRef.current) categoryRef.current.value = '';
		if (amountRef.current) amountRef.current.value = '';
		if (descriptionRef.current) descriptionRef.current.value = '';
		if (fileRef.current) fileRef.current.value = '';
		setPreviewUrl(null);
		setMessage('');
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

	// Submit Form Component - UNCONTROLLED
	const SubmitForm = () => (
		<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
			<div className='p-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-blue-100'>
				<div className='flex items-center gap-3'>
					<div className='bg-blue-500 p-2 rounded-lg'>
						<Plus className='w-5 h-5 text-white' />
					</div>
					<div>
						<h3 className='text-lg font-semibold text-gray-900'>
							Submit Reimbursement Request
						</h3>
						<p className='text-sm text-gray-600 mt-1'>
							Fill in the details below to submit your claim
						</p>
					</div>
				</div>
			</div>

			<div className='p-6'>
				<form
					onSubmit={handleSubmit}
					className='space-y-6'
				>
					<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
						<div>
							<label
								htmlFor='reimbursement-category'
								className='block text-sm font-medium text-gray-700 mb-2'
							>
								Category *
							</label>
							<select
								id='reimbursement-category'
								ref={categoryRef}
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								required
							>
								<option value=''>Select Category</option>
								{REIMBURSEMENT_CATEGORIES.map((cat) => (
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
								htmlFor='reimbursement-amount'
								className='block text-sm font-medium text-gray-700 mb-2'
							>
								Amount (₹) *
							</label>
							<input
								type='number'
								id='reimbursement-amount'
								ref={amountRef}
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								step='0.01'
								min='0.01'
								placeholder='Enter amount'
								required
							/>
						</div>
					</div>

					<div>
						<label
							htmlFor='reimbursement-description'
							className='block text-sm font-medium text-gray-700 mb-2'
						>
							Description *
						</label>
						<textarea
							id='reimbursement-description'
							ref={descriptionRef}
							className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
							rows={4}
							placeholder='Please provide details about the expense...'
							maxLength={500}
							required
						/>
						<p className='text-xs text-gray-500 mt-1'>Maximum 500 characters</p>
					</div>

					<div>
						<label
							htmlFor='reimbursement-receipt'
							className='block text-sm font-medium text-gray-700 mb-2'
						>
							Receipt/Invoice
						</label>
						<div className='border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-blue-300 transition-colors'>
							<input
								type='file'
								id='reimbursement-receipt'
								ref={fileRef}
								onChange={handleFileChange}
								className='hidden'
								accept='.pdf,.jpg,.jpeg,.png'
							/>
							<label
								htmlFor='reimbursement-receipt'
								className='cursor-pointer flex flex-col items-center gap-2'
							>
								<Upload className='w-8 h-8 text-gray-400' />
								<p className='text-sm text-gray-600'>
									Click to upload or drag and drop
								</p>
								<p className='text-xs text-gray-500'>PDF, JPG, PNG (Max 5MB)</p>
							</label>
						</div>

						{previewUrl && (
							<div className='mt-4'>
								<img
									src={previewUrl}
									alt='Receipt preview'
									className='max-w-xs max-h-40 rounded-lg border object-cover'
								/>
							</div>
						)}
					</div>

					<div className='flex justify-end gap-4'>
						<button
							type='button'
							onClick={clearForm}
							className='px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors'
						>
							Clear
						</button>
						<button
							type='submit'
							disabled={submitting}
							className='px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2'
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

	// History View Component
	const HistoryView = () => (
		<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
			<div className='p-6 border-b border-gray-100 bg-gradient-to-r from-green-50 to-green-100'>
				<div className='flex items-center justify-between'>
					<div className='flex items-center gap-3'>
						<div className='bg-green-500 p-2 rounded-lg'>
							<FileText className='w-5 h-5 text-white' />
						</div>
						<div>
							<h3 className='text-lg font-semibold text-gray-900'>
								My Reimbursements
							</h3>
							<p className='text-sm text-gray-600 mt-1'>
								{reimbursements.length} total requests
							</p>
						</div>
					</div>

					<div className='flex gap-2'>
						{['PENDING', 'APPROVED', 'REJECTED'].map((status) => {
							const count = reimbursements.filter(
								(r) => r.status === status
							).length;
							return (
								<div
									key={status}
									className='text-center'
								>
									<div className='text-lg font-bold text-gray-900'>{count}</div>
									<div className='text-xs text-gray-500 capitalize'>
										{status.toLowerCase()}
									</div>
								</div>
							);
						})}
					</div>
				</div>
			</div>

			{loading ? (
				<div className='text-center py-12'>
					<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
					<p className='text-gray-500 mt-4'>Loading...</p>
				</div>
			) : reimbursements.length === 0 ? (
				<div className='text-center py-12'>
					<Receipt className='w-12 h-12 text-gray-400 mx-auto mb-4' />
					<p className='text-gray-500'>No reimbursements submitted yet</p>
					<button
						onClick={() => setActiveTab('submit')}
						className='mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
					>
						Submit Your First Request
					</button>
				</div>
			) : (
				<div className='divide-y divide-gray-100'>
					{reimbursements.map((reimbursement) => (
						<div
							key={reimbursement.id}
							className='p-6 hover:bg-gray-50 transition-colors'
						>
							<div className='flex items-start justify-between'>
								<div className='flex gap-4'>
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
										<div className='flex items-center gap-4 text-sm text-gray-500'>
											<span>
												Submitted:{' '}
												{new Date(
													reimbursement.submittedAt
												).toLocaleDateString()}
											</span>
											{reimbursement.paymentMethod && (
												<span className='bg-gray-100 px-2 py-1 rounded'>
													{reimbursement.paymentMethod === 'PAYROLL'
														? 'Payroll'
														: 'Direct Transfer'}
												</span>
											)}
										</div>
										{reimbursement.reviewComments && (
											<div className='mt-3 p-3 bg-gray-50 rounded-lg'>
												<p className='text-sm text-gray-700'>
													<strong>Review Comment:</strong>{' '}
													{reimbursement.reviewComments}
												</p>
												{reimbursement.reviewer && (
													<p className='text-xs text-gray-500 mt-1'>
														Reviewed by: {reimbursement.reviewer.name}
													</p>
												)}
											</div>
										)}
									</div>
								</div>

								<div className='flex items-center gap-4 shrink-0'>
									<div className='text-right'>
										<p className='text-xl font-bold text-gray-900'>
											₹{reimbursement.amount.toLocaleString()}
										</p>
									</div>
									{reimbursement.receiptUrl && (
										<a
											href={reimbursement.receiptUrl}
											target='_blank'
											rel='noopener noreferrer'
											className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
											title='View Receipt'
										>
											<Eye className='w-5 h-5 text-gray-600' />
										</a>
									)}
								</div>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);

	return (
		<div className='max-w-6xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<h1 className='text-3xl font-bold text-gray-900'>Reimbursements</h1>
				<p className='text-gray-600 mt-1'>
					Submit and track your expense reimbursements
				</p>
			</div>

			{/* Tab Navigation */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='border-b border-gray-100'>
					<div className='flex px-6'>
						{[
							{ key: 'submit', label: 'Submit Request', icon: Plus },
							{ key: 'history', label: 'My Requests', icon: FileText },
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
			{activeTab === 'submit' && <SubmitForm />}
			{activeTab === 'history' && <HistoryView />}
		</div>
	);
};

export default EmployeeReimbursement;
