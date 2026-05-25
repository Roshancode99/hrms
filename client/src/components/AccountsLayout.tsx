import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../redux/authSlice';
import type { AppRootState } from '../redux/store';
import {
	Menu,
	LogOut,
	X,
	Calculator,
	Receipt,
	DollarSign,
	FileText,
	PieChart,
	Users,
	Settings,
	ArrowLeft,
	ChevronRight,
	Calendar,
	
} from 'lucide-react';

type AccountsNavItem = {
	path: string;
	icon: React.ComponentType<{ className?: string }>;
	label: string;
	description?: string[];
	badge?: number | null;
};

const AccountsLayout = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const location = useLocation();
	const user = useSelector((state: AppRootState) => state.auth.user);
	console.log('User:', user);

	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [userData, setUserData] = useState<{
		name?: string;
		role?: string;
	} | null>(null);

	useEffect(() => {
		const storedUserData = localStorage.getItem('userData');
		if (storedUserData) {
			setUserData(JSON.parse(storedUserData));
		}
	}, []);

	const handleLogout = () => {
		dispatch(logout());
		navigate('/login');
	};

	const toggleSidebar = () => setIsSidebarOpen((v) => !v);

	const accountsNavItems: AccountsNavItem[] = [
		{
			path: '/accounts',
			icon: Calculator,
			label: 'Salary Management',
		
		},
		{
			path: '/accounts/salary-calculation',
			icon: Calendar,
			label: 'Salary Calculation',
			
		},
		{
			path: '/accounts/payroll',
			icon: FileText,
			label: 'Payroll',
			
		},
		{
			path: '/accounts/reimbursements',
			icon: Receipt,
			label: 'Reimbursements',
			
		},
		{
			path: '/accounts/expenses',
			icon: DollarSign,
			label: 'Expense Tracker',
			
		},
		{
			path: '/accounts/ledger', label: 'Financial Ledger' ,
			icon: PieChart,
			
		},
	];

	const isActive = (path: string) => {
		if (path === '/accounts') return location.pathname === path;
		return location.pathname.startsWith(path);
	};

	return (
		<div className='min-h-screen flex bg-gray-50'>
			{/* Mobile Sidebar Toggle */}
			<button
				type='button'
				className='md:hidden fixed top-4 left-4 z-50 p-2 bg-white text-gray-800 rounded-lg hover:bg-gray-100 transition duration-200 shadow-lg border'
				onClick={toggleSidebar}
			>
				{isSidebarOpen ? (
					<X className='w-6 h-6' />
				) : (
					<Menu className='w-6 h-6' />
				)}
			</button>

			{/* Sidebar */}
			<aside
				className={`fixed inset-y-0 left-0 w-72 bg-white text-gray-800 shadow-xl z-40
          transform transition-transform duration-300 ease-in-out border-r border-gray-200
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0 flex flex-col`}
			>
				{/* Header */}
				<div className='p-6 border-b border-gray-100'>
					<div className='flex items-center gap-3 mb-4'>
						<Link
							to='/'
							className='flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors'
						>
							<ArrowLeft className='w-4 h-4' />
							<span className='text-sm font-medium'>Back to HRMS</span>
						</Link>
					</div>
					<div className='flex items-center gap-3'>
						<div className='bg-gray-100 p-2 rounded-lg'>
							<Calculator className='w-6 h-6 text-gray-700' />
						</div>
						<div>
							<h1 className='text-xl font-semibold text-gray-900'>Accounts</h1>
							<p className='text-sm text-gray-500'>
								Financial Management Portal
							</p>
						</div>
					</div>
				</div>

				{/* User Info */}
				<div className='px-6 py-4 border-b border-gray-100'>
					<div className='flex items-center gap-3 p-3 bg-gray-50 rounded-lg'>
						<div className='bg-white p-2 rounded-full shadow-sm'>
							<Users className='w-5 h-5 text-gray-600' />
						</div>
						<div>
							<p className='font-medium text-gray-900 text-sm'>
								{userData?.name}
							</p>
							<p className='text-xs text-gray-500 capitalize'>
								{userData?.role}
							</p>
						</div>
					</div>
				</div>

				{/* Navigation */}
				<nav className='flex-1 overflow-y-auto p-6'>
					<ul className='space-y-2'>
						{accountsNavItems.map((item) => {
							const active = isActive(item.path);
							return (
								<li key={item.path}>
									<div className='group'>
										<Link
											to={item.path}
											className={`flex items-center justify-between gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 group
                        ${
													active
														? 'bg-gray-900 text-white shadow-lg'
														: 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
												}`}
											onClick={() => setIsSidebarOpen(false)}
										>
											<div className='flex items-center gap-3'>
												<item.icon
													className={`w-5 h-5 ${
														active
															? 'text-white'
															: 'text-gray-500 group-hover:text-gray-700'
													}`}
												/>
												<span>{item.label}</span>
											</div>
											<ChevronRight
												className={`w-4 h-4 transition-transform ${
													active ? 'text-white' : 'text-gray-400'
												}`}
											/>
										</Link>

										{/* Hover Tooltip with Features */}
										{item.description && (
											<div className='absolute left-full ml-2 top-0 w-64 bg-white border border-gray-200 rounded-xl shadow-lg p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50'>
												<h4 className='font-semibold text-gray-900 mb-2'>
													{item.label}
												</h4>
												<ul className='space-y-1'>
													{item.description.map((desc, index) => (
														<li
															key={index}
															className='text-xs text-gray-600 flex items-start gap-2'
														>
															<span className='w-1 h-1 bg-gray-400 rounded-full mt-1.5 flex-shrink-0'></span>
															<span>{desc}</span>
														</li>
													))}
												</ul>
											</div>
										)}
									</div>
								</li>
							);
						})}
					</ul>
				</nav>

				{/* Settings & Logout */}
				<div className='p-6 border-t border-gray-100 space-y-2'>
					<button className='flex items-center gap-3 w-full py-3 px-4 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all duration-200'>
						<Settings className='w-5 h-5' />
						<span>Settings</span>
					</button>
					<button
						onClick={handleLogout}
						className='flex items-center gap-3 w-full py-3 px-4 rounded-xl text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-all duration-200'
					>
						<LogOut className='w-5 h-5' />
						<span>Logout</span>
					</button>
				</div>
			</aside>

			{/* Mobile Overlay */}
			{isSidebarOpen && (
				<div
					className='fixed inset-0 bg-black/20 z-30 md:hidden'
					onClick={toggleSidebar}
				/>
			)}

			{/* Main Content */}
			<main className='flex-1 overflow-auto'>
				<div className='p-6 md:p-8'>
					<Outlet />
				</div>
			</main>
		</div>
	);
};

export default AccountsLayout;
