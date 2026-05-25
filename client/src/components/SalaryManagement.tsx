import { useState, useEffect } from 'react';
import {
	Plus,
	Search,
	Edit3,
	Users,
	Calculator,
	DollarSign,
} from 'lucide-react';
import api from '../services/api';
import CreateSalaryStructure from './CreateSalaryStructure';
import EditSalaryStructure from './EditSalaryStructure';

interface Employee {
	id: string;
	name: string;
	email: string;
	position: string;
	role: string;
}

interface SalaryStructure {
	id: string;
	employeeId: string;
	basicPay: number;
	hra: number;
	allowances: number;
	deductions: number;
	employee: Employee;
	createdAt: string;
	updatedAt: string;
}

const SalaryManagement = () => {
	const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>(
		[]
	);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');
	const [showCreateModal, setShowCreateModal] = useState(false);
	const [showEditModal, setShowEditModal] = useState(false);
	const [selectedStructure, setSelectedStructure] =
		useState<SalaryStructure | null>(null);

	useEffect(() => {
		fetchSalaryStructures();
		DemoApi();
	}, []);

	const DemoApi = async () => {
		const res = await api.get('/demo');
		console.log('Demo API response:', res);
	}
	const fetchSalaryStructures = async () => {
		try {
			const response = await api.get('/accounts/salary-structures');
			setSalaryStructures(response.data);
		} catch (error) {
			console.error('Error fetching salary structures:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleEdit = (structure: SalaryStructure) => {
		setSelectedStructure(structure);
		setShowEditModal(true);
	};

	const handleCloseModals = () => {
		setShowCreateModal(false);
		setShowEditModal(false);
		setSelectedStructure(null);
		fetchSalaryStructures();
	};

	const filteredStructures = salaryStructures.filter(
		(structure) =>
			structure.employee.name
				.toLowerCase()
				.includes(searchQuery.toLowerCase()) ||
			structure.employee.email
				.toLowerCase()
				.includes(searchQuery.toLowerCase()) ||
			structure.employee.position
				?.toLowerCase()
				.includes(searchQuery.toLowerCase())
	);

	const totalEmployeesWithSalary = salaryStructures.length;
	const totalBasicPay = salaryStructures.reduce(
		(sum, s) => sum + s.basicPay,
		0
	);
	const avgSalary =
		totalEmployeesWithSalary > 0 ? totalBasicPay / totalEmployeesWithSalary : 0;

	if (loading) {
		return (
			<div className='flex justify-center items-center h-64'>
				<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900'></div>
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto'>
			{/* Header */}
			<div className='mb-8'>
				<div className='flex items-center justify-between'>
					<div>
						<h1 className='text-3xl font-bold text-gray-900'>
							Salary Management
						</h1>
						<p className='text-gray-600 mt-1'>
							Manage employee salary structures and compensation
						</p>
					</div>
					<button
						onClick={() => setShowCreateModal(true)}
						className='bg-gray-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors flex items-center gap-2 shadow-lg'
					>
						<Plus className='w-5 h-5' />
						Add Salary Structure
					</button>
				</div>
			</div>

			{/* Stats Cards */}
			<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-8'>
				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-gray-500 text-sm font-medium'>
								Total Employees
							</p>
							<p className='text-2xl font-bold text-gray-900 mt-1'>
								{totalEmployeesWithSalary}
							</p>
						</div>
						<div className='bg-blue-50 p-3 rounded-xl'>
							<Users className='w-6 h-6 text-blue-600' />
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-gray-500 text-sm font-medium'>
								Total Basic Pay
							</p>
							<p className='text-2xl font-bold text-gray-900 mt-1'>
								₹{totalBasicPay.toLocaleString()}
							</p>
						</div>
						<div className='bg-green-50 p-3 rounded-xl'>
							<DollarSign className='w-6 h-6 text-green-600' />
						</div>
					</div>
				</div>

				<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100'>
					<div className='flex items-center justify-between'>
						<div>
							<p className='text-gray-500 text-sm font-medium'>
								Average Salary
							</p>
							<p className='text-2xl font-bold text-gray-900 mt-1'>
								₹{Math.round(avgSalary).toLocaleString()}
							</p>
						</div>
						<div className='bg-purple-50 p-3 rounded-xl'>
							<Calculator className='w-6 h-6 text-purple-600' />
						</div>
					</div>
				</div>
			</div>

			{/* Search */}
			<div className='bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6'>
				<div className='relative'>
					<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5' />
					<input
						type='text'
						placeholder='Search employees...'
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						className='w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'
					/>
				</div>
			</div>

			{/* Salary Structures Table */}
			<div className='bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden'>
				<div className='overflow-x-auto'>
					<table className='w-full'>
						<thead className='bg-gray-50 border-b border-gray-200'>
							<tr>
								<th className='text-left py-4 px-6 font-semibold text-gray-900'>
									Employee
								</th>
								<th className='text-left py-4 px-6 font-semibold text-gray-900'>
									Position
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Basic Pay
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									HRA
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Allowances
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Deductions
								</th>
								<th className='text-right py-4 px-6 font-semibold text-gray-900'>
									Gross Salary
								</th>
								<th className='text-center py-4 px-6 font-semibold text-gray-900'>
									Actions
								</th>
							</tr>
						</thead>
						<tbody className='divide-y divide-gray-100'>
							{filteredStructures.map((structure) => {
								const grossSalary =
									structure.basicPay +
									structure.hra +
									structure.allowances -
									structure.deductions;
								return (
									<tr
										key={structure.id}
										className='hover:bg-gray-50 transition-colors'
									>
										<td className='py-4 px-6'>
											<div>
												<p className='font-medium text-gray-900'>
													{structure.employee.name}
												</p>
												<p className='text-sm text-gray-500'>
													{structure.employee.email}
												</p>
											</div>
										</td>
										<td className='py-4 px-6'>
											<span className='inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800'>
												{structure.employee.position || 'N/A'}
											</span>
										</td>
										<td className='py-4 px-6 text-right font-medium'>
											₹{structure.basicPay.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right'>
											₹{structure.hra.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right'>
											₹{structure.allowances.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right text-red-600'>
											₹{structure.deductions.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-right font-bold text-green-600'>
											₹{grossSalary.toLocaleString()}
										</td>
										<td className='py-4 px-6 text-center'>
											<button
												onClick={() => handleEdit(structure)}
												className='text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100'
											>
												<Edit3 className='w-4 h-4' />
											</button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>

				{filteredStructures.length === 0 && (
					<div className='text-center py-12'>
						<Calculator className='w-12 h-12 text-gray-400 mx-auto mb-4' />
						<p className='text-gray-500'>No salary structures found</p>
					</div>
				)}
			</div>

			{/* Modals */}
			{showCreateModal && <CreateSalaryStructure onClose={handleCloseModals} />}

			{showEditModal && selectedStructure && (
				<EditSalaryStructure
					structure={selectedStructure}
					onClose={handleCloseModals}
				/>
			)}
		</div>
	);
};

export default SalaryManagement;
