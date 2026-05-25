import { X } from 'lucide-react';

interface StrategyTypeModalProps {
	value: string;
	editingId: string | null;
	onChange: (value: string) => void;
	onSave: () => void;
	onClose: () => void;
}

const StrategyTypeModal = ({
	value,
	editingId,
	onChange,
	onSave,
	onClose,
}: StrategyTypeModalProps) => {
	return (
		<div className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'>
			<div
				className='bg-white rounded-lg shadow-xl max-w-md w-full'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<h2 className='text-lg font-bold text-black'>
						{editingId ? 'Edit Strategy Type' : 'Add New Strategy Type'}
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
							Strategy Type Name <span className='text-red-500'>*</span>
						</label>
						<input
							type='text'
							value={value}
							onChange={(e) => onChange(e.target.value)}
							placeholder='e.g., Intraday'
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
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
						{editingId ? 'Update' : 'Add'} Strategy Type
					</button>
				</div>
			</div>
		</div>
	);
};

export default StrategyTypeModal;
