import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';
import api from '../services/api';
import {
	Calendar,
	Clock,
	FileText,
	CheckCircle,
	Loader,
	Flag,
	ChevronRight,
	AlertCircle,
	List,
} from 'lucide-react';

interface Task {
	id: string;
	title: string;
	description: string;
	priority: string;
	status: string;
	createdAt: string;
	dueDate?: string;
	project?: string;
}

const priorityColors = {
	High: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
	Medium:
		'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
	Low: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
	Default: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
};

const statusIcons = {
	Completed: <CheckCircle className='w-4 h-4 text-green-500' />,
	'In Progress': <Loader className='w-4 h-4 text-blue-500 animate-spin' />,
	Pending: <Clock className='w-4 h-4 text-yellow-500' />,
};

const EmployeeDashboard = () => {
	const user = useSelector((state: AppRootState) => state.auth.user);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [loading, setLoading] = useState(true);
	const [activeTab, setActiveTab] = useState<
		'pending' | 'in-progress' | 'completed'
	>('pending');
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchTasks = async () => {
			try {
				const response = await api.get('/tasks');
				const tasksData = response.data || [];
				setTasks(tasksData);
				setError(null);
			} catch (err) {
				setError('Failed to fetch tasks. Please try again later.');
				console.error('Failed to fetch tasks:', err);
			} finally {
				setLoading(false);
			}
		};

		if (user?.role === 'Employee' || user?.role === 'teamLead') {
			fetchTasks();
		}
	}, [user]);

	const filteredTasks = () => {
		switch (activeTab) {
			case 'pending':
				return tasks.filter((t) => t.status === 'Pending');
			case 'in-progress':
				return tasks.filter((t) => t.status === 'In Progress');
			case 'completed':
				return tasks.filter((t) => t.status === 'Completed');
			default:
				return tasks;
		}
	};

	const getPriorityColor = (priority: string) => {
		return (
			priorityColors[priority as keyof typeof priorityColors] ||
			priorityColors.Default
		);
	};

	const getStatusIcon = (status: string) => {
		return statusIcons[status as keyof typeof statusIcons] || null;
	};

	if (loading && tasks.length === 0) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Loader className='w-8 h-8 animate-spin text-blue-500' />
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
		<div className='max-w-7xl mx-auto p-4 sm:p-6'>
			{/* Header */}
			<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4'>
				<div className='flex items-center space-x-3'>
					<List className='w-6 h-6 text-blue-500' />
					<h1 className='text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100'>
						Employee Dashboard
					</h1>
				</div>
			</div>

			{/* Stats Cards */}
			<div className='grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8'>
				<div className='bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-sm text-gray-500 dark:text-gray-400'>
								Pending Tasks
							</p>
							<h3 className='text-2xl font-bold mt-1'>
								{tasks.filter((t) => t.status === 'Pending').length}
							</h3>
						</div>
						<div className='p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg'>
							<Clock className='w-6 h-6 text-yellow-600 dark:text-yellow-400' />
						</div>
					</div>
				</div>

				<div className='bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-sm text-gray-500 dark:text-gray-400'>
								In Progress
							</p>
							<h3 className='text-2xl font-bold mt-1'>
								{tasks.filter((t) => t.status === 'In Progress').length}
							</h3>
						</div>
						<div className='p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg'>
							<Loader className='w-6 h-6 text-blue-600 dark:text-blue-400 animate-spin' />
						</div>
					</div>
				</div>

				<div className='bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-sm text-gray-500 dark:text-gray-400'>
								Completed
							</p>
							<h3 className='text-2xl font-bold mt-1'>
								{tasks.filter((t) => t.status === 'Completed').length}
							</h3>
						</div>
						<div className='p-3 bg-green-100 dark:bg-green-900/30 rounded-lg'>
							<CheckCircle className='w-6 h-6 text-green-600 dark:text-green-400' />
						</div>
					</div>
				</div>
			</div>

			<div
				style={{ marginBottom: '1rem' }}
				className='mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5'
			>
				<div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5'>
					<div className='flex items-center space-x-3 mb-3'>
						<div className='p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg'>
							<Calendar className='w-5 h-5 text-blue-600 dark:text-blue-400' />
						</div>
						<h3 className='font-medium'>Apply for Leave</h3>
					</div>
					<p className='text-sm text-gray-500 dark:text-gray-400'>
						Submit new leave requests
					</p>
				</div>

				<div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5'>
					<div className='flex items-center space-x-3 mb-3'>
						<div className='p-2 bg-green-100 dark:bg-green-900/30 rounded-lg'>
							<Clock className='w-5 h-5 text-green-600 dark:text-green-400' />
						</div>
						<h3 className='font-medium'>Punch In/Out</h3>
					</div>
					<p className='text-sm text-gray-500 dark:text-gray-400'>
						Record your attendance
					</p>
				</div>

				<div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5'>
					<div className='flex items-center space-x-3 mb-3'>
						<div className='p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg'>
							<FileText className='w-5 h-5 text-purple-600 dark:text-purple-400' />
						</div>
						<h3 className='font-medium'>Submit Report</h3>
					</div>
					<p className='text-sm text-gray-500 dark:text-gray-400'>
						Daily work reports
					</p>
				</div>
			</div>

			{/* Main Content */}
			<div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6'>
				<div className='flex items-center justify-between mb-6'>
					<h2 className='text-xl font-semibold'>My Tasks</h2>
					<div className='flex space-x-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg'>
						<button
							onClick={() => setActiveTab('pending')}
							className={`px-3 py-1 text-sm rounded-md ${
								activeTab === 'pending'
									? 'bg-white dark:bg-gray-600 shadow'
									: ''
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
								activeTab === 'completed'
									? 'bg-white dark:bg-gray-600 shadow'
									: ''
							}`}
						>
							Completed
						</button>
					</div>
				</div>

				{loading ? (
					<div className='flex justify-center items-center h-40'>
						<Loader className='w-8 h-8 animate-spin text-gray-400' />
					</div>
				) : filteredTasks().length > 0 ? (
					<div className='space-y-4'>
						{filteredTasks().map((task) => (
							<div
								key={task.id}
								className='p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600'
							>
								<div className='flex justify-between items-start'>
									<div className='flex-1 min-w-0'>
										<h3 className='font-medium text-gray-900 dark:text-white'>
											{task.title || 'Untitled Task'}
										</h3>
										{task.description && (
											<p className='text-sm text-gray-600 dark:text-gray-300 mt-1'>
												{task.description}
											</p>
										)}
										<div className='flex flex-wrap gap-2 mt-3'>
											<span
												className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(
													task.priority
												)} flex items-center`}
											>
												<Flag className='w-3 h-3 mr-1' />
												{task.priority}
											</span>
											<span className='px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300 flex items-center'>
												{getStatusIcon(task.status)}
												{task.status}
											</span>
											{task.dueDate && (
												<span className='px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'>
													Due: {new Date(task.dueDate).toLocaleDateString()}
												</span>
											)}
										</div>
									</div>
									<ChevronRight className='w-5 h-5 text-gray-400' />
								</div>
							</div>
						))}
					</div>
				) : (
					<div className='text-center py-10'>
						<div className='mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4'>
							<CheckCircle className='w-10 h-10 text-gray-400' />
						</div>
						<h3 className='text-lg font-medium text-gray-900 dark:text-white'>
							No tasks found
						</h3>
						<p className='text-gray-500 dark:text-gray-400 mt-1'>
							{activeTab === 'pending'
								? "You don't have any pending tasks right now."
								: activeTab === 'in-progress'
								? "You don't have any tasks in progress."
								: 'No completed tasks to display.'}
						</p>
					</div>
				)}
			</div>

			{/* Quick Actions */}
		</div>
	);
};

export default EmployeeDashboard;
