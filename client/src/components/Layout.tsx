import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../redux/authSlice';
import type { AppRootState } from '../redux/store';
import api from '../services/api';
import {
	Menu,
	LogOut,
	X,
	Home,
	Calendar,
	Users,
	Clock,
	FileText,
	CheckCircle,
	ChevronRight,
	User as UserIcon,
	Boxes,
	DollarSign,
	Receipt,
	TrendingUp,
} from 'lucide-react';
import logo from '../assets/Bulls-catch-logo.png';

type NavItem = {
	path: string;
	icon: React.ComponentType<{ className?: string }>;
	label: string;
	badge?: number | null;
	external?: boolean;
};

const Layout = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const location = useLocation();

	const user = useSelector((state: AppRootState) => state.auth.user);
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [pendingTaskCount, setPendingTaskCount] = useState(0);
	const [isHovered, setIsHovered] = useState<string | null>(null);
	const [userData, setUserData] = useState<{
		name?: string;
		role?: string;
		email?: string;
	} | null>(null);
	const [hasTradingAccess, setHasTradingAccess] = useState(false);

	useEffect(() => {
		const storedUserData = localStorage.getItem('userData');
		if (storedUserData) {
			setUserData(JSON.parse(storedUserData));
		}
	}, [dispatch, user]);

	useEffect(() => {
		if (user?.role !== 'Admin' && user?.role !== 'superAdmin') {
			const fetchPendingTasks = async () => {
				if (!user) return;
				try {
					const response = await api.get('/tasks');
					const tasks = response.data || [];
					const pending = tasks.filter(
						(task: { status: string }) => task.status === 'Pending'
					).length;
					setPendingTaskCount(pending);
				} catch (err) {
					console.error('Failed to fetch pending tasks:', err);
				}
			};
			fetchPendingTasks();
		}
	}, [user]);

	// Check if employee has trading access (dealer mapping)
	useEffect(() => {
		const checkTradingAccess = async () => {
			if (!user?.id) {
				setHasTradingAccess(false);
				return;
			}

			try {
				// Fetch dealers from Trading Journal microservice
				const response = await fetch(
					'https://microservice.bullscatch.com/api/data/broker_hierarchy/users'
				);
				if (!response.ok) {
					setHasTradingAccess(false);
					return;
				}

				const dealers = await response.json();
				const dealersArray = Array.isArray(dealers)
					? dealers
					: dealers.data || [];

				// Check if any dealer has this employee's ID
				const hasAccess = dealersArray.some((dealer: any) => {
					const employeeId =
						dealer.employeeId ||
						dealer.employee_id ||
						dealer.current_state?.employee ||
						dealer.current_state?.employeeId;
					return employeeId === user.id || employeeId === user.id?.toString();
				});

				setHasTradingAccess(hasAccess);
			} catch (err) {
				console.error('Failed to check trading access:', err);
				setHasTradingAccess(false);
			}
		};

		checkTradingAccess();
	}, [user]);

	const handleLogout = () => {
		dispatch(logout());
		navigate('/login');
	};

	const toggleSidebar = () => setIsSidebarOpen((v) => !v);

	const isAuthorizedForTrading = (): boolean => {
		// Check if employee has a dealer mapping in Trading Journal
		return hasTradingAccess;
	};

	const employeeNavItems: NavItem[] = [
		{ path: '/', icon: Home, label: 'Dashboard' },
		{ path: '/leaves', icon: Calendar, label: 'My Leaves' },
		{ path: '/leaves/apply', icon: Calendar, label: 'Apply Leave' },
		{ path: '/attendance', icon: Clock, label: 'Attendance' },
		{ path: '/reimbursements', icon: Receipt, label: 'Reimbursements' },
		{ path: '/my-expenses', icon: Receipt, label: 'My Expenses' },
		{
			path: '/tasks',
			icon: CheckCircle,
			label: 'My Tasks',
			badge: pendingTaskCount > 0 ? pendingTaskCount : null,
		},
		{ path: '/profile', icon: UserIcon, label: 'Profile' },
		{
			path: 'https://trade.bullscatch.com/builder',
			icon: Boxes,
			label: 'Builder',
			external: true,
		},
		// Trading Journal Data Entry -
		...(isAuthorizedForTrading()
			? [
					{
						path: '/my-data-entry',
						icon: TrendingUp,
						label: 'Data Entry',
					},
			  ]
			: []),
	];

	const navItems = {
		admin: [
			{ path: '/', icon: Home, label: 'Dashboard' },
			{ path: '/leaves/admin', icon: Calendar, label: 'All Leaves' },
			{ path: '/employees', icon: Users, label: 'Employees' },
			{ path: '/attendance', icon: Clock, label: 'Attendance' },
			{ path: '/my-expenses', icon: Receipt, label: 'My Expenses' },
			{ path: '/reports/admin', icon: FileText, label: 'Employee Reports' },
			{ path: '/tasks/assign', icon: CheckCircle, label: 'Assign Task' },
			{ path: '/tasks/admin', icon: CheckCircle, label: 'Task Assigned' },
			{ path: '/attendance/report', icon: Clock, label: 'Attendance Report' },
			{ path: '/accounts', icon: DollarSign, label: 'Accounts' },
			...(user?.role === 'superAdmin'
				? [
						{
							path: '/trading',
							icon: TrendingUp,
							label: 'Trading Journal',
						},
						// {
						// 	path: '/trading/data-entry-dev',
						// 	icon: TrendingUp,
						// 	label: ' Data Entry',
						// },
						{
							path: 'https://backtest.bullscatch.com/',
							icon: TrendingUp,
							label: 'Backtesting',
							external: true,
						},
				  ]
				: []),
			{ path: '/profile', icon: UserIcon, label: 'Profile' },
			{
				path: 'https://trade.bullscatch.com/builder',
				icon: Boxes,
				label: 'Builder',
				external: true,
			},
		],
		employee: employeeNavItems,
		teamLead: [
			...employeeNavItems,
			{ path: '/attendance/report', icon: Clock, label: 'Attendance Report' },

			{ path: '/tasks/assign', icon: CheckCircle, label: 'Assign Task' },
			{ path: '/tasks/admin', icon: CheckCircle, label: 'Task Assigned' },
			{ path: '/accounts', icon: DollarSign, label: 'Accounts' }, // New: Accounts for TeamLead
		],
	};

	const getNavForRole = (): NavItem[] => {
		if (user?.role === 'Admin' || user?.role === 'superAdmin') return navItems.admin;
		if (user?.role === 'teamLead') return navItems.teamLead;
		return navItems.employee;
	};

	// Checks if current route matches path (basic)
	const isActive = (path: string) => {
		if (path === '/') return location.pathname === path;
		return location.pathname.startsWith(path);
	};

	return (
		<div className='min-h-screen flex bg-gray-50 dark:bg-gray-900'>
			{user && (
				<>
					{/* Mobile Sidebar Toggle */}
					<button
						type='button'
						className='md:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-400'
						onClick={toggleSidebar}
						aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
						aria-expanded={isSidebarOpen}
					>
						{isSidebarOpen ? (
							<X className='w-6 h-6' />
						) : (
							<Menu className='w-6 h-6' />
						)}
					</button>

					{/* Sidebar */}
					<aside
						className={`fixed inset-y-0 left-0 w-56 bg-gradient-to-b from-blue-700 to-blue-800
              text-white p-3 z-40 shadow-2xl rounded-tr-xl rounded-br-xl shadow-2xl
              transform transition-transform duration-300 ease-in-out
              ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
              md:relative md:translate-x-0 flex flex-col`}
						aria-label='Sidebar Navigation'
					>
						{/* Logo */}
						<div className='mb-6 flex flex-col items-center'>
							<img
								src={logo}
								alt='Company Logo'
								className='w-15 h-15 rounded-full   ring-blue-400'
							/>
							<p className='mt-2 text-blue-200 text-center text-sm font-semibold tracking-wide drop-shadow-lg'>
								Human Resource Management Portal
							</p>
						</div>

						{/* User Info */}
						<div className='mb-6 p-4 bg-blue-600/30 rounded-lg shadow-inner flex items-center gap-4'>
							<div className='bg-blue-500 p-2 rounded-full ring-2 ring-white shrink-0'>
								<UserIcon className='w-6 h-6 text-white' />
							</div>
							<div>
								<p className='font-semibold text-white text-base'>
									{userData?.name}
								</p>
								<p className='text-xs text-blue-200 capitalize font-medium'>
									{userData?.role}
								</p>
							</div>
						</div>

						{/* Navigation */}
						<nav
							className='flex-1 overflow-y-auto'
							aria-label='Main navigation'
						>
							<ul className='space-y-1'>
								{getNavForRole().map((item) => {
									const active = isActive(item.path);
									const baseClasses =
										'flex items-center justify-between gap-2 py-2.5 px-4 rounded-lg text-blue-100 transition duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400';
									const activeClasses =
										'bg-blue-600/70 text-white font-semibold shadow-inner';
									const hoverClasses = 'hover:bg-blue-500/30';

									if (item.external) {
										return (
											<li key={item.path}>
												<a
													href={item.path}
													target='_blank'
													rel='noopener noreferrer'
													className={`${baseClasses} ${
														isHovered === item.path
															? 'bg-blue-500/30 backdrop-blur-sm text-white'
															: hoverClasses
													}`}
													onClick={() => setIsSidebarOpen(false)}
													onMouseEnter={() => setIsHovered(item.path)}
													onMouseLeave={() => setIsHovered(null)}
													aria-current={active ? 'page' : undefined}
												>
													<div className='flex items-center gap-3'>
														<item.icon className='w-5 h-5' />
														<span className='text-sm'>{item.label}</span>
													</div>
													<ChevronRight className='w-4 h-4 text-blue-300' />
												</a>
											</li>
										);
									}
									return (
										<li key={item.path}>
											<Link
												to={item.path}
												className={`${baseClasses} ${
													active ? activeClasses : ''
												} ${
													isHovered === item.path && !active
														? 'bg-blue-500/30 backdrop-blur-sm text-white'
														: ''
												}`}
												onClick={() => setIsSidebarOpen(false)}
												onMouseEnter={() => setIsHovered(item.path)}
												onMouseLeave={() => setIsHovered(null)}
												aria-current={active ? 'page' : undefined}
											>
												<div className='flex items-center gap-3'>
													<item.icon className='w-5 h-5' />
													<span className='text-sm'>{item.label}</span>
												</div>
												<div className='flex items-center gap-2'>
													{item.badge && (
														<span
															className='bg-yellow-400 text-blue-900 text-xs font-bold rounded-full h-5 min-w-[20px] px-1 flex items-center justify-center animate-pulse ring-2 ring-yellow-100'
															title={`${item.badge} pending tasks`}
														>
															{item.badge}
														</span>
													)}
													<ChevronRight className='w-4 h-4 text-blue-300' />
												</div>
											</Link>
										</li>
									);
								})}
							</ul>
						</nav>

						{/* Logout Button */}
						<div className='mt-auto pt-4 border-t border-blue-500/30'>
							<button
								onClick={handleLogout}
								className='flex items-center gap-3 w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-400 text-white font-semibold transition'
								aria-label='Logout'
							>
								<LogOut className='w-5 h-5' />
								<span className='text-sm'>Logout</span>
							</button>
						</div>
					</aside>

					{/* Mobile Overlay */}
					{isSidebarOpen && (
						<div
							className='fixed inset-0 bg-black/50 z-30 md:hidden'
							onClick={toggleSidebar}
							aria-hidden='true'
						/>
					)}
				</>
			)}

			{/* Main Content */}
			<main className='flex-1 p-6 md:p-8 overflow-auto bg-gray-50 dark:bg-gray-900 transition-colors'>
				<div className='max-w-7xl mx-auto'>
					<Outlet />
				</div>
			</main>
		</div>
	);
};

export default Layout;
