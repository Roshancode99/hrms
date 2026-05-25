import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../redux/authSlice';
import {
	Menu,
	LogOut,
	X,
	TrendingUp,
	Users,
	ArrowLeft,
	ChevronRight,
	Plus,
	// Eye,
	// Cog,
	TreePine,
	BarChart3,
	BookOpen,
} from 'lucide-react';

type TradingNavItem = {
	path: string;
	icon: React.ComponentType<{ className?: string }>;
	label: string;
	description?: string[];
	badge?: number | null;
	external?: boolean;
};

const TradingLayout = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const location = useLocation();

	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(() => {
		const v = localStorage.getItem('tradingSidebarPinned');
		// Default: pinned for compact sidebar
		return v ? v === 'true' : true;
	});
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

	useEffect(() => {
		localStorage.setItem('tradingSidebarPinned', String(isSidebarPinned));
	}, [isSidebarPinned]);

	const handleLogout = () => {
		dispatch(logout());
		navigate('/login');
	};

	const toggleSidebar = () => setIsSidebarOpen((v) => !v);

	const tradingNavItems: TradingNavItem[] = [
		// {
		// 	path: '/trading',
		// 	icon: Plus,
		// 	label: 'Data Entry',
		// },
		// {
		// 	path: '/trading/entries',
		// 	icon: Eye,
		// 	label: 'View Entries',
		// },
		{
			path: '/trading',
			icon: Plus,
			label: 'Data Entry (dev)',
		},
		{
			path: '/trading/analytics',
			icon: BarChart3,
			label: 'Analytics',
		},
		// {
		// 	path: '/trading/new-implementation',
		// 	icon: Zap,
		// 	label: 'New Implementation',
		// },
		// {
		// 	path: '/trading/settings',
		// 	icon: Cog,
		// 	label: 'Settings',
		// },
		{
			path: '/trading/hierarchy',
			icon: TreePine,
			label: 'Settings',
		},
		{
			path: '/trading/ledger',
			icon: BookOpen,
			label: 'Ledger',
		},
		{
			path: '/trading/employee-direct-entries',
			icon: Users,
			label: 'Employee Direct Entries (development)',
		},
	];

	const desktopSidebarWidthClass = isSidebarPinned
		? 'md:w-44'
		: 'md:w-14 md:hover:w-44';

	const desktopLabelClass = isSidebarPinned
		? 'md:opacity-100 md:max-w-[140px]'
		: 'md:opacity-0 md:max-w-0 md:group-hover/sidebar:opacity-100 md:group-hover/sidebar:max-w-[140px]';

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
				className={`fixed inset-y-0 left-0 w-48 bg-white text-gray-800 shadow-lg z-40
              transform transition-transform duration-300 ease-in-out border-r border-gray-200
              ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
              md:relative md:translate-x-0 flex flex-col
			  ${desktopSidebarWidthClass}
			  md:transition-all md:duration-200
			  md:rounded-2xl md:my-3 md:ml-3 md:mr-0 md:border md:border-gray-200 md:border-r-0 md:shadow-sm md:bg-white/95 md:backdrop-blur
			  group/sidebar`}
			>
				{/* Header */}
				<div className='p-2 border-b border-gray-100 bg-gradient-to-b from-gray-50 to-white'>
					<div className='flex items-center gap-2 mb-2'>
						<Link
							to='/'
							className='flex items-center gap-1 text-gray-600 hover:text-gray-800 transition-colors'
						>
							<ArrowLeft className='w-2.5 h-2.5' />
							<span
								className={`text-xs overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
							>
								Back to HRMS
							</span>
						</Link>
						<button
							type='button'
							onClick={() => setIsSidebarPinned((v) => !v)}
							className='ml-auto hidden md:inline-flex items-center justify-center w-6 h-6 rounded-md hover:bg-gray-100 text-gray-600 transition-colors'
							title={isSidebarPinned ? 'Auto-collapse sidebar' : 'Pin sidebar'}
						>
							<ChevronRight
								className={`w-3.5 h-3.5 transition-transform ${
									isSidebarPinned ? 'rotate-180' : ''
								}`}
							/>
						</button>
					</div>
					<div className='flex items-center gap-1.5'>
						<div className='bg-gray-900 p-1 rounded-lg shadow-sm'>
							<TrendingUp className='w-3.5 h-3.5 text-white' />
						</div>
						<div>
							<h1 className='text-xs font-semibold text-gray-900'>
								<span
									className={`block overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
								>
									Trading Journal
								</span>
							</h1>
							<p className='text-[10px] text-gray-500'>
								<span
									className={`block overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
								>
									Trading Portal
								</span>
							</p>
						</div>
					</div>
				</div>

				{/* User Info */}
				<div className='px-2 py-1.5 border-b border-gray-100'>
					<div className='flex items-center gap-1.5 p-1.5 bg-gray-50 rounded'>
						<div className='bg-white p-0.5 rounded-full shadow-sm'>
							<Users className='w-2.5 h-2.5 text-gray-600' />
						</div>
						<div>
							<p
								className={`font-medium text-gray-900 text-xs overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
							>
								{userData?.name}
							</p>
							<p
								className={`text-xs text-gray-500 capitalize overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
							>
								{userData?.role}
							</p>
						</div>
					</div>
				</div>

				{/* Navigation */}
				<nav className='flex-1 min-h-0 overflow-y-auto p-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
					<ul className='space-y-0.5'>
						{tradingNavItems.map((item) => {
							// Special case: /trading should be active for /trading or /trading/data-entry-dev
							// Other paths should match exactly or be sub-paths (but not match /trading/*)
							const active =
								item.path === '/trading'
									? location.pathname === '/trading' ||
										location.pathname === '/trading/data-entry-dev'
									: location.pathname === item.path ||
										location.pathname.startsWith(item.path + '/');
							const linkClasses = `relative flex items-center justify-between gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all duration-200 group
								  ${
										isSidebarPinned
											? ''
											: 'md:justify-center md:px-1.5 md:group-hover/sidebar:justify-between md:group-hover/sidebar:px-2'
									}
                                  ${
																		active
																			? 'bg-gray-900 text-white shadow-[0_10px_25px_rgba(0,0,0,0.18)] ring-1 ring-black/10'
																			: 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 hover:shadow-sm ring-1 ring-transparent hover:ring-gray-200'
																	} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2`;

							return (
								<li key={item.path}>
									<div className='relative group/item'>
										{/* Active indicator */}
										{active && (
											<span className='hidden md:block absolute -left-3 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r bg-blue-500' />
										)}

										{/* Tooltip for collapsed state (desktop) */}
										{!isSidebarPinned && (
											<div className='hidden md:block pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 opacity-0 group-hover/item:opacity-100 md:group-hover/sidebar:opacity-0 transition-opacity'>
												<div className='rounded-md bg-gray-900 text-white text-[11px] px-2 py-1 shadow-lg whitespace-nowrap'>
													{item.label}
												</div>
											</div>
										)}

										{item.external ? (
											<a
												href={item.path}
												target='_blank'
												rel='noopener noreferrer'
												className={linkClasses}
												onClick={() => setIsSidebarOpen(false)}
											>
												<div className='flex items-center gap-2'>
													<span
														className={`flex items-center justify-center rounded-lg transition-all ${
															active
																? 'bg-white/15 ring-1 ring-white/20'
																: 'bg-gray-100 ring-1 ring-gray-200 group-hover:bg-gray-200'
														} ${
															isSidebarPinned
																? 'w-7 h-7'
																: 'w-8 h-8 md:group-hover/sidebar:w-7 md:group-hover/sidebar:h-7'
														}`}
													>
														<item.icon
															className={`w-3.5 h-3.5 ${
																active
																	? 'text-white'
																	: 'text-gray-700 group-hover:text-gray-900'
															}`}
														/>
													</span>
													<span
														className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
													>
														{item.label}
													</span>
												</div>
												<ChevronRight
													className={`w-3.5 h-3.5 transition-transform ${
														active ? 'text-white' : 'text-gray-400'
													} ${
														isSidebarPinned
															? ''
															: 'md:hidden md:group-hover/sidebar:inline-block'
													}`}
												/>
											</a>
										) : (
											<Link
												to={item.path}
												className={linkClasses}
												onClick={() => setIsSidebarOpen(false)}
											>
												<div className='flex items-center gap-2'>
													<span
														className={`flex items-center justify-center rounded-lg transition-all ${
															active
																? 'bg-white/15 ring-1 ring-white/20'
																: 'bg-gray-100 ring-1 ring-gray-200 group-hover:bg-gray-200'
														} ${
															isSidebarPinned
																? 'w-7 h-7'
																: 'w-8 h-8 md:group-hover/sidebar:w-7 md:group-hover/sidebar:h-7'
														}`}
													>
														<item.icon
															className={`w-3.5 h-3.5 ${
																active
																	? 'text-white'
																	: 'text-gray-700 group-hover:text-gray-900'
															}`}
														/>
													</span>
													<span
														className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
													>
														{item.label}
													</span>
												</div>
												<ChevronRight
													className={`w-3.5 h-3.5 transition-transform ${
														active ? 'text-white' : 'text-gray-400'
													} ${
														isSidebarPinned
															? ''
															: 'md:hidden md:group-hover/sidebar:inline-block'
													}`}
												/>
											</Link>
										)}
									</div>
								</li>
							);
						})}
					</ul>
				</nav>

				{/* Logout (sticky footer) */}
				<div className='mt-auto p-2 border-t border-gray-100 bg-white/95 backdrop-blur shrink-0'>
					<button
						onClick={handleLogout}
						className={`flex items-center gap-2 w-full py-1.5 px-2 rounded-lg text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-all duration-200 ${
							isSidebarPinned
								? ''
								: 'md:justify-center md:px-1.5 md:group-hover/sidebar:justify-start md:group-hover/sidebar:px-2'
						}`}
					>
						<LogOut className='w-3.5 h-3.5' />
						<span
							className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${desktopLabelClass}`}
						>
							Logout
						</span>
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
				<div className='p-3 md:p-4'>
					<Outlet />
				</div>
			</main>
		</div>
	);
};

export default TradingLayout;
