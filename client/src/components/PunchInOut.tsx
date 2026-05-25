import { useEffect, useState } from 'react';
import api, { BACKEND_URL } from '../services/api';
import {
	Clock,
	Loader2,
	CheckCircle2,
	AlertCircle,
	X,
	Send,
	Image as ImageIcon,
	Calendar,
	ChevronLeft,
	ChevronRight,
	Filter,
} from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';
import { Dialog } from '@headlessui/react';

interface Attendance {
	id: string;
	employeeId: string;
	punchIn: string;
	punchOut?: string;
	createdAt: string;
}

interface DailyReport {
	id: string;
	reportDate: string;
	description: string;
	screenshot1?: string;
	screenshot2?: string;
	screenshot3?: string;
	createdAt: string;
}

const PunchInOut = () => {
	const [attendance, setAttendance] = useState<Attendance[]>([]);
	const [reports, setReports] = useState<DailyReport[]>([]);
	const [currentPage, setCurrentPage] = useState(1);
	const [attendancePage, setAttendancePage] = useState(1);
	const [limit] = useState(25);
	const [hasNextPage, setHasNextPage] = useState(false);
	const [attendanceHasNextPage, setAttendanceHasNextPage] = useState(false);
	const [reportStartDate, setReportStartDate] = useState<string>('');
	const [reportEndDate, setReportEndDate] = useState<string>('');
	const [attendanceStartDate, setAttendanceStartDate] = useState<string>('');
	const [attendanceEndDate, setAttendanceEndDate] = useState<string>('');
	const [isLoading, setIsLoading] = useState({
		attendance: true,
		reports: true,
		punchIn: false,
		punchOut: false,
		submittingReport: false,
	});
	const [toast, setToast] = useState<{
		show: boolean;
		title: string;
		description: string;
		variant: 'default' | 'destructive';
	} | null>(null);
	const [showReportModal, setShowReportModal] = useState(false);
	const [reportData, setReportData] = useState({
		reportDate: new Date().toISOString().split('T')[0],
		description: '',
		screenshot1: null as File | null,
		screenshot2: null as File | null,
		screenshot3: null as File | null,
	});

	const todayAttendance = attendance.find((att) =>
		isToday(parseISO(att.punchIn))
	);
	const todayReport = reports.find((report) =>
		isToday(parseISO(report.reportDate))
	);

	const showToast = (
		title: string,
		description: string,
		variant: 'default' | 'destructive' = 'default'
	) => {
		setToast({ show: true, title, description, variant });
		setTimeout(() => setToast(null), 5000);
	};

	const fetchAttendance = async () => {
		try {
			setIsLoading((prev) => ({ ...prev, attendance: true }));
			const params: any = { page: attendancePage, limit };
			if (attendanceStartDate) params.startDate = attendanceStartDate;
			if (attendanceEndDate) params.endDate = attendanceEndDate;
			
			const response = await api.get('/attendance', { params });
			// Handle new paginated response structure
			const attendanceData = response.data.data || response.data;
			setAttendance(attendanceData);
			// Check if there's a next page by comparing returned items with limit
			setAttendanceHasNextPage(attendanceData.length === limit);
		} catch (err: any) {
			showToast(
				'Error fetching attendance',
				err.response?.data?.message || 'Please try again later',
				'destructive'
			);
		} finally {
			setIsLoading((prev) => ({ ...prev, attendance: false }));
		}
	};

	const fetchReports = async () => {
		try {
			setIsLoading((prev) => ({ ...prev, reports: true }));
			const params: any = { page: currentPage, limit };
			if (reportStartDate) params.startDate = reportStartDate;
			if (reportEndDate) params.endDate = reportEndDate;
			
			const response = await api.get('/reports', { params });
			// Handle new paginated response structure
			const reportsData = response.data.data || response.data;
			setReports(reportsData);
			// Check if there's a next page by comparing returned items with limit
			setHasNextPage(reportsData.length === limit);
		} catch (err: any) {
			console.error('Failed to fetch reports:', err);
			showToast(
				'Error fetching reports',
				'Could not verify report status',
				'destructive'
			);
		} finally {
			setIsLoading((prev) => ({ ...prev, reports: false }));
		}
	};

	useEffect(() => {
		fetchReports();
	}, [currentPage, reportStartDate, reportEndDate]);

	useEffect(() => {
		fetchAttendance();
	}, [attendancePage, attendanceStartDate, attendanceEndDate]);

	const handlePunchIn = async () => {
		try {
			setIsLoading((prev) => ({ ...prev, punchIn: true }));
			await api.post('/attendance/punch-in');
			// Refresh attendance after punch in, go to first page to show the new record
			setAttendancePage(1);
			// Explicitly fetch attendance data
			await fetchAttendance();
			showToast(
				'Punched in successfully',
				format(new Date(), 'MMM dd, yyyy h:mm a')
			);
		} catch (err: any) {
			showToast(
				'Punch in failed',
				err.response?.data?.message || 'Please try again',
				'destructive'
			);
		} finally {
			setIsLoading((prev) => ({ ...prev, punchIn: false }));
		}
	};

	const handlePunchOut = async (id: string) => {
		if (!todayReport) {
			setShowReportModal(true);
			return;
		}

		await performPunchOut(id);
	};

	const performPunchOut = async (id: string) => {
		try {
			setIsLoading((prev) => ({ ...prev, punchOut: true }));
			await api.post('/attendance/punch-out', { id });
			// Refresh attendance after punch out, go to first page to show the updated record
			setAttendancePage(1);
			// Explicitly fetch attendance data
			await fetchAttendance();
			showToast(
				'Punched out successfully',
				'Your attendance has been updated'
			);
		} catch (err: any) {
			showToast(
				'Punch out failed',
				err.response?.data?.message || 'Please try again',
				'destructive'
			);
		} finally {
			setIsLoading((prev) => ({ ...prev, punchOut: false }));
		}
	};

	const handleReportSubmit = async () => {
		try {
			setIsLoading((prev) => ({ ...prev, submittingReport: true }));

			const formData = new FormData();
			formData.append('reportDate', reportData.reportDate);
			formData.append('description', reportData.description);
			if (reportData.screenshot1)
				formData.append('screenshot1', reportData.screenshot1);
			if (reportData.screenshot2)
				formData.append('screenshot2', reportData.screenshot2);
			if (reportData.screenshot3)
				formData.append('screenshot3', reportData.screenshot3);

			await api.post('/reports/submit', formData, {
				headers: { 'Content-Type': 'multipart/form-data' },
			});

			// Refresh reports after submission, go to first page to show the new report
			setCurrentPage(1);
			showToast('Report submitted', 'Your daily report has been submitted');

			setShowReportModal(false);
			setReportData({
				reportDate: new Date().toISOString().split('T')[0],
				description: '',
				screenshot1: null,
				screenshot2: null,
				screenshot3: null,
			});

			// Refresh reports after submission
			await fetchReports();
			
			if (todayAttendance) {
				await performPunchOut(todayAttendance.id);
			}
		} catch (err: any) {
			showToast(
				'Report submission failed',
				err.response?.data?.message || 'Please try again',
				'destructive'
			);
		} finally {
			setIsLoading((prev) => ({ ...prev, submittingReport: false }));
		}
	};

	const handleFileChange = (
		e: React.ChangeEvent<HTMLInputElement>,
		field: 'screenshot1' | 'screenshot2' | 'screenshot3'
	) => {
		if (e.target.files && e.target.files[0]) {
			setReportData((prev) => ({ ...prev, [field]: e.target.files![0] }));
		}
	};

	const calculateHoursWorked = (attendance: Attendance) => {
		if (!attendance.punchOut) return 'Not available';
		const start = parseISO(attendance.punchIn);
		const end = parseISO(attendance.punchOut);
		const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
		return `${hours.toFixed(2)} hours`;
	};

	return (
		<div className='max-w-4xl mx-auto px-4 py-8'>
			{/* Toast notification */}
			{toast && (
				<div
					className={`fixed top-4 right-4 p-4 rounded-md shadow-lg z-50 ${
						toast.variant === 'destructive'
							? 'bg-red-100 dark:bg-red-900 text-red-900 dark:text-red-100'
							: 'bg-green-100 dark:bg-green-900 text-green-900 dark:text-green-100'
					}`}
				>
					<div className='flex items-start gap-3'>
						{toast.variant === 'destructive' ? (
							<AlertCircle className='h-5 w-5 mt-0.5' />
						) : (
							<CheckCircle2 className='h-5 w-5 mt-0.5' />
						)}
						<div>
							<p className='font-medium'>{toast.title}</p>
							<p className='text-sm'>{toast.description}</p>
						</div>
					</div>
				</div>
			)}

			<div className='flex items-center gap-3 mb-8'>
				<Clock className='w-8 h-8 text-blue-600 dark:text-blue-400' />
				<h1 className='text-3xl font-bold dark:text-white'>Attendance</h1>
			</div>

			<div className='grid gap-6'>
				{/* Current Status Card */}
				<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700'>
					<div className='border-b border-gray-200 dark:border-gray-700 p-4'>
						<h2 className='text-xl font-semibold'>Today's Status</h2>
					</div>
					<div className='p-4'>
						{isLoading.attendance || isLoading.reports ? (
							<div className='bg-gray-200 dark:bg-gray-700 animate-pulse rounded-md h-10 w-full' />
						) : (
							<div className='space-y-4'>
								<div className='flex items-center justify-between'>
									<div>
										<p className='text-sm text-gray-500 dark:text-gray-400'>
											{format(new Date(), 'EEEE, MMMM do')}
										</p>
										{todayAttendance ? (
											<div className='space-y-1'>
												<p className='font-medium dark:text-white'>
													Punched in at{' '}
													{format(parseISO(todayAttendance.punchIn), 'h:mm a')}
												</p>
												{todayAttendance.punchOut && (
													<p className='font-medium dark:text-white'>
														Punched out at{' '}
														{format(
															parseISO(todayAttendance.punchOut),
															'h:mm a'
														)}
													</p>
												)}
											</div>
										) : (
											<p className='text-gray-500 dark:text-gray-400'>
												Not punched in today
											</p>
										)}
									</div>

									{todayAttendance ? (
										!todayAttendance.punchOut ? (
											<button
												onClick={() => handlePunchOut(todayAttendance.id)}
												disabled={isLoading.punchOut}
												className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center gap-2 ${
													isLoading.punchOut
														? 'bg-red-400'
														: 'bg-red-600 hover:bg-red-700'
												} text-white`}
											>
												{isLoading.punchOut ? (
													<Loader2 className='h-4 w-4 animate-spin' />
												) : (
													<Clock className='h-4 w-4' />
												)}
												Punch Out
											</button>
										) : (
											<div className='flex items-center gap-2 text-green-500 dark:text-green-400'>
												<CheckCircle2 className='h-4 w-4' />
												<span>Completed</span>
											</div>
										)
									) : (
										<button
											onClick={handlePunchIn}
											disabled={isLoading.punchIn}
											className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center gap-2 ${
												isLoading.punchIn
													? 'bg-blue-400'
													: 'bg-blue-600 hover:bg-blue-700'
											} text-white`}
										>
											{isLoading.punchIn ? (
												<Loader2 className='h-4 w-4 animate-spin' />
											) : (
												<Clock className='h-4 w-4' />
											)}
											Punch In
										</button>
									)}
								</div>
							</div>
						)}
					</div>
				</div>

				{/* Report History and Attendance History - Side by Side */}
				<div className='grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-4'>
					{/* Report History Section */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 lg:border-r lg:border-r-gray-300 lg:dark:border-r-gray-600 lg:pr-4'>
						<div className='border-b border-gray-200 dark:border-gray-700 p-4'>
							<h2 className='text-xl font-semibold mb-3'>Report History</h2>
							<div className='space-y-2'>
								<div className='flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400'>
									<Filter className='w-4 h-4' />
									<span>Date Filter:</span>
								</div>
								<div className='grid grid-cols-2 gap-2'>
									<div>
										<label className='block text-xs text-gray-500 dark:text-gray-400 mb-1'>
											Start Date
										</label>
										<input
											type='date'
											value={reportStartDate}
											onChange={(e) => {
												setReportStartDate(e.target.value);
												setCurrentPage(1);
											}}
											className='w-full p-2 text-sm bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										/>
									</div>
									<div>
										<label className='block text-xs text-gray-500 dark:text-gray-400 mb-1'>
											End Date
										</label>
										<input
											type='date'
											value={reportEndDate}
											onChange={(e) => {
												setReportEndDate(e.target.value);
												setCurrentPage(1);
											}}
											className='w-full p-2 text-sm bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										/>
									</div>
								</div>
								{(reportStartDate || reportEndDate) && (
									<button
										onClick={() => {
											setReportStartDate('');
											setReportEndDate('');
											setCurrentPage(1);
										}}
										className='text-xs text-blue-600 dark:text-blue-400 hover:underline'
									>
										Clear Filter
									</button>
								)}
							</div>
						</div>
					<div className='p-4'>
						{isLoading.reports ? (
							<div className='space-y-4'>
								{[...Array(3)].map((_, i) => (
									<div
										key={i}
										className='bg-gray-200 dark:bg-gray-700 animate-pulse rounded-md h-16 w-full'
									/>
								))}
							</div>
						) : reports.length === 0 ? (
							<div className='text-center py-8 text-gray-500 dark:text-gray-400'>
								No reports submitted yet
							</div>
						) : (
							<div className='space-y-4'>
								{reports.map((report, index) => (
									<div
										key={report.id}
										className={`border-b border-gray-200 dark:border-gray-700 pb-4 ${
											index % 2 === 0 ? 'bg-gray-50 dark:bg-gray-900/50' : ''
										} p-4 rounded-lg`}
									>
										<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
											<div>
												<div className='flex items-center gap-2 text-gray-600 dark:text-gray-300 mb-2'>
													<Calendar className='w-4 h-4' />
													<p className='text-sm'>
														<span className='font-medium text-gray-900 dark:text-gray-100'>
															Date:
														</span>{' '}
														{new Date(report.reportDate).toLocaleDateString()}
													</p>
												</div>
											</div>
											<div>
												<p className='text-sm text-gray-600 dark:text-gray-300'>
													<span className='font-medium text-gray-900 dark:text-gray-100'>
														Description:
													</span>{' '}
													{report.description}
												</p>
											</div>
											<div className='flex gap-2 flex-wrap'>
												{report.screenshot1 && (
													<a
														href={`${BACKEND_URL}/uploads/${report.screenshot1
															.split('/')
															.pop()}`}
														target='_blank'
														rel='noopener noreferrer'
													>
														<img
															src={`${BACKEND_URL}/uploads/${report.screenshot1
																.split('/')
																.pop()}`}
															alt='Screenshot 1'
															className='w-16 h-16 md:w-20 md:h-20 object-cover rounded-lg hover:scale-105 transition-transform duration-200'
														/>
													</a>
												)}
												{report.screenshot2 && (
													<a
														href={`${BACKEND_URL}/uploads/${report.screenshot2
															.split('/')
															.pop()}`}
														target='_blank'
														rel='noopener noreferrer'
													>
														<img
															src={`${BACKEND_URL}/uploads/${report.screenshot2
																.split('/')
																.pop()}`}
															alt='Screenshot 2'
															className='w-16 h-16 md:w-20 md:h-20 object-cover rounded-lg hover:scale-105 transition-transform duration-200'
														/>
													</a>
												)}
												{report.screenshot3 && (
													<a
														href={`${BACKEND_URL}/uploads/${report.screenshot3
															.split('/')
															.pop()}`}
														target='_blank'
														rel='noopener noreferrer'
													>
														<img
															src={`${BACKEND_URL}/uploads/${report.screenshot3
																.split('/')
																.pop()}`}
															alt='Screenshot 3'
															className='w-16 h-16 md:w-20 md:h-20 object-cover rounded-lg hover:scale-105 transition-transform duration-200'
														/>
													</a>
												)}
											</div>
										</div>
									</div>
								))}
							</div>
						)}
						{/* Pagination Controls */}
						{(reports.length > 0 || currentPage > 1) && (
							<div className='flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-700'>
								<button
									onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
									disabled={currentPage === 1}
									className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300 dark:disabled:bg-gray-600 dark:disabled:text-gray-400 transition-all duration-200'
								>
									<ChevronLeft className='w-4 h-4' />
									Previous
								</button>
								<span className='text-sm text-gray-600 dark:text-gray-400'>
									Page {currentPage}
								</span>
								<button
									onClick={() => setCurrentPage((prev) => prev + 1)}
									disabled={!hasNextPage}
									className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300 dark:disabled:bg-gray-600 dark:disabled:text-gray-400 transition-all duration-200'
								>
									Next
									<ChevronRight className='w-4 h-4' />
								</button>
							</div>
						)}
					</div>
					</div>

					{/* Attendance History */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 lg:pl-4'>
						<div className='border-b border-gray-200 dark:border-gray-700 p-4'>
							<h2 className='text-xl font-semibold mb-3'>Attendance History</h2>
							<div className='space-y-2'>
								<div className='flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400'>
									<Filter className='w-4 h-4' />
									<span>Date Filter:</span>
								</div>
								<div className='grid grid-cols-2 gap-2'>
									<div>
										<label className='block text-xs text-gray-500 dark:text-gray-400 mb-1'>
											Start Date
										</label>
										<input
											type='date'
											value={attendanceStartDate}
											onChange={(e) => {
												setAttendanceStartDate(e.target.value);
												setAttendancePage(1);
											}}
											className='w-full p-2 text-sm bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										/>
									</div>
									<div>
										<label className='block text-xs text-gray-500 dark:text-gray-400 mb-1'>
											End Date
										</label>
										<input
											type='date'
											value={attendanceEndDate}
											onChange={(e) => {
												setAttendanceEndDate(e.target.value);
												setAttendancePage(1);
											}}
											className='w-full p-2 text-sm bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										/>
									</div>
								</div>
								{(attendanceStartDate || attendanceEndDate) && (
									<button
										onClick={() => {
											setAttendanceStartDate('');
											setAttendanceEndDate('');
											setAttendancePage(1);
										}}
										className='text-xs text-blue-600 dark:text-blue-400 hover:underline'
									>
										Clear Filter
									</button>
								)}
							</div>
						</div>
					<div className='p-4'>
						{isLoading.attendance ? (
							<div className='space-y-4'>
								{[...Array(3)].map((_, i) => (
									<div
										key={i}
										className='bg-gray-200 dark:bg-gray-700 animate-pulse rounded-md h-16 w-full'
									/>
								))}
							</div>
						) : attendance.length === 0 ? (
							<div className='text-center py-8 text-gray-500 dark:text-gray-400'>
								No attendance records found
							</div>
						) : (
							<div className='space-y-4'>
								{attendance.map((att) => (
									<div
										key={att.id}
										className='flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors'
									>
										<div>
											<p className='font-medium dark:text-white'>
												{format(parseISO(att.punchIn), 'MMM dd, yyyy')}
											</p>
											<div className='text-sm text-gray-500 dark:text-gray-400'>
												<span className='text-blue-600 dark:text-blue-400'>
													{format(parseISO(att.punchIn), 'h:mm a')}
												</span>
												{att.punchOut ? (
													<>
														<span className='mx-2'>→</span>
														<span className='text-blue-600 dark:text-blue-400'>
															{format(parseISO(att.punchOut), 'h:mm a')}
														</span>
													</>
												) : (
													<span className='ml-2 text-orange-500 dark:text-orange-400'>
														(Not punched out)
													</span>
												)}
											</div>
										</div>
										{att.punchOut && (
											<div className='text-sm bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full'>
												{calculateHoursWorked(att)}
											</div>
										)}
									</div>
								))}
							</div>
						)}
						{/* Attendance Pagination Controls */}
						{(attendance.length > 0 || attendancePage > 1) && (
							<div className='flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-700'>
								<button
									onClick={() => setAttendancePage((prev) => Math.max(1, prev - 1))}
									disabled={attendancePage === 1}
									className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300 dark:disabled:bg-gray-600 dark:disabled:text-gray-400 transition-all duration-200'
								>
									<ChevronLeft className='w-4 h-4' />
									Previous
								</button>
								<span className='text-sm text-gray-600 dark:text-gray-400'>
									Page {attendancePage}
								</span>
								<button
									onClick={() => setAttendancePage((prev) => prev + 1)}
									disabled={!attendanceHasNextPage}
									className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:hover:bg-gray-300 dark:disabled:bg-gray-600 dark:disabled:text-gray-400 transition-all duration-200'
								>
									Next
									<ChevronRight className='w-4 h-4' />
								</button>
							</div>
						)}
					</div>
					</div>
				</div>
			</div>

			{/* Report Submission Modal */}
			<Dialog
				open={showReportModal}
				onClose={() => setShowReportModal(false)}
				className='relative z-50'
			>
				<div
					className='fixed inset-0 bg-black/30'
					aria-hidden='true'
				/>
				<div className='fixed inset-0 flex items-center justify-center p-4'>
					<Dialog.Panel className='w-full max-w-2xl rounded-lg bg-white dark:bg-gray-800 p-6 shadow-xl'>
						<div className='flex justify-between items-start mb-4'>
							<Dialog.Title className='text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2'>
								<ImageIcon className='w-5 h-5 text-blue-600' />
								Submit Daily Report
							</Dialog.Title>
							<button
								onClick={() => setShowReportModal(false)}
								className='text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='space-y-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Report Date
								</label>
								<input
									type='date'
									value={reportData.reportDate}
									onChange={(e) =>
										setReportData({ ...reportData, reportDate: e.target.value })
									}
									className='w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200'
									required
								/>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Description
								</label>
								<textarea
									value={reportData.description}
									onChange={(e) =>
										setReportData({
											...reportData,
											description: e.target.value,
										})
									}
									className='w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 resize-none h-32'
									required
									placeholder='What did you work on today?'
								/>
							</div>

							<div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
								{(['screenshot1', 'screenshot2', 'screenshot3'] as const).map(
									(field, index) => (
										<div key={field}>
											<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
												Screenshot {index + 1}
											</label>
											<div className='relative'>
												<input
													type='file'
													accept='image/*'
													onChange={(e) => handleFileChange(e, field)}
													className='absolute inset-0 w-full h-full opacity-0 cursor-pointer'
													id={field}
												/>
												<label
													htmlFor={field}
													className='block w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors'
												>
													<div className='flex flex-col items-center justify-center text-center'>
														<ImageIcon className='w-5 h-5 mb-1 text-gray-400' />
														<span className='text-sm text-gray-500 dark:text-gray-400'>
															{reportData[field]
																? reportData[field]!.name
																: `Click to upload ${index + 1}`}
														</span>
													</div>
												</label>
											</div>
										</div>
									)
								)}
							</div>

							<div className='flex justify-end gap-3 pt-4'>
								<button
									type='button'
									onClick={() => setShowReportModal(false)}
									className='px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors'
								>
									Cancel
								</button>
								<button
									type='button'
									onClick={handleReportSubmit}
									disabled={
										isLoading.submittingReport || !reportData.description
									}
									className='px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2'
								>
									{isLoading.submittingReport ? (
										<Loader2 className='w-4 h-4 animate-spin' />
									) : (
										<Send className='w-4 h-4' />
									)}
									Submit & Punch Out
								</button>
							</div>
						</div>
					</Dialog.Panel>
				</div>
			</Dialog>
		</div>
	);
};

export default PunchInOut;