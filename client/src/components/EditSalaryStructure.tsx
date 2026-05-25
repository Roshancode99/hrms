import { useState } from 'react';
import { X, DollarSign, Edit3 } from 'lucide-react';
import api from '../services/api';

interface Employee {
	id: string;
	name: string;
	email: string;
	position: string;
	role: string;
}

interface SalaryStructure {
	id: string;
	employeeId: string;
	basicPay: number;
	hra: number;
	allowances: number;
	deductions: number;
	employee: Employee;
}

interface EditSalaryStructureProps {
	structure: SalaryStructure;
	onClose: () => void;
}

const EditSalaryStructure = ({
	structure,
	onClose,
}: EditSalaryStructureProps) => {
	const [loading, setLoading] = useState(false);
	const [formData, setFormData] = useState({
		basicPay: structure.basicPay.toString(),
		hra: structure.hra.toString(),
		allowances: structure.allowances.toString(),
		deductions: structure.deductions.toString(),
	});

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);

		try {
			await api.put(`/accounts/salary-structures/${structure.id}`, {
				basicPay: parseFloat(formData.basicPay),
				hra: parseFloat(formData.hra) || 0,
				allowances: parseFloat(formData.allowances) || 0,
				deductions: parseFloat(formData.deductions) || 0,
			});
			onClose();
		} catch (error: any) {
			console.error('Error updating salary structure:', error);
			alert(
				error.response?.data?.message || 'Failed to update salary structure'
			);
		} finally {
			setLoading(false);
		}
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
	};

	const grossSalary =
		(parseFloat(formData.basicPay) || 0) +
		(parseFloat(formData.hra) || 0) +
		(parseFloat(formData.allowances) || 0) -
		(parseFloat(formData.deductions) || 0);

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-100'>
					<div className='flex items-center gap-3'>
						<div className='bg-gray-100 p-2 rounded-lg'>
							<Edit3 className='w-6 h-6 text-gray-700' />
						</div>
						<div>
							<h2 className='text-xl font-semibold text-gray-900'>
								Edit Salary Structure
							</h2>
							<p className='text-sm text-gray-500'>
								Update compensation for {structure.employee.name}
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

				{/* Employee Info */}
				<div className='p-6 border-b border-gray-100 bg-gray-50'>
					<div className='flex items-center gap-3'>
						<div className='bg-white p-3 rounded-xl shadow-sm'>
							<DollarSign className='w-6 h-6 text-gray-600' />
						</div>
						<div>
							<h3 className='font-semibold text-gray-900'>
								{structure.employee.name}
							</h3>
							<p className='text-sm text-gray-600'>
								{structure.employee.email}
							</p>
							{structure.employee.position && (
								<p className='text-xs text-gray-500'>
									{structure.employee.position}
								</p>
							)}
						</div>
					</div>
				</div>

				{/* Form */}
				<form
					onSubmit={handleSubmit}
					className='p-6 space-y-6'
				>
					{/* Salary Components */}
					<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Basic Pay * (₹)
							</label>
							<input
								type='number'
								name='basicPay'
								value={formData.basicPay}
								onChange={handleInputChange}
								required
								min='0'
								step='0.01'
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								HRA (₹)
							</label>
							<input
								type='number'
								name='hra'
								value={formData.hra}
								onChange={handleInputChange}
								min='0'
								step='0.01'
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Allowances (₹)
							</label>
							<input
								type='number'
								name='allowances'
								value={formData.allowances}
								onChange={handleInputChange}
								min='0'
								step='0.01'
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Deductions (₹)
							</label>
							<input
								type='number'
								name='deductions'
								value={formData.deductions}
								onChange={handleInputChange}
								min='0'
								step='0.01'
								className='w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
							/>
						</div>
					</div>

					{/* Gross Salary Preview */}
					<div className='bg-gray-50 p-4 rounded-xl'>
						<div className='flex justify-between items-center'>
							<span className='font-medium text-gray-700'>
								Updated Gross Salary:
							</span>
							<span className='text-xl font-bold text-gray-900'>
								₹{grossSalary.toLocaleString()}
							</span>
						</div>
						<div className='text-sm text-gray-500 mt-1'>
							Basic Pay + HRA + Allowances - Deductions
						</div>
					</div>

					{/* Actions */}
					<div className='flex justify-end gap-3 pt-6 border-t border-gray-100'>
						<button
							type='button'
							onClick={onClose}
							className='px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors'
						>
							Cancel
						</button>
						<button
							type='submit'
							disabled={loading || !formData.basicPay}
							className='px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
						>
							{loading ? 'Updating...' : 'Update Structure'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default EditSalaryStructure;
