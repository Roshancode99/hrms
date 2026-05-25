import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Plus, User, Search, ChevronRight, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Employee {
	id: string;
	name: string;
	email: string;
	role: string;
	position: string | null;
	phone: string | null; // Added phone field
}

const EmployeeList = () => {
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
	const [searchTerm, setSearchTerm] = useState('');
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchEmployees = async () => {
			try {
				const response = await api.get('/employees');
				setEmployees(response.data);
				setFilteredEmployees(response.data);
			} catch (err: any) {
				setError(err.response?.data?.message || 'Failed to fetch employees');
			} finally {
				setLoading(false);
			}
		};
		fetchEmployees();
	}, []);

	useEffect(() => {
		const results = employees.filter(
			(employee) =>
				employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
				employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
				(employee.position &&
					employee.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
				(employee.phone &&
					employee.phone.toLowerCase().includes(searchTerm.toLowerCase())) // Added phone to search
		);
		setFilteredEmployees(results);
	}, [searchTerm, employees]);

	if (loading) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Loader2 className='animate-spin h-8 w-8 text-blue-600' />
			</div>
		);
	}

	if (error) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				className='text-center p-8 text-red-500 bg-red-50 rounded-xl max-w-md mx-auto'
			>
				{error}
			</motion.div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8'>
			<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4'>
				<div>
					<h2 className='text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3'>
						<div className='p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30'>
							<User className='w-6 h-6 text-blue-600 dark:text-blue-400' />
						</div>
						Employee Directory
					</h2>
					<p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
						{employees.length}{' '}
						{employees.length === 1 ? 'employee' : 'employees'} total
					</p>
				</div>

				<div className='flex gap-3 w-full sm:w-auto'>
					<div className='relative flex-1 sm:w-64'>
						<div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
							<Search className='h-5 w-5 text-gray-400' />
						</div>
						<input
							type='text'
							placeholder='Search employees...'
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className='block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm'
						/>
					</div>

					<Link
						to='/employees/new'
						className='flex items-center justify-center gap-2 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800'
					>
						<Plus className='w-4 h-4' />
						<span className='hidden sm:inline'>Add Employee</span>
					</Link>
				</div>
			</div>

			{filteredEmployees.length === 0 ? (
				<motion.div
					initial={{ scale: 0.95, opacity: 0 }}
					animate={{ scale: 1, opacity: 1 }}
					className='bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 text-center'
				>
					<div className='mx-auto h-24 w-24 text-gray-400 dark:text-gray-500 mb-4'>
						<User className='w-full h-full' />
					</div>
					<h3 className='text-lg font-medium text-gray-900 dark:text-white'>
						{searchTerm ? 'No matching employees' : 'No employees found'}
					</h3>
					<p className='mt-2 text-gray-500 dark:text-gray-400'>
						{searchTerm
							? 'Try adjusting your search query'
							: 'Add a new employee to get started'}
					</p>
				</motion.div>
			) : (
				<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
					<AnimatePresence>
						{filteredEmployees.map((employee) => (
							<motion.div
								key={employee.id}
								layout
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, scale: 0.9 }}
								transition={{ type: 'spring', stiffness: 500, damping: 30 }}
								className='bg-white dark:bg-gray-800 rounded-xl shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden border border-gray-100 dark:border-gray-700'
							>
								<Link
									to={`/employees/${employee.id}`}
									className='block p-5 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors duration-200'
								>
									<div className='flex items-start justify-between gap-4'>
										<div className='flex-1'>
											<div className='flex items-center gap-3 mb-2'>
												<div className='p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
													<User className='w-5 h-5 text-blue-600 dark:text-blue-400' />
												</div>
												<div>
													<h3 className='font-medium text-gray-900 dark:text-white'>
														{employee.name}
													</h3>
													<p className='text-sm text-gray-500 dark:text-gray-400 truncate'>
														{employee.email}
													</p>
													{employee.phone && (
														<p className='text-sm text-gray-500 dark:text-gray-400 truncate'>
															Phone: {employee.phone}
														</p>
													)}
												</div>
											</div>

											<div className='mt-3 flex flex-wrap gap-2'>
												<span
													className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
														employee.role === 'Admin'
															? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
															: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
													}`}
												>
													{employee.role}
												</span>
												{employee.position && (
													<span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'>
														{employee.position}
													</span>
												)}
											</div>
										</div>

										<ChevronRight className='w-5 h-5 text-gray-400' />
									</div>
								</Link>
							</motion.div>
						))}
					</AnimatePresence>
				</div>
			)}
		</div>
	);
};

export default EmployeeList;
