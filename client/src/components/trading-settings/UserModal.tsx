import { X } from 'lucide-react';
import type { Code } from '../../types/trading-settings';

interface UserForm {
	name: string;
	userId: string;
	employeeName: string;
	clientCode: string;
}

interface UserModalProps {
	form: UserForm;
	editingId: string | null;
	employees: string[];
	codes: Code[];
	onFormChange: (field: keyof UserForm, value: string) => void;
	onSave: () => void;
	onClose: () => void;
}

const UserModal = ({
	form,
	editingId,
	employees,
	codes,
	onFormChange,
	onSave,
	onClose,
}: UserModalProps) => {
	return (
		<div className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'>
			<div
				className='bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white'>
					<h2 className='text-lg font-bold text-black'>
						{editingId ? 'Edit User' : 'Add New User'}
					</h2>
					<button
						onClick={onClose}
						className='p-1 hover:bg-gray-200 rounded transition-colors'
					>
						<X className='w-5 h-5 text-gray-600' />
					</button>
				</div>

				<div className='p-4 space-y-4'>
					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							User Name <span className='text-red-500'>*</span>
						</label>
						<input
							type='text'
							value={form.name}
							onChange={(e) => onFormChange('name', e.target.value)}
							placeholder='e.g., User 1, User 2'
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						/>
					</div>

					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							User ID <span className='text-red-500'>*</span>
						</label>
						<input
							type='text'
							value={form.userId}
							onChange={(e) => onFormChange('userId', e.target.value)}
							placeholder='e.g., UID-001'
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						/>
					</div>

					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							Select Employee <span className='text-red-500'>*</span>
						</label>
						<select
							value={form.employeeName}
							onChange={(e) =>
								onFormChange('employeeName', e.target.value)
							}
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						>
							<option value=''>Choose an employee...</option>
							{employees.map((emp) => (
								<option key={emp} value={emp}>
									{emp}
								</option>
							))}
						</select>
					</div>

					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							Select Client Code
						</label>
						<select
							value={form.clientCode}
							onChange={(e) =>
								onFormChange('clientCode', e.target.value)
							}
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						>
							<option value=''>Choose a client code...</option>
							{codes.map((code) => (
								<option key={code.id} value={code.code}>
									{code.code}
								</option>
							))}
						</select>
					</div>
				</div>

				<div className='flex items-center gap-3 p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0'>
					<button
						onClick={onClose}
						className='px-4 py-2 text-sm font-semibold text-black bg-white border border-gray-300 hover:bg-gray-100 rounded transition-colors'
					>
						Cancel
					</button>
					<button
						onClick={onSave}
						className='flex-1 px-4 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
					>
						{editingId ? 'Update User' : 'Add User'}
					</button>
				</div>
			</div>
		</div>
	);
};

export default UserModal;
