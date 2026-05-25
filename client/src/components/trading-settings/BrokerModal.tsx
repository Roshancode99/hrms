import { X, Server } from 'lucide-react';
// import type { Broker } from '../../types/trading-settings';

interface BrokerForm {
	name: string;
	margin_rate: string;
	interest_rate: string;
	line_charge: string;
	card_cost: string;
	server_cost_default: string;
}

interface BrokerModalProps {
	form: BrokerForm;
	editingId: number | null;
	onFormChange: (field: keyof BrokerForm, value: string) => void;
	onSave: () => void;
	onClose: () => void;
}

const BrokerModal = ({
	form,
	editingId,
	onFormChange,
	onSave,
	onClose,
}: BrokerModalProps) => {
	return (
		<div className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200'>
			<div
				className='bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white'>
					<div className='flex items-center gap-3'>
						<div className='p-2 bg-black rounded-lg'>
							<Server className='w-5 h-5 text-white' />
						</div>
						<div>
							<h2 className='text-xl font-bold text-gray-900'>
								{editingId ? 'Edit Broker' : 'Add New Broker'}
							</h2>
							<p className='text-xs text-gray-500 mt-0.5'>
								{editingId
									? 'Update broker information'
									: 'Create a new broker configuration'}
							</p>
						</div>
					</div>
					<button
						onClick={onClose}
						className='p-2 hover:bg-gray-100 rounded-lg transition-colors group'
						aria-label='Close'
					>
						<X className='w-5 h-5 text-gray-500 group-hover:text-gray-700' />
					</button>
				</div>

				<div className='flex-1 overflow-y-auto p-6 bg-gray-50'>
					<div className='space-y-6'>
						<div className='bg-white rounded-lg p-5 border border-gray-200 shadow-sm'>
							<h3 className='text-sm font-bold text-gray-900 mb-4 flex items-center gap-2'>
								<div className='w-1 h-4 bg-black rounded-full'></div>
								Basic Information
							</h3>
							<div className='space-y-4'>
								<div>
									<label className='block text-sm font-semibold text-gray-700 mb-2'>
										Broker Name <span className='text-red-500'>*</span>
									</label>
									<input
										type='text'
										value={form.name}
										onChange={(e) => onFormChange('name', e.target.value)}
										placeholder='Enter broker name (e.g., ABC Trading)'
										className='w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
									/>
								</div>

								<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
									<div>
										<label className='block text-sm font-semibold text-gray-700 mb-2'>
											Margin Rate (%) <span className='text-red-500'>*</span>
										</label>
										<div className='relative'>
											<input
												type='number'
												step='0.01'
												min='0'
												max='100'
												value={form.margin_rate}
												onChange={(e) =>
													onFormChange('margin_rate', e.target.value)
												}
												placeholder='0.00'
												className='w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
											/>
											<span className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm'>
												%
											</span>
										</div>
									</div>

									<div>
										<label className='block text-sm font-semibold text-gray-700 mb-2'>
											Interest Rate (%)
										</label>
										<div className='relative'>
											<input
												type='number'
												step='0.01'
												min='0'
												max='100'
												value={form.interest_rate}
												onChange={(e) =>
													onFormChange('interest_rate', e.target.value)
												}
												placeholder='0.00'
												className='w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
											/>
											<span className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm'>
												%
											</span>
										</div>
									</div>
								</div>
							</div>
						</div>

						<div className='bg-white rounded-lg p-5 border border-gray-200 shadow-sm'>
							<h3 className='text-sm font-bold text-gray-900 mb-4 flex items-center gap-2'>
								<div className='w-1 h-4 bg-black rounded-full'></div>
								Cost Configuration
							</h3>
							<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								<div>
									<label className='block text-sm font-semibold text-gray-700 mb-2'>
										Line Charge
									</label>
									<div className='relative'>
										<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm'>
											₹
										</span>
										<input
											type='number'
											step='0.01'
											min='0'
											value={form.line_charge}
											onChange={(e) =>
												onFormChange('line_charge', e.target.value)
											}
											placeholder='0.00'
											className='w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
										/>
									</div>
								</div>

								<div>
									<label className='block text-sm font-semibold text-gray-700 mb-2'>
										Card Cost
									</label>
									<div className='relative'>
										<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm'>
											₹
										</span>
										<input
											type='number'
											step='0.01'
											min='0'
											value={form.card_cost}
											onChange={(e) =>
												onFormChange('card_cost', e.target.value)
											}
											placeholder='0.00'
											className='w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
										/>
									</div>
								</div>

								<div>
									<label className='block text-sm font-semibold text-gray-700 mb-2'>
										Server Cost
									</label>
									<div className='relative'>
										<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm'>
											₹
										</span>
										<input
											type='number'
											step='0.01'
											min='0'
											value={form.server_cost_default}
											onChange={(e) =>
												onFormChange('server_cost_default', e.target.value)
											}
											placeholder='0.00'
											className='w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm transition-all placeholder:text-gray-400'
										/>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>

				<div className='flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-white'>
					<button
						onClick={onClose}
						className='px-5 py-2.5 text-sm font-semibold text-gray-700 bg-white border-2 border-gray-300 hover:bg-gray-50 hover:border-gray-400 rounded-lg transition-all duration-200'
					>
						Cancel
					</button>
					<button
						onClick={onSave}
						className='px-6 py-2.5 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg'
					>
						{editingId ? 'Update Broker' : 'Create Broker'}
					</button>
				</div>
			</div>
		</div>
	);
};

export default BrokerModal;
