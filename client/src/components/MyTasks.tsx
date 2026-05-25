import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';
import api from '../services/api';
import {
	CheckCircle,
	Clock,
	AlertCircle,
	// ChevronDown,
	// ChevronUp,
	Edit2,
	Filter,
	List,
	Loader2,
	Flag,
} from 'lucide-react';

interface Task {
	id: string;
	title: string;
	description: string;
	priority: 'Low' | 'Medium' | 'High';
	status: 'Pending' | 'In Progress' | 'Completed';
	estimatedTimeToComplete?: string;
	acknowledgmentNotes?: string;
	createdAt: string;
	dueDate?: string;
}

const priorityColors = {
	Low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
	Medium:
		'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
	High: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const statusIcons = {
	Pending: <Clock className='w-4 h-4 text-yellow-500' />,
	'In Progress': <Loader2 className='w-4 h-4 text-blue-500 animate-spin' />,
	Completed: <CheckCircle className='w-4 h-4 text-green-500' />,
};

const MyTasks = () => {
	const user = useSelector((state: AppRootState) => state.auth.user);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [expandedTask, setExpandedTask] = useState<string | null>(null);
	const [editingTask, setEditingTask] = useState<string | null>(null);
	const [status, setStatus] = useState<string>('');
	const [notes, setNotes] = useState<string>('');
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	// const [showCompleted, setShowCompleted] = useState(false);
	const [filterPriority, setFilterPriority] = useState<string>('All');
	const [activeTab, setActiveTab] = useState<
		'pending' | 'in-progress' | 'completed'
	>('pending');

	useEffect(() => {
		const fetchTasks = async () => {
			setIsLoading(true);
			try {
				const response = await api.get('/tasks');
				setTasks(response.data);
				setError(null);
			} catch (err) {
				setError('Failed to fetch tasks. Please try again later.');
				console.error(err);
			} finally {
				setIsLoading(false);
			}
		};

		if (user?.role === 'Employee' || user?.role === 'teamLead') {
			fetchTasks();
		}
	}, [user]);

	const handleStatusUpdate = async (taskId: string) => {
		setIsLoading(true);
		try {
			const response = await api.patch(`/tasks/${taskId}`, {
				status,
				acknowledgmentNotes: notes,
			});
			setTasks((prev) =>
				prev.map((t) => (t.id === taskId ? { ...t, ...response.data.task } : t))
			);
			setEditingTask(null);
			setStatus('');
			setNotes('');
			setError(null);
		} catch (err) {
			setError('Failed to update task. Please try again.');
			console.error(err);
		} finally {
			setIsLoading(false);
		}
	};

	const toggleTaskExpansion = (taskId: string) => {
		setExpandedTask(expandedTask === taskId ? null : taskId);
	};

	// Filter tasks based on active tab and priority
	const filteredTasks = tasks.filter((task) => {
		const statusMatch =
			(activeTab === 'pending' && task.status === 'Pending') ||
			(activeTab === 'in-progress' && task.status === 'In Progress') ||
			(activeTab === 'completed' && task.status === 'Completed');

		const priorityMatch =
			filterPriority === 'All' || task.priority === filterPriority;

		return statusMatch && priorityMatch;
	});

	if (isLoading && tasks.length === 0) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Loader2 className='w-8 h-8 animate-spin text-blue-500' />
			</div>
		);
	}

	if (error) {
		return (
			<div className='max-w-7xl mx-auto p-6'>
				<div className='bg-red-50 border-l-4 border-red-500 p-4'>
					<div className='flex items-center'>
						<AlertCircle className='w-5 h-5 text-red-500 mr-2' />
						<p className='text-red-700'>{error}</p>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className='max-w-4xl mx-auto p-4 sm:p-6'>
			<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4'>
				<div className='flex items-center space-x-3'>
					<List className='w-6 h-6 text-blue-500' />
					<h2 className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
						My Tasks
					</h2>
					<span className='hidden sm:inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'>
						{tasks.filter((t) => t.status === 'Pending').length} pending
					</span>
				</div>

				<div className='flex items-center space-x-2'>
					<div className='relative'>
						<div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
							<Filter className='h-4 w-4 text-gray-400' />
						</div>
						<select
							value={filterPriority}
							onChange={(e) => setFilterPriority(e.target.value)}
							className='pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white'
						>
							<option value='All'>All Priorities</option>
							<option value='Low'>Low</option>
							<option value='Medium'>Medium</option>
							<option value='High'>High</option>
						</select>
					</div>
				</div>
			</div>

			{/* Status Tabs */}
			<div className='flex space-x-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg mb-6'>
				<button
					onClick={() => setActiveTab('pending')}
					className={`px-3 py-1 text-sm rounded-md ${
						activeTab === 'pending' ? 'bg-white dark:bg-gray-600 shadow' : ''
					}`}
				>
					Pending
				</button>
				<button
					onClick={() => setActiveTab('in-progress')}
					className={`px-3 py-1 text-sm rounded-md ${
						activeTab === 'in-progress'
							? 'bg-white dark:bg-gray-600 shadow'
							: ''
					}`}
				>
					In Progress
				</button>
				<button
					onClick={() => setActiveTab('completed')}
					className={`px-3 py-1 text-sm rounded-md ${
						activeTab === 'completed' ? 'bg-white dark:bg-gray-600 shadow' : ''
					}`}
				>
					Completed
				</button>
			</div>

			{filteredTasks.length === 0 ? (
				<div className='text-center py-12'>
					<div className='mx-auto h-24 w-24 text-gray-400'>
						<CheckCircle className='w-full h-full' />
					</div>
					<h3 className='mt-2 text-lg font-medium text-gray-900 dark:text-white'>
						No tasks found
					</h3>
					<p className='mt-1 text-gray-500 dark:text-gray-400'>
						{activeTab === 'pending'
							? "You don't have any pending tasks"
							: activeTab === 'in-progress'
							? "You don't have any tasks in progress"
							: "You don't have any completed tasks"}
					</p>
				</div>
			) : (
				<div className='space-y-4'>
					{filteredTasks.map((task) => (
						<TaskCard
							key={task.id}
							task={task}
							expandedTask={expandedTask}
							editingTask={editingTask}
							status={status}
							notes={notes}
							isLoading={isLoading}
							onToggleExpand={toggleTaskExpansion}
							onEditClick={() => {
								setEditingTask(task.id);
								setStatus(task.status);
								setNotes(task.acknowledgmentNotes || '');
							}}
							onStatusChange={setStatus}
							onNotesChange={setNotes}
							onCancelEdit={() => {
								setEditingTask(null);
								setStatus('');
								setNotes('');
							}}
							onSave={() => handleStatusUpdate(task.id)}
							isCompleted={task.status === 'Completed'}
						/>
					))}
				</div>
			)}
		</div>
	);
};

