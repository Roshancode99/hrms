import { Plus, Loader } from 'lucide-react';

interface SettingsSectionCardProps {
	title: string;
	icon: React.ComponentType<{ className?: string }>;
	count: number;
	addButtonLabel: string;
	onAdd: () => void;
	isLoading?: boolean;
	error?: string | null;
	loadingLabel?: string;
	children: React.ReactNode;
}

const SettingsSectionCard = ({
	title,
	icon: Icon,
	count,
	addButtonLabel,
	onAdd,
	isLoading = false,
	error = null,
	loadingLabel = 'Loading...',
	children,
}: SettingsSectionCardProps) => {
	return (
		<div className='bg-white rounded border border-gray-200 overflow-hidden'>
			<div className='p-3 border-b border-gray-200 bg-gray-50'>
				<div className='flex items-center gap-2'>
					<div className='p-1 bg-black rounded'>
						<Icon className='w-3 h-3 text-white' />
					</div>
					<h3 className='text-sm font-bold text-black'>{title}</h3>
					<span className='ml-auto text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded'>
						{count}
					</span>
				</div>
			</div>

			<div className='p-3 border-b border-gray-200 bg-gray-50'>
				<button
					onClick={onAdd}
					disabled={isLoading}
					className='w-full px-3 py-2 text-xs font-semibold text-white bg-black hover:bg-gray-800 disabled:bg-gray-400 rounded transition-colors flex items-center justify-center gap-1'
				>
					<Plus className='w-3 h-3' />
					{addButtonLabel}
				</button>
			</div>

			<div className='p-2 space-y-1.5 max-h-96 overflow-y-auto'>
				{isLoading ? (
					<div className='flex items-center justify-center py-6 text-gray-500 gap-2'>
						<Loader className='w-4 h-4 animate-spin' />
						<span className='text-xs'>{loadingLabel}</span>
					</div>
				) : error ? (
					<div className='p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600'>
						{error}
					</div>
				) : (
					children
				)}
			</div>
		</div>
	);
};

export default SettingsSectionCard;
