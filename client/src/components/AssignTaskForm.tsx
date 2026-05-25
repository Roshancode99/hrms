import { useState, useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';
import api from '../services/api';
import {
	User,
	AlertCircle,
	CheckCircle,
	ArrowRight,
	Loader2,
	Search,
} from 'lucide-react';
import type { AppRootState } from '../redux/store';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/authSlice';

interface Employee {
	id: string;
	name: string;
	email: string;
	position: string;
}

const AssignTaskForm = () => {
	const dispatch = useDispatch();
	const user = useSelector((state: AppRootState) => state.auth.user);
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
	const [priority, setPriority] = useState<
		'Low' | 'Medium' | 'High' | 'Critical'
	>('Low');
	const [description, setDescription] = useState('');
	const [subject, setSubject] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [isFetchingEmployees, setIsFetchingEmployees] = useState(false);
	const [userData, setUserData] = useState<any>(null);

	const [searchQuery, setSearchQuery] = useState('');
	const [positionFilter, setPositionFilter] = useState<string>('');

	useEffect(() => {
		fetchEmployees();
		fetchUserData();
	}, []);

	const fetchEmployees = async () => {
		setIsFetchingEmployees(true);
		try {
			const response = await api.get('/employees');
			setEmployees(response.data.employees || []);
		} catch (error: any) {
			console.error('Error fetching employees:', error);
			if (error.response?.status === 401) {
				dispatch(logout());
			}
		} finally {
			setIsFetchingEmployees(false);
		}
	};

	const fetchUserData = async () => {
		try {
			const response = await api.get('/auth/me');
			setUserData(response.data);
		} catch (error: any) {
			console.error('Error fetching user data:', error);
			if (error.response?.status === 401) {
				dispatch(logout());
			}
		}
	};

	const filteredEmployees = useMemo(() => {
		return employees.filter((employee) => {
			const matchesSearch =
				employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
				employee.email.toLowerCase().includes(searchQuery.toLowerCase());
			const matchesPosition =
				!positionFilter || employee.position === positionFilter;
			return matchesSearch && matchesPosition;
		});
	}, [employees, searchQuery, positionFilter]);

	const uniquePositions = useMemo(() => {
		return Array.from(new Set(employees.map((emp) => emp.position))).sort();
	}, [employees]);

	const handleEmployeeToggle = (employeeId: string) => {
		setSelectedEmployeeIds((prev) =>
			prev.includes(employeeId)
				? prev.filter((id) => id !== employeeId)
				: [...prev, employeeId]
		);
	};

	const handleSelectAll = () => {
		if (selectedEmployeeIds.length === filteredEmployees.length) {
			setSelectedEmployeeIds([]);
		} else {
			setSelectedEmployeeIds(filteredEmployees.map((emp) => emp.id));
		}
	};

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		setSuccess(null);

		if (selectedEmployeeIds.length === 0) {
			setError('Please select at least one employee');
			return;
		}

		if (!subject.trim() || !description.trim()) {
			setError('Please fill in all required fields');
			return;
		}

		setIsLoading(true);

		try {
			const taskData = {
				subject,
				description,
				priority,
				assignedTo: selectedEmployeeIds,
				assignedBy: userData?.name || user?.name || 'Unknown',
			};

			await api.post('/tasks', taskData);
			setSuccess(
				`Task assigned successfully to ${selectedEmployeeIds.length} employee(s)`
			);

			setSubject('');
			setDescription('');
			setSelectedEmployeeIds([]);
			setPriority('Low');
		} catch (error: any) {
			console.error('Error assigning task:', error);
			setError(error.response?.data?.message || 'Failed to assign task');
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className='min-h-screen bg-gray-50 py-8'>
			<div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
				<div className='bg-white shadow-sm rounded-lg'>
					<div className='px-6 py-4 border-b border-gray-200'>
						<h1 className='text-2xl font-bold text-gray-900'>Assign Task</h1>
						<p className='mt-1 text-sm text-gray-600'>
							Create and assign tasks to team members
						</p>
					</div>

					<div className='p-6'>
						{error && (
							<div className='mb-6 p-4 bg-red-50 border border-red-200 rounded-md'>
								<div className='flex'>
									<AlertCircle className='h-5 w-5 text-red-400' />
									<div className='ml-3'>
										<h3 className='text-sm font-medium text-red-800'>Error</h3>
										<div className='mt-2 text-sm text-red-700'>{error}</div>
									</div>
								</div>
							</div>
						)}

						{success && (
							<div className='mb-6 p-4 bg-green-50 border border-green-200 rounded-md'>
								<div className='flex'>
									<CheckCircle className='h-5 w-5 text-green-400' />
									<div className='ml-3'>
										<h3 className='text-sm font-medium text-green-800'>
											Success
										</h3>
										<div className='mt-2 text-sm text-green-700'>{success}</div>
									</div>
								</div>
							</div>
						)}

						<form
							onSubmit={handleSubmit}
							className='space-y-6'
						>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
								<div>
									<label
										htmlFor='subject'
										className='block text-sm font-medium text-gray-700'
									>
										Task Subject *
									</label>
									<input
										type='text'
										id='subject'
										value={subject}
										onChange={(e) => setSubject(e.target.value)}
										required
										className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500'
										placeholder='Enter task subject'
									/>
								</div>

								<div>
									<label
										htmlFor='priority'
										className='block text-sm font-medium text-gray-700'
									>
										Priority *
									</label>
									<select
										id='priority'
										value={priority}
										onChange={(e) => setPriority(e.target.value as any)}
										className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500'
									>
										<option value='Low'>Low</option>
										<option value='Medium'>Medium</option>
										<option value='High'>High</option>
										<option value='Critical'>Critical</option>
									</select>
								</div>
							</div>

							<div>
								<label
									htmlFor='description'
									className='block text-sm font-medium text-gray-700'
								>
									Task Description *
								</label>
								<textarea
									id='description'
									value={description}
									onChange={(e) => setDescription(e.target.value)}
									required
									rows={4}
									className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500'
									placeholder='Enter detailed task description'
								/>
							</div>

							<div>
								<div className='flex items-center justify-between mb-4'>
									<label className='block text-sm font-medium text-gray-700'>
										Select Employees *
									</label>
									<button
										type='button'
										onClick={handleSelectAll}
										className='text-sm text-blue-600 hover:text-blue-800'
									>
										{selectedEmployeeIds.length === filteredEmployees.length
											? 'Deselect All'
											: 'Select All'}
									</button>
								</div>

								<div className='space-y-4'>
									<div className='flex flex-col sm:flex-row gap-4'>
										<div className='flex-1'>
											<div className='relative'>
												<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4' />
												<input
													type='text'
													placeholder='Search employees...'
													value={searchQuery}
													onChange={(e) => setSearchQuery(e.target.value)}
													className='w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
												/>
											</div>
										</div>
										<div className='sm:w-48'>
											<select
												value={positionFilter}
												onChange={(e) => setPositionFilter(e.target.value)}
												className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
											>
												<option value=''>All Positions</option>
												{uniquePositions.map((position) => (
													<option
														key={position}
														value={position}
													>
														{position}
													</option>
												))}
											</select>
										</div>
									</div>

									<div className='border border-gray-200 rounded-md max-h-64 overflow-y-auto'>
										{isFetchingEmployees ? (
											<div className='flex items-center justify-center py-8'>
												<Loader2 className='h-6 w-6 animate-spin text-blue-600' />
												<span className='ml-2 text-gray-600'>
													Loading employees...
												</span>
											</div>
										) : filteredEmployees.length === 0 ? (
											<div className='text-center py-8 text-gray-500'>
												No employees found
											</div>
										) : (
											<div className='divide-y divide-gray-200'>
												{filteredEmployees.map((employee) => (
													<label
														key={employee.id}
														className='flex items-center p-4 hover:bg-gray-50 cursor-pointer'
													>
														<input
															type='checkbox'
															checked={selectedEmployeeIds.includes(
																employee.id
															)}
															onChange={() => handleEmployeeToggle(employee.id)}
															className='h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded'
														/>
														<div className='ml-3 flex-1'>
															<div className='flex items-center'>
																<User className='h-5 w-5 text-gray-400 mr-2' />
																<div>
																	<p className='text-sm font-medium text-gray-900'>
																		{employee.name}
																	</p>
																	<p className='text-sm text-gray-500'>
																		{employee.email}
																	</p>
																	<p className='text-xs text-gray-400'>
																		{employee.position}
																	</p>
																</div>
															</div>
														</div>
													</label>
												))}
											</div>
										)}
									</div>
								</div>
							</div>

							<div className='flex items-center justify-between pt-6 border-t border-gray-200'>
								<div className='text-sm text-gray-600'>
									{selectedEmployeeIds.length} employee(s) selected
								</div>
								<div className='flex space-x-3'>
									<button
										type='button'
										onClick={() => {
											setSubject('');
											setDescription('');
											setSelectedEmployeeIds([]);
											setPriority('Low');
											setError(null);
											setSuccess(null);
										}}
										className='px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
									>
										Reset
									</button>
									<button
										type='submit'
										disabled={isLoading || selectedEmployeeIds.length === 0}
										className='inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
									>
										{isLoading ? (
											<>
												<Loader2 className='h-4 w-4 animate-spin mr-2' />
												Assigning...
											</>
										) : (
											<>
												<ArrowRight className='h-4 w-4 mr-2' />
												Assign Task
											</>
										)}
									</button>
								</div>
							</div>
						</form>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AssignTaskForm;