const TaskCard = ({
	task,
	expandedTask,
	editingTask,
	status,
	notes,
	isLoading,
	onToggleExpand,
	onEditClick,
	onStatusChange,
	onNotesChange,
	onCancelEdit,
	onSave,
	isCompleted = false,
}: {
	task: Task;
	expandedTask: string | null;
	editingTask: string | null;
	status: string;
	notes: string;
	isLoading: boolean;
	onToggleExpand: (id: string) => void;
	onEditClick: () => void;
	onStatusChange: (status: string) => void;
	onNotesChange: (notes: string) => void;
	onCancelEdit: () => void;
	onSave: () => void;
	isCompleted?: boolean;
}) => {
	return (
		<div
			className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border ${
				isCompleted
					? 'border-green-100 dark:border-green-900'
					: 'border-gray-200 dark:border-gray-700'
			} overflow-hidden`}
		>
			<div
				className='p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
				onClick={() => onToggleExpand(task.id)}
			>
				<div className='flex items-center justify-between'>
					<div className='flex items-center space-x-3'>
						<span
							className={`px-2 py-1 rounded-full text-xs font-medium ${
								priorityColors[task.priority]
							}`}
						>
							<div className='flex items-center space-x-1'>
								<Flag className='w-3 h-3' />
								<span>{task.priority}</span>
							</div>
						</span>
						<span className='text-sm text-gray-500 dark:text-gray-400'>
							{new Date(task.createdAt).toLocaleDateString('en-US', {
								month: 'short',
								day: 'numeric',
							})}
						</span>
					</div>
					<div className='flex items-center space-x-2'>
						<span className='text-sm text-gray-500 dark:text-gray-400 flex items-center'>
							{statusIcons[task.status as keyof typeof statusIcons]}
							<span className='ml-1'>{task.status}</span>
						</span>
						{!isCompleted && (
							<button
								onClick={(e) => {
									e.stopPropagation();
									onEditClick();
								}}
								className='p-1 rounded-full text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-gray-600'
							>
								<Edit2 className='w-5 h-5' />
							</button>
						)}
					</div>
				</div>
				<h3 className='mt-2 text-gray-800 dark:text-gray-200 font-medium'>
					{task.title || 'Untitled Task'}
				</h3>
				<p className='mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2'>
					{task.description}
				</p>
			</div>

			{(expandedTask === task.id || editingTask === task.id) && (
				<div className='border-t border-gray-200 dark:border-gray-700 p-4'>
					{editingTask === task.id ? (
						<div className='space-y-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Status
								</label>
								<select
									value={status}
									onChange={(e) => onStatusChange(e.target.value)}
									className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white'
								>
									<option value='Pending'>Pending</option>
									<option value='In Progress'>In Progress</option>
									<option value='Completed'>Completed</option>
								</select>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Notes
								</label>
								<textarea
									value={notes}
									onChange={(e) => onNotesChange(e.target.value)}
									rows={3}
									className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white'
									placeholder='Add any notes about this task...'
								/>
							</div>
							<div className='flex justify-end space-x-2'>
								<button
									onClick={onCancelEdit}
									className='px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white dark:border-gray-500'
								>
									Cancel
								</button>
								<button
									onClick={onSave}
									disabled={!status || isLoading}
									className='px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
								>
									{isLoading ? 'Saving...' : 'Save Changes'}
								</button>
							</div>
						</div>
					) : (
						<div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-sm'>
							{task.dueDate && (
								<div>
									<p className='text-gray-500 dark:text-gray-400'>Due Date</p>
									<p className='font-medium text-gray-900 dark:text-gray-200'>
										{new Date(task.dueDate).toLocaleDateString()}
									</p>
								</div>
							)}
							<div>
								<p className='text-gray-500 dark:text-gray-400'>
									Estimated Time
								</p>
								<p className='font-medium text-gray-900 dark:text-gray-200'>
									{task.estimatedTimeToComplete || 'Not specified'}
								</p>
							</div>
							<div className='md:col-span-2'>
								<p className='text-gray-500 dark:text-gray-400'>Notes</p>
								<p className='font-medium text-gray-900 dark:text-gray-200'>
									{task.acknowledgmentNotes || 'None'}
								</p>
							</div>
						</div>
					)}
				</div>
			)}
		</div>
	);
};

export default MyTasks;
