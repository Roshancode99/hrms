import { X } from 'lucide-react';
import type { Exchange, ServerEntry } from '../../types/trading-settings';

interface CodeForm {
	code: string;
	server: string;
}

interface CodeModalProps {
	form: CodeForm;
	editingId: string | null;
	servers: ServerEntry[];
	exchanges: Exchange[];
	onFormChange: (field: keyof CodeForm, value: string) => void;
	onSave: () => void;
	onClose: () => void;
}

const CodeModal = ({
	form,
	editingId,
	servers,
	exchanges,
	onFormChange,
	onSave,
	onClose,
}: CodeModalProps) => {
	return (
		<div className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'>
			<div
				className='bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white'>
					<h2 className='text-lg font-bold text-black'>
						{editingId ? 'Edit Client Code' : 'Add New Client Code'}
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
							Code <span className='text-red-500'>*</span>
						</label>
						<input
							type='text'
							value={form.code}
							onChange={(e) => onFormChange('code', e.target.value)}
							placeholder='e.g., 192.168.1.50'
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						/>
					</div>

					<div>
						<label className='block text-xs font-semibold text-black mb-1.5'>
							Select Server
						</label>
						<select
							value={form.server}
							onChange={(e) => onFormChange('server', e.target.value)}
							className='w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black text-sm'
						>
							<option value=''>Choose a server...</option>
							{servers.map((server) => {
								const exchange = exchanges.find(
									(e) => e.id === server.exchange_id.toString()
								);
								return (
									<option
										key={server.server_id}
										value={server.server_id.toString()}
									>
										{server.server_name} {exchange && `(${exchange.name})`}
									</option>
								);
							})}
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
						{editingId ? 'Update Client Code' : 'Add Client Code'}
					</button>
				</div>
			</div>
		</div>
	);
};

export default CodeModal;
