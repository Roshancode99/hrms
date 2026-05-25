import { X } from 'lucide-react';
import type { Broker } from '../types/trading-settings';

interface BrokerPreviewModalProps {
	broker: Broker;
	onClose: () => void;
}

const BrokerPreviewModal = ({ broker, onClose }: BrokerPreviewModalProps) => {
	return (
		<div
			className='fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4'
			onClick={onClose}
		>
			<div
				className='bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white'>
					<h2 className='text-lg font-bold text-black'>
						Broker Details - {broker.name}
					</h2>
					<button
						onClick={onClose}
						className='p-1 hover:bg-gray-200 rounded transition-colors'
					>
						<X className='w-5 h-5 text-gray-600' />
					</button>
				</div>

				<div className='p-4 space-y-4'>
					<div className='pb-3 border-b border-gray-200'>
						<h3 className='text-sm font-bold text-black mb-3'>
							Basic Information
						</h3>
						<div className='space-y-3'>
							<div className='bg-gray-50 p-3 rounded-lg'>
								<label className='block text-xs font-semibold text-gray-600 mb-1'>
									Broker Name
								</label>
								<div className='text-sm font-medium text-black'>
									{broker.name}
								</div>
							</div>

							{broker.margin_rate && (
								<div className='bg-gray-50 p-3 rounded-lg'>
									<label className='block text-xs font-semibold text-gray-600 mb-1'>
										Margin Rate (%)
									</label>
									<div className='text-sm font-medium text-black'>
										{(
											(typeof broker.margin_rate === 'string'
												? parseFloat(broker.margin_rate)
												: broker.margin_rate) * 100
										).toFixed(2)}
										%
									</div>
								</div>
							)}

							{broker.interest_rate && (
								<div className='bg-gray-50 p-3 rounded-lg'>
									<label className='block text-xs font-semibold text-gray-600 mb-1'>
										Interest Rate (%)
									</label>
									<div className='text-sm font-medium text-black'>
										{(
											(typeof broker.interest_rate === 'string'
												? parseFloat(broker.interest_rate)
												: broker.interest_rate) * 100
										).toFixed(2)}
										%
									</div>
								</div>
							)}
						</div>
					</div>

					<div className='pb-3 border-b border-gray-200'>
						<h3 className='text-sm font-bold text-black mb-3'>
							Costs & Settings
						</h3>
						<div className='space-y-3'>
							{broker.line_charge && (
								<div className='bg-gray-50 p-3 rounded-lg'>
									<label className='block text-xs font-semibold text-gray-600 mb-1'>
										Line Charge (₹)
									</label>
									<div className='text-sm font-medium text-black'>
										₹{broker.line_charge.toLocaleString()}
									</div>
								</div>
							)}

							{broker.card_cost && (
								<div className='bg-gray-50 p-3 rounded-lg'>
									<label className='block text-xs font-semibold text-gray-600 mb-1'>
										Card Cost (₹)
									</label>
									<div className='text-sm font-medium text-black'>
										₹{broker.card_cost.toLocaleString()}
									</div>
								</div>
							)}

							{broker.server_cost_default && (
								<div className='bg-gray-50 p-3 rounded-lg'>
									<label className='block text-xs font-semibold text-gray-600 mb-1'>
										Server Cost (₹)
									</label>
									<div className='text-sm font-medium text-black'>
										₹{broker.server_cost_default.toLocaleString()}
									</div>
								</div>
							)}

							{broker.settings && (
								<>
									{broker.settings.timezone && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Timezone
											</label>
											<div className='text-sm font-medium text-black'>
												{broker.settings.timezone}
											</div>
										</div>
									)}
									{broker.settings.currency && (
										<div className='bg-gray-50 p-3 rounded-lg'>
											<label className='block text-xs font-semibold text-gray-600 mb-1'>
												Currency
											</label>
											<div className='text-sm font-medium text-black'>
												{broker.settings.currency}
											</div>
										</div>
									)}
								</>
							)}
						</div>
					</div>
				</div>

				<div className='flex items-center justify-end gap-3 p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0'>
					<button
						onClick={onClose}
						className='px-4 py-2 text-sm font-semibold text-white bg-black hover:bg-gray-800 rounded transition-colors'
					>
						Close
					</button>
				</div>
			</div>
		</div>
	);
};

export default BrokerPreviewModal;
