import { useEffect, useState } from 'react';
import api from '../services/api';
import {
	Calendar,
	Image as ImageIcon,
	User,
	Loader2,
	Download,
	AlertCircle,
	ChevronDown,
	ChevronUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { BACKEND_URL } from '../services/api';

interface DailyReport {
	id: string;
	employee: { name: string; email: string; avatar?: string };
	reportDate: string;
	description: string;
	screenshot1?: string;
	screenshot2?: string;
	screenshot3?: string;
}

const AdminReportList = () => {
	const [reports, setReports] = useState<DailyReport[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [expandedReport, setExpandedReport] = useState<string | null>(null);
	const [searchTerm, setSearchTerm] = useState('');
	const [sortBy, setSortBy] = useState<'date' | 'name'>('date');

	useEffect(() => {
		const fetchReports = async () => {
			try {
				setIsLoading(true);
				const response = await api.get('/reports/admin');
				setReports(response.data);
			} catch (err: any) {
				setError(err.response?.data?.message || 'Failed to fetch reports');
				console.error('Error fetching reports:', err);
			} finally {
				setIsLoading(false);
			}
		};
		fetchReports();
	}, []);

	const toggleExpandReport = (id: string) => {
		setExpandedReport(expandedReport === id ? null : id);
	};

	const getScreenshotFilename = (url?: string) => {
		return url ? url.split('/').pop() : '';
	};

	const filteredReports = reports
		.filter(
			(report) =>
				report.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
				report.description.toLowerCase().includes(searchTerm.toLowerCase())
		)
		.sort((a, b) => {
			if (sortBy === 'date') {
				return (
					new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime()
				);
			} else {
				return a.employee.name.localeCompare(b.employee.name);
			}
		});

	if (isLoading) {
		return (
			<div className='flex justify-center items-center min-h-[400px]'>
				<div className='flex flex-col items-center gap-4'>
					<Loader2 className='w-10 h-10 animate-spin text-blue-500' />
					<p className='text-gray-500'>Loading reports...</p>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='max-w-7xl mx-auto p-6'>
				<div className='bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg p-6 flex flex-col items-center text-center gap-4'>
					<AlertCircle className='w-10 h-10 text-red-500 dark:text-red-400' />
					<div>
						<h3 className='text-xl font-medium text-red-800 dark:text-red-200 mb-2'>
							Error loading reports
						</h3>
						<p className='text-gray-600 dark:text-gray-300 mb-4'>{error}</p>
						<button
							onClick={() => window.location.reload()}
							className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
						>
							Try again
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto p-4 sm:p-6'>
			<div className='flex flex-col gap-6 mb-8'>
				<div className='flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4'>
					<div className='flex items-center gap-3'>
						<ImageIcon className='w-8 h-8 text-blue-600' />
						<h2 className='text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100'>
							Employee Daily Reports
						</h2>
					</div>

					{reports.length > 0 && (
						<div className='flex items-center gap-3'>
							<div className='relative'>
								<input
									type='text'
									placeholder='Search reports...'
									className='pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-64'
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
								/>
								<svg
									className='absolute left-3 top-2.5 h-5 w-5 text-gray-400'
									fill='none'
									stroke='currentColor'
									viewBox='0 0 24 24'
								>
									<path
										strokeLinecap='round'
										strokeLinejoin='round'
										strokeWidth={2}
										d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
									/>
								</svg>
							</div>

							<select
								className='px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800'
								value={sortBy}
								onChange={(e) => setSortBy(e.target.value as 'date' | 'name')}
							>
								<option value='date'>Sort by Date</option>
								<option value='name'>Sort by Name</option>
							</select>
						</div>
					)}
				</div>

				{reports.length > 0 && (
					<div className='bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 rounded-lg p-4'>
						<div className='flex flex-wrap items-center justify-between gap-4'>
							<div className='flex items-center gap-2'>
								<span className='font-medium text-blue-800 dark:text-blue-200'>
									{filteredReports.length}
								</span>
								<span className='text-gray-600 dark:text-gray-300'>
									report{filteredReports.length !== 1 ? 's' : ''} found
								</span>
							</div>
							<div className='text-sm text-gray-500 dark:text-gray-400'>
								Showing {filteredReports.length} of {reports.length} total
								reports
							</div>
						</div>
					</div>
				)}
			</div>

			{filteredReports.length === 0 ? (
				<div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 border border-gray-100 dark:border-gray-700 text-center'>
					{searchTerm ? (
						<>
							<ImageIcon className='w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4' />
							<h3 className='text-xl font-medium text-gray-900 dark:text-gray-100 mb-2'>
								No matching reports found
							</h3>
							<p className='text-gray-500 dark:text-gray-400 mb-4'>
								Try adjusting your search criteria
							</p>
							<button
								onClick={() => setSearchTerm('')}
								className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
							>
								Clear search
							</button>
						</>
					) : (
						<>
							<ImageIcon className='w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4' />
							<h3 className='text-xl font-medium text-gray-900 dark:text-gray-100 mb-2'>
								No reports submitted yet
							</h3>
							<p className='text-gray-500 dark:text-gray-400'>
								When employees submit reports, they will appear here.
							</p>
						</>
					)}
				</div>
			) : (
				<div className='space-y-4'>
					{filteredReports.map((report) => (
						<div
							key={report.id}
							className='bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border border-gray-100 dark:border-gray-700 overflow-hidden'
						>
							<button
								onClick={() => toggleExpandReport(report.id)}
								className='w-full p-5 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors'
							>
								<div className='grid grid-cols-1 md:grid-cols-3 gap-4 items-center'>
									<div className='flex items-center gap-4'>
										{report.employee.avatar ? (
											<img
												src={`${BACKEND_URL}/avatars/${getScreenshotFilename(
													report.employee.avatar
												)}`}
												alt={report.employee.name}
												className='w-12 h-12 rounded-full object-cover border-2 border-white dark:border-gray-700 shadow-sm'
											/>
										) : (
											<div className='w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center border-2 border-white dark:border-gray-700 shadow-sm'>
												<User className='w-5 h-5 text-gray-400' />
											</div>
										)}
										<div>
											<p className='font-semibold text-gray-900 dark:text-gray-100'>
												{report.employee.name}
											</p>
											<p className='text-sm text-gray-500 dark:text-gray-400 truncate max-w-[180px]'>
												{report.employee.email}
											</p>
										</div>
									</div>

									<div className='space-y-1'>
										<div className='flex items-center gap-2 text-gray-600 dark:text-gray-300'>
											<Calendar className='w-4 h-4 text-blue-500' />
											<p className='text-sm font-medium'>
												{format(new Date(report.reportDate), 'MMMM d, yyyy')}
											</p>
										</div>
										<p className='text-sm text-gray-600 dark:text-gray-300 line-clamp-1'>
											{report.description}
										</p>
									</div>

									<div className='flex items-center justify-end gap-4'>
										<div className='flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400'>
											<ImageIcon className='w-4 h-4' />
											<span>
												{
													[
														report.screenshot1,
														report.screenshot2,
														report.screenshot3,
													].filter(Boolean).length
												}
											</span>
										</div>
										{expandedReport === report.id ? (
											<ChevronUp className='w-5 h-5 text-gray-400' />
										) : (
											<ChevronDown className='w-5 h-5 text-gray-400' />
										)}
									</div>
								</div>
							</button>

							{expandedReport === report.id && (
								<div className='p-5 pt-0 border-t border-gray-100 dark:border-gray-700 space-y-6'>
									<div>
										<h4 className='text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3'>
											Work Details
										</h4>
										<div className='bg-gray-50 dark:bg-gray-700/30 rounded-lg p-4'>
											<p className='text-gray-700 dark:text-gray-300 whitespace-pre-line'>
												{report.description}
											</p>
										</div>
									</div>

									{report.screenshot1 ||
									report.screenshot2 ||
									report.screenshot3 ? (
										<div>
											<h4 className='text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3'>
												Screenshots
											</h4>
											<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
												{[
													report.screenshot1,
													report.screenshot2,
													report.screenshot3,
												]
													.filter(Boolean)
													.map((screenshot, index) => (
														<div
															key={index}
															className='relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600'
														>
															<a
																href={`${BACKEND_URL}/uploads/${getScreenshotFilename(
																	screenshot
																)}`}
																target='_blank'
																rel='noopener noreferrer'
																className='block'
															>
																<img
																	src={`${BACKEND_URL}/uploads/${getScreenshotFilename(
																		screenshot
																	)}`}
																	alt={`Screenshot ${index + 1}`}
																	className='w-full h-48 object-cover transition-transform group-hover:scale-105'
																/>
																<div className='absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4'>
																	<div className='flex items-center gap-2 text-white'>
																		<Download className='w-4 h-4' />
																		<span className='text-sm font-medium'>
																			View Full Size
																		</span>
																	</div>
																</div>
															</a>
														</div>
													))}
											</div>
										</div>
									) : (
										<div className='bg-gray-50 dark:bg-gray-700/30 rounded-lg p-4 text-center'>
											<p className='text-gray-500 dark:text-gray-400'>
												No screenshots attached to this report
											</p>
										</div>
									)}
								</div>
							)}
						</div>
					))}
				</div>
			)}
		</div>
	);
};

export default AdminReportList;
