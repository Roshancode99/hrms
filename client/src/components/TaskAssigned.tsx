import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';
import api from '../services/api';
import {
	Edit,
	Plus,
	Trash2,
	ChevronDown,
	ChevronUp,
	Save,
	X,
	Clock,
	AlertCircle,
	CheckCircle,
	Loader2,
} from 'lucide-react';

interface Task {
	id: string;
	employeeId: string;
	employee: { email: string; name: string };
	priority: string;
	description: string;
	status: string;
	estimatedTimeToComplete?: string;
	acknowledgmentNotes?: string;
	createdAt: string;
	assignedBy?: string;
}

const TaskAssigned = () => {
	const user = useSelector((state: AppRootState) => state.auth.user);
	const [employees, setEmployees] = useState<
		{
			id: string;
			name: string;
			email: string;
			position: string | null;
			tasks: Task[];
		}[]
	>([]);
	const [expandedEmployee, setExpandedEmployee] = useState<string | null>(null);
	const [editingTask, setEditingTask] = useState<{
		id: string;
		data: Partial<Task>;
	} | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		const fetchData = async () => {
			if (user?.role === 'Employee') return;

			try {
				setLoading(true);
				const [tasksResponse, employeesResponse] = await Promise.all([
					api.get('/tasks/admin'),
					api.get('/employees'),
				]);

				const tasks = Array.isArray(tasksResponse.data)
					? tasksResponse.data
					: [];
				const allEmployees = Array.isArray(employeesResponse.data.employees)
					? employeesResponse.data.employees
					: employeesResponse.data || [];

				const filteredEmployees =
					user?.role === 'teamLead'
						? allEmployees.filter(
								(emp: any) =>
									emp.role !== 'Admin' && user?.teamIds?.includes(emp.id)
						  )
						: allEmployees.filter((emp: any) => emp.role !== 'Admin');

				const employeeMap = filteredEmployees
					.map((emp: any) => ({
						id: emp.id,
						name: emp.name,
						email: emp.email,
						position: emp.position,
						tasks: tasks
							.filter((task: Task) => task.employeeId === emp.id)
							.map((task: Task) => ({
								...task,
								assignedBy: task.assignedBy,
							}))
							.sort((a: Task, b: Task) => {
								if (a.status === 'Pending' && b.status !== 'Pending') return -1;
								if (a.status !== 'Pending' && b.status === 'Pending') return 1;
								return 0;
							}),
					}))
					.sort((a: any, b: any) => {
						const aPending = a.tasks.filter(
							(t: any) => t.status === 'Pending'
						).length;
						const bPending = b.tasks.filter(
							(t: any) => t.status === 'Pending'
						).length;
						return bPending - aPending;
					});

				setEmployees(employeeMap);
				setError(null);
			} catch (err: any) {
				setError(`Failed to fetch data: ${err.message || err}`);
				console.error('Fetch error:', err);
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, [user]);

	const handleEdit = (task: Task) => {
		setEditingTask({
			id: task.id,
			data: {
				priority: task.priority,
				description: task.description,
				status: task.status,
				estimatedTimeToComplete: task.estimatedTimeToComplete,
				acknowledgmentNotes: task.acknowledgmentNotes,
			},
		});
	};

	const handleChange = (
		e: React.ChangeEvent<
			HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
		>
	) => {
		const { name, value } = e.target;
		setEditingTask((prev) =>
			prev ? { ...prev, data: { ...prev.data, [name]: value } } : null
		);
	};

	const handleSave = async (taskId: string) => {
		if (!editingTask) return;

		setSaving(true);
		try {
			const response = await api.patch(`/tasks/${taskId}`, editingTask.data);
			setEmployees((prev) =>
				prev.map((emp) => ({
					...emp,
					tasks: emp.tasks.map((t) =>
						t.id === taskId ? { ...t, ...response.data.task } : t
					),
				}))
			);
			setEditingTask(null);
			setError(null);
		} catch (err) {
			setError('Failed to update task');
			console.error(err);
		} finally {
			setSaving(false);
		}
	};

	const handleCancelEdit = () => {
		setEditingTask(null);
	};

	const handleDelete = async (taskId: string) => {
		if (window.confirm('Are you sure you want to delete this task?')) {
			try {
				await api.delete(`/tasks/${taskId}`);
				setEmployees((prev) =>
					prev.map((emp) => ({
						...emp,
						tasks: emp.tasks.filter((t) => t.id !== taskId),
					}))
				);
				setError(null);
			} catch (err) {
				setError('Failed to delete task');
				console.error(err);
			}
		}
	};

	const handleAddTask = (employeeId: string) => {
		console.log('Add task for employee:', employeeId);
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case 'High':
				return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
			case 'Medium':
				return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
			case 'Low':
				return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
			case 'Critical':
				return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
			default:
				return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'Completed':
				return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
			case 'In Progress':
				return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
			case 'Pending':
				return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
			case 'Blocked':
				return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
			default:
				return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case 'Completed':
				return <CheckCircle className='w-4 h-4 mr-1' />;
			case 'In Progress':
				return <Loader2 className='w-4 h-4 mr-1 animate-spin' />;
			case 'Pending':
				return <Clock className='w-4 h-4 mr-1' />;
			case 'Blocked':
				return <AlertCircle className='w-4 h-4 mr-1' />;
			default:
				return null;
		}
	};

	if (loading) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Loader2 className='w-12 h-12 text-blue-500 animate-spin' />
			</div>
		);
	}

	if (error) {
		return (
			<div className='bg-red-50 border-l-4 border-red-500 p-4 rounded'>
				<div className='flex items-center'>
					<X className='h-5 w-5 text-red-500 mr-3' />
					<p className='text-red-700'>{error}</p>
				</div>
			</div>
		);
	}

	if (employees.length === 0) {
		return (
			<div className='text-center py-12'>
				<div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800'>
					<svg
						className='h-5 w-5 text-gray-400 dark:text-gray-500'
						xmlns='http://www.w3.org/2000/svg'
						viewBox='0 0 20 20'
						fill='currentColor'
					>
						<path
							fillRule='evenodd'
							d='M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z'
							clipRule='evenodd'
						/>
					</svg>
				</div>
				<h3 className='text-lg font-medium text-gray-900 dark:text-gray-100 mb-1'>
					No employees found
				</h3>
				<p className='text-gray-500 dark:text-gray-400'>
					Create employees to start assigning tasks
				</p>
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto p-4 sm:p-6'>
			<div className='flex justify-between items-center mb-6'>
				<h2 className='text-2xl font-bold text-gray-800 dark:text-gray-100'>
					Assigned Tasks
				</h2>
				<div className='flex items-center gap-2'>
					<span className='text-sm text-gray-500 dark:text-gray-400'>
						Total Pending:{' '}
						{employees.reduce(
							(acc, emp) =>
								acc + emp.tasks.filter((t) => t.status === 'Pending').length,
							0
						)}
					</span>
				</div>
			</div>

			<div className='space-y-4'>
				{employees.map((emp) => {
					const pendingCount = emp.tasks.filter(
						(t) => t.status === 'Pending'
					).length;
					return (
						<div
							key={emp.id}
							className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden'
						>
							<button
								onClick={() =>
									setExpandedEmployee(
										expandedEmployee === emp.id ? null : emp.id
									)
								}
								className='w-full text-left p-5 flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
							>
								<div className='flex items-center space-x-4'>
									<div className='relative'>
										<div className='h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center text-white font-medium'>
											{emp.name.charAt(0).toUpperCase()}
										</div>
										{pendingCount > 0 && (
											<span className='absolute -top-1 -right-1 bg-yellow-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center'>
												{pendingCount}
											</span>
										)}
									</div>
									<div>
										<h3 className='font-semibold text-gray-800 dark:text-gray-100'>
											{emp.name} ({emp.position || 'N/A'})
										</h3>
										<p className='text-sm text-gray-500 dark:text-gray-400'>
											{emp.email}
										</p>
									</div>
								</div>
								<div className='flex items-center'>
									<span className='bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full dark:bg-blue-900 dark:text-blue-200'>
										{emp.tasks.length}{' '}
										{emp.tasks.length === 1 ? 'task' : 'tasks'}
									</span>
									{expandedEmployee === emp.id ? (
										<ChevronUp className='w-5 h-5 ml-4 text-gray-500 dark:text-gray-400' />
									) : (
										<ChevronDown className='w-5 h-5 ml-4 text-gray-500 dark:text-gray-400' />
									)}
								</div>
							</button>

							{expandedEmployee === emp.id && (
								<div className='border-t border-gray-200 dark:border-gray-700 p-5'>
									<div className='flex justify-between items-center mb-4'>
										<h4 className='font-medium text-gray-700 dark:text-gray-300'>
											Assigned Tasks
										</h4>
										<button
											onClick={() => handleAddTask(emp.id)}
											className='inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
										>
											<Plus className='w-4 h-4 mr-1' /> Add Task
										</button>
									</div>

									{emp.tasks.length === 0 ? (
										<div className='text-center py-8'>
											<div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700'>
												<svg
													className='h-5 w-5 text-gray-400 dark:text-gray-500'
													xmlns='http://www.w3.org/2000/svg'
													viewBox='0 0 20 20'
													fill='currentColor'
												>
													<path
														fillRule='evenodd'
														d='M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z'
														clipRule='evenodd'
													/>
												</svg>
											</div>
											<p className='text-gray-500 dark:text-gray-400'>
												No tasks assigned yet
											</p>
										</div>
									) : (
										<div className='overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700'>
											<table className='min-w-full divide-y divide-gray-200 dark:divide-gray-700'>
												<thead className='bg-gray-50 dark:bg-gray-700'>
													<tr>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Priority
														</th>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Description
														</th>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Status
														</th>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Notes
														</th>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Created
														</th>
														<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Assigned By
														</th>
														<th className='px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider'>
															Actions
														</th>
													</tr>
												</thead>
												<tbody className='bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700'>
													{emp.tasks.map((task) => (
														<tr
															key={task.id}
															className={
																task.status === 'Pending'
																	? 'bg-yellow-50 dark:bg-yellow-900/10'
																	: 'hover:bg-gray-50 dark:hover:bg-gray-750'
															}
														>
															<td className='px-6 py-4 whitespace-nowrap'>
																{editingTask?.id === task.id ? (
																	<select
																		name='priority'
																		value={editingTask.data.priority || ''}
																		onChange={handleChange}
																		className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white'
																	>
																		<option value='Low'>Low</option>
																		<option value='Medium'>Medium</option>
																		<option value='High'>High</option>
																		<option value='Critical'>Critical</option>
																	</select>
																) : (
																	<span
																		className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPriorityColor(
																			task.priority
																		)}`}
																	>
																		{task.priority}
																	</span>
																)}
															</td>
															<td className='px-6 py-4'>
																{editingTask?.id === task.id ? (
																	<div className='space-y-2'>
																		<textarea
																			name='description'
																			value={editingTask.data.description || ''}
																			onChange={handleChange}
																			rows={3}
																			className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white'
																		/>
																		<div className='text-xs text-gray-500 dark:text-gray-400'>
																			{editingTask.data.description?.length ||
																				0}{' '}
																			characters
																		</div>
																	</div>
																) : (
																	<div className='text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap'>
																		{task.description}
																	</div>
																)}
															</td>
															<td className='px-6 py-4 whitespace-nowrap'>
																{editingTask?.id === task.id ? (
																	<select
																		name='status'
																		value={editingTask.data.status || ''}
																		onChange={handleChange}
																		className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white'
																	>
																		<option value='Pending'>Pending</option>
																		<option value='In Progress'>
																			In Progress
																		</option>
																		<option value='Completed'>Completed</option>
																		<option value='Blocked'>Blocked</option>
																	</select>
																) : (
																	<div className='flex items-center'>
																		<span
																			className={`px-2 inline-flex items-center text-xs leading-5 font-semibold rounded-full ${getStatusColor(
																				task.status
																			)}`}
																		>
																			{getStatusIcon(task.status)}
																			{task.status}
																		</span>
																	</div>
																)}
															</td>
															<td className='px-6 py-4'>
																{editingTask?.id === task.id ? (
																	<textarea
																		name='acknowledgmentNotes'
																		value={
																			editingTask.data.acknowledgmentNotes || ''
																		}
																		onChange={handleChange}
																		rows={2}
																		className='block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white'
																	/>
																) : (
																	<div className='text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap'>
																		{task.acknowledgmentNotes || '-'}
																	</div>
																)}
															</td>
															<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200'>
																{new Date(task.createdAt).toLocaleDateString(
																	'en-US',
																	{
																		year: 'numeric',
																		month: 'short',
																		day: 'numeric',
																	}
																)}
															</td>
															<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200'>
																{task.assignedBy || 'guru'}
															</td>
															<td className='px-6 py-4 whitespace-nowrap text-right text-sm font-medium'>
																{editingTask?.id === task.id ? (
																	<div className='flex space-x-2 justify-end'>
																		<button
																			onClick={() => handleSave(task.id)}
																			disabled={saving}
																			className='inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-70'
																		>
																			{saving ? (
																				<Loader2 className='w-4 h-4 mr-1 animate-spin' />
																			) : (
																				<Save className='w-4 h-4 mr-1' />
																			)}
																			Save
																		</button>
																		<button
																			onClick={handleCancelEdit}
																			disabled={saving}
																			className='inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600'
																		>
																			Cancel
																		</button>
																	</div>
																) : (
																	<div className='flex space-x-2 justify-end'>
																		<button
																			onClick={() => handleEdit(task)}
																			className='p-1.5 rounded-md text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30'
																			title='Edit'
																		>
																			<Edit className='w-5 h-5' />
																		</button>
																		<button
																			onClick={() => handleDelete(task.id)}
																			className='p-1.5 rounded-md text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30'
																			title='Delete'
																		>
																			<Trash2 className='w-5 h-5' />
																		</button>
																	</div>
																)}
															</td>
														</tr>
													))}
												</tbody>
											</table>
										</div>
									)}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
};

export default TaskAssigned;
