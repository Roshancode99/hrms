import { X } from 'lucide-react';

interface TagForm {
	value: string;
	color: string;
}

interface TagModalProps {
	form: TagForm;
	editingId: string | null;
	onFormChange: (field: keyof TagForm, value: string) => void;
	onSave: () => void;
	onClose: () => void;
}

const TagModal = ({
	form,
	editingId,
	onFormChange,
	onSave,
	onClose,
}: TagModalProps) => {
	return (
		<div className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'>
			<div
				className='bg-white rounded-lg shadow-xl max-w-md w-full'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<h2 className='text-lg font-bold text-black'>
						{editingId ? 'Edit Tag' : 'Add New Tag'}
					</h2>
					<button
						onClick={onClose}
						className='p-1 hover:bg-gray-200 rounded'
					>
						<X className='w-5 h-5 text-gray-600' />
					</button>
				</div>
				<div className='p-4 space-y-4'>
					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							Tag Name <span className='text-red-500'>*</span>
						</label>
						<input
							type='text'
							value={form.value}
							onChange={(e) => onFormChange('value', e.target.value)}
							placeholder=''
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						/>
					</div>
					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							Color
						</label>
						<input
							type='color'
							value={form.color}
							onChange={(e) => onFormChange('color', e.target.value)}
							className='w-full h-8 border border-gray-300 rounded cursor-pointer'
						/>
					</div>
				</div>
				<div className='flex items-center gap-3 p-4 border-t border-gray-200 bg-gray-50'>
					<button
						onClick={onClose}
						className='px-4 py-2 text-sm font-semibold text-black bg-white border border-gray-300 hover:bg-gray-100 rounded'
					>
						Cancel
					</button>
					<button
						onClick={onSave}
						className='flex-1 px-4 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded'
					>
						{editingId ? 'Update' : 'Add'} Tag
					</button>
				</div>
			</div>
		</div>
	);
};

export default TagModal;
