import { useState, useEffect, useMemo, useRef } from 'react';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';
import {
	User,
	Clock,
	Calendar as CalendarIcon,
	Search,
	Download,
	Filter,
	X,
} from 'lucide-react';
import {
	format,
	parseISO,
	isSameDay,
	eachDayOfInterval,
	isValid,
	differenceInMinutes,
	isToday,
	isPast,
	getDay,
	startOfMonth,
	endOfMonth,
} from 'date-fns';

interface AttendanceRecord {
	id: string;
	employeeName: string;
	employeeEmail: string;
	employeeId: string;
	punchIn: string;
	punchOut: string | null;
	status: string; // 'PRESENT', 'ABSENT', 'HALF_DAY', 'OVERTIME', 'UNMARKED'
	isAdminMarkedHalfDay?: boolean;
	isAdminMarkedOvertime?: boolean;
}

interface GroupedAttendance {
	date: string;
	records: AttendanceRecord[];
}

interface Employee {
	id: string;
	name: string;
	email: string;
	teamId: string;
}

const AttendanceReport = () => {
	const user = useSelector((state: AppRootState) => state.auth.user);
	const [attendanceData, setAttendanceData] = useState<GroupedAttendance[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedEmployee, setSelectedEmployee] = useState<string>('');
	const [selectedMonth, setSelectedMonth] = useState<string>(
		new Date().toISOString().slice(0, 7)
	);
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedDate, setSelectedDate] = useState<string | null>(null);

	// Export modal state
	const [exportModalOpen, setExportModalOpen] = useState(false);
	const [exportMonth, setExportMonth] = useState(selectedMonth);
	const [exportEmployees, setExportEmployees] = useState<string[]>([]); // array of employee emails
	const [includeSummary, setIncludeSummary] = useState(true);
	const [exportLoading, setExportLoading] = useState(false);
	const exportModalRef = useRef<HTMLDivElement>(null);

	// Admin mark attendance modal
	const [markModalOpen, setMarkModalOpen] = useState(false);
	const [markDate, setMarkDate] = useState<string | null>(null);
	const [markEmployeeId, setMarkEmployeeId] = useState<string>('');
	const [markStatus, setMarkStatus] = useState<
		'present' | 'absent' | 'half_day' | 'overtime'
	>('present');
	const [markLoading, setMarkLoading] = useState(false);

	// Close export modal on outside click
	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (
				exportModalRef.current &&
				!exportModalRef.current.contains(event.target as Node)
			) {
				setExportModalOpen(false);
			}
		}
		if (exportModalOpen) {
			document.addEventListener('mousedown', handleClickOutside);
			return () =>
				document.removeEventListener('mousedown', handleClickOutside);
		}
	}, [exportModalOpen]);

	// Fetch data function - extracted to be reusable
	const fetchData = async () => {
		setLoading(true);
		try {
			const token = localStorage.getItem('token');
			if (!token) throw new Error('No authentication token found');

			const employeeResponse = await api.get('/employees', {
				headers: { Authorization: `Bearer ${token}` },
			});
			let visibleEmployees = employeeResponse.data;
			if (user?.role === 'teamLead' && user?.teamIds?.length) {
				visibleEmployees = employeeResponse.data.filter((emp: Employee) =>
					user?.teamIds?.includes(emp.teamId)
				);
			}
			setEmployees(visibleEmployees);

			const employeeIds =
				user?.role === 'teamLead' && user?.teamIds?.length
					? visibleEmployees.map((e: any) => e.id).join(',')
					: undefined;

			const attendanceResponse = await api.get('/attendance/report', {
				headers: { Authorization: `Bearer ${token}` },
				params: { employeeIds },
			});

			let records: AttendanceRecord[] =
				attendanceResponse.data.attendances || [];

			if (user?.role === 'teamLead' && user?.teamIds?.length) {
				const visibleEmployeeIds = visibleEmployees.map((e: any) => e.id);
				records = records.filter((record) =>
					visibleEmployeeIds.includes(record.employeeId)
				);
			}

			if (selectedEmployee) {
				records = records.filter(
					(record) => record.employeeEmail === selectedEmployee
				);
			}

			const grouped = records.reduce((acc: GroupedAttendance[], record) => {
				const punchInDate = parseISO(record.punchIn);
				if (!isValid(punchInDate)) {
					console.warn('Invalid date for record:', record);
					return acc;
				}
				const date = format(punchInDate, 'yyyy-MM-dd');
				const existingGroup = acc.find((group) => group.date === date);
				if (existingGroup) {
					existingGroup.records.push(record);
				} else {
					acc.push({ date, records: [record] });
				}
				return acc;
			}, []);

			const filteredGrouped = grouped.filter((group) =>
				group.date.startsWith(selectedMonth)
			);

			setAttendanceData(filteredGrouped);
			setError(null);
		} catch (err: any) {
			setError(
				err.response?.data?.message ||
					err.message ||
					'Failed to fetch attendance report'
			);
		} finally {
			setLoading(false);
		}
	};

	// Fetch data (original logic)
	useEffect(() => {
		fetchData();
	}, [selectedEmployee, selectedMonth, user]);


	// Get days in month
	const daysInMonth = useMemo(() => {
		const [year, month] = selectedMonth.split('-').map(Number);
		const start = new Date(year, month - 1, 1);
		const end = new Date(year, month, 0);
		return eachDayOfInterval({ start, end });
	}, [selectedMonth]);

	const firstDayDate = daysInMonth[0] || new Date();
	const padDays = getDay(firstDayDate); // 0 = Sunday

	// Get attendance for day
	const getAttendanceForDay = useMemo(
		() => (date: Date) => {
			const dateStr = format(date, 'yyyy-MM-dd');
			const group = attendanceData.find((g) => g.date === dateStr);
			if (!group) return [];
			return group.records.filter(
				(record) =>
					record.employeeName
						.toLowerCase()
						.includes(searchQuery.toLowerCase()) ||
					record.employeeEmail.toLowerCase().includes(searchQuery.toLowerCase())
			);
		},
		[attendanceData, searchQuery]
	);

	const filteredEmployeesForDropdown = useMemo(() => employees, [employees]);

	const getStatus = (record: AttendanceRecord) => {
		// If admin marked it, use that status
		if (record.status && record.status !== 'UNMARKED') {
			if (record.status === 'PRESENT') return 'Present';
			if (record.status === 'ABSENT') return 'Absent';
			// Check if it's admin-marked half day
			if (record.status === 'HALF_DAY' && record.isAdminMarkedHalfDay) return 'Half Day';
			if (record.status === 'HALF_DAY') return 'Half Day';
			// Check if it's admin-marked overtime
			if (record.status === 'OVERTIME' && record.isAdminMarkedOvertime) return 'Overtime';
			if (record.status === 'OVERTIME') return 'Overtime';
		}

		// Otherwise infer from punchIn/punchOut
		const punchInDate = parseISO(record.punchIn);
		if (record.punchOut) return 'Present';
		if (isToday(punchInDate)) return 'Incomplete';
		if (isPast(punchInDate)) return 'Absent';
		return 'Unknown';
	};

	const getRecordsForSelectedDate = () => {
		if (!selectedDate) return [];
		const group = attendanceData.find((g) => g.date === selectedDate);
		if (!group) return [];
		return group.records.filter(
			(record) =>
				record.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
				record.employeeEmail.toLowerCase().includes(searchQuery.toLowerCase())
		);
	};

	const clearDateFilter = () => setSelectedDate(null);

	const openMarkModalForDate = (dateStr: string) => {
		setMarkDate(dateStr);
		setMarkStatus('present');
		setMarkEmployeeId('');
		// Default to currently selected employee if any
		if (selectedEmployee) {
			const emp = employees.find((e) => e.email === selectedEmployee);
			if (emp) {
				setMarkEmployeeId(emp.id);
			}
		}
		setMarkModalOpen(true);
	};

	const handleMarkAttendanceSubmit = async () => {
		if (!markDate || !markEmployeeId) return;
		setMarkLoading(true);
		try {
			await api.post('/attendance/admin/mark', {
				employeeId: markEmployeeId,
				date: markDate,
				status: markStatus,
			});
			// Refresh data immediately after marking
			await fetchData();
			setMarkModalOpen(false);
			setMarkLoading(false);
		} catch (err: any) {
			console.error('Failed to mark attendance', err);
			alert(
				err?.response?.data?.message ||
					'Failed to mark attendance. Please try again.'
			);
			setMarkLoading(false);
		}
	};

	// Export CSV logic (updated with strict month filtering)
	function arrayToCsv(data: string[][]) {
		return data
			.map((row) =>
				row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')
			)
			.join('\r\n');
	}

	function downloadCsv(rows: string[][], filename: string) {
		const blob = new Blob([arrayToCsv(rows)], { type: 'text/csv' });
		const url = window.URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => window.URL.revokeObjectURL(url), 500);
	}

	const handleExportSubmit = async () => {
		if (!exportMonth || exportEmployees.length === 0) {
			alert('Please select a month and at least one employee.');
			return;
		}
		setExportLoading(true);
		try {
			const token = localStorage.getItem('token');
			if (!token) throw new Error('No authentication token found');

			// Fetch all attendance for the selected employees (no date param, as per original API)
			const response = await api.get('/attendance/report', {
				headers: { Authorization: `Bearer ${token}` },
				params: {
					employeeIds: exportEmployees
						.map((email) => employees.find((e) => e.email === email)?.id)
						.join(','),
				},
			});

			let records: AttendanceRecord[] = response.data.attendances || [];

			// Strict client-side filter to selected month
			const [year, month] = exportMonth.split('-').map(Number);
			const startDate = startOfMonth(new Date(year, month - 1));
			const endDate = endOfMonth(new Date(year, month - 1));
			records = records.filter((rec) => {
				const punchInDate = parseISO(rec.punchIn);
				return (
					punchInDate >= startDate &&
					punchInDate <= endDate &&
					exportEmployees.includes(rec.employeeEmail)
				);
			});

			// Prepare CSV rows with standardized date format
			let csvRows: string[][] = [
				[
					'Employee Name',
					'Employee Email',
					'Date',
					'Punch In',
					'Punch Out',
					'Hours Worked',
					'Status',
				],
			];

			const summaries: {
				[email: string]: {
					totalHours: number;
					presentDays: number;
					absentDays: number;
					lateArrivals: number;
				};
			} = {};
			records.forEach((rec) => {
				console.log(
					'date format here is ',
					format(parseISO(rec.punchIn), 'yyyy-MM-dd')
				);
				const hoursWorked =
					rec.punchIn && rec.punchOut
						? (
								differenceInMinutes(
									parseISO(rec.punchOut),
									parseISO(rec.punchIn)
								) / 60
						  ).toFixed(2)
						: '0';
				csvRows.push([
					rec.employeeName,
					rec.employeeEmail,
					format(parseISO(rec.punchIn), 'yyyy-MM-dd'), 
					format(parseISO(rec.punchIn), 'HH:mm'),
					rec.punchOut ? format(parseISO(rec.punchOut), 'HH:mm') : '',
					hoursWorked,
					getStatus(rec),
				]);

				// Compute summary per employee
				if (!summaries[rec.employeeEmail]) {
					summaries[rec.employeeEmail] = {
						totalHours: 0,
						presentDays: 0,
						absentDays: 0,
						lateArrivals: 0,
					};
				}
				if (rec.punchOut) {
					summaries[rec.employeeEmail].presentDays += 1;
					summaries[rec.employeeEmail].totalHours += parseFloat(hoursWorked);
					const punchInTime = parseISO(rec.punchIn);
					if (
						punchInTime.getHours() > 9 ||
						(punchInTime.getHours() === 9 && punchInTime.getMinutes() > 15)
					) {
						summaries[rec.employeeEmail].lateArrivals += 1;
					}
				} else if (isPast(parseISO(rec.punchIn))) {
					summaries[rec.employeeEmail].absentDays += 1;
				}
			});

			// Add summary rows if checked
			if (includeSummary) {
				csvRows.push([]); // Blank row for separation
				csvRows.push([
					'Summary per Employee',
					'Total Hours',
					'Present Days',
					'Absent Days',
					'Late Arrivals',
				]);
				Object.entries(summaries).forEach(([email, sum]) => {
					csvRows.push([
						employees.find((e) => e.email === email)?.name || email,
						sum.totalHours.toFixed(2),
						sum.presentDays.toString(),
						sum.absentDays.toString(),
						sum.lateArrivals.toString(),
					]);
				});
			}

			downloadCsv(csvRows, `attendance-export-${exportMonth}.csv`);
			setExportModalOpen(false);
		} catch (err: any) {
			alert(err.message || 'Failed to export attendance.');
		} finally {
			setExportLoading(false);
		}
	};

	if (loading) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Clock className='animate-spin h-10 w-10 text-blue-600' />
			</div>
		);
	}

	if (error) {
		return (
			<div className='text-center p-8 text-red-500 bg-red-50 rounded-xl max-w-md mx-auto'>
				{error}
			</div>
		);
	}

	return (
		<div className='max-w-7xl mx-auto p-4 md:p-6'>
			{/* Header */}
			<div className='flex flex-col md:flex-row justify-between gap-4 mb-6'>
				<div className='flex items-center gap-3'>
					<div className='p-2 rounded-full bg-blue-50'>
						<User className='w-6 h-6 text-blue-600' />
					</div>
					<div>
						<h2 className='text-2xl font-bold text-gray-800'>
							Attendance Report
						</h2>
						<p className='text-gray-500'>
							{user?.role === 'teamLead'
								? 'Your Team Attendance'
								: 'All Employee Attendance'}
						</p>
					</div>
				</div>
				<button
					type='button'
					className='flex items-center gap-2 px-4 py-2 bg-blue-600 border border-blue-700 text-white rounded-lg shadow hover:bg-blue-700 transition font-semibold'
					onClick={() => setExportModalOpen(true)}
				>
					<Download className='w-4 h-4' />
					Export Attendance
				</button>
			</div>

			{/* Export Modal */}
			{exportModalOpen && (
				<div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
					<div
						ref={exportModalRef}
						className='bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 w-full max-w-md mx-4'
						role='dialog'
						aria-modal='true'
					>
						<div className='flex justify-between items-center mb-4'>
							<h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
								Export Attendance
							</h3>
							<button
								onClick={() => setExportModalOpen(false)}
								aria-label='Close'
							>
								<X className='w-5 h-5 text-gray-500 hover:text-gray-700' />
							</button>
						</div>
						<div className='space-y-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Select Month
								</label>
								<input
									type='month'
									value={exportMonth}
									onChange={(e) => setExportMonth(e.target.value)}
									className='w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white'
									required
								/>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'>
									Select Employees
								</label>
								<select
									multiple
									value={exportEmployees}
									onChange={(e) =>
										setExportEmployees(
											Array.from(
												e.target.selectedOptions,
												(option) => option.value
											)
										)
									}
									className='w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white max-h-32 overflow-y-auto'
									size={5}
								>
									{employees.map((emp) => (
										<option
											key={emp.id}
											value={emp.email}
										>
											{emp.name} ({emp.email})
										</option>
									))}
								</select>
								<p className='text-xs text-gray-500 mt-1'>
									Hold Ctrl/Cmd to select multiple
								</p>
							</div>
							<div className='flex items-center'>
								<input
									type='checkbox'
									checked={includeSummary}
									onChange={(e) => setIncludeSummary(e.target.checked)}
									className='h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded'
								/>
								<label className='ml-2 text-sm text-gray-700 dark:text-gray-300'>
									Include Summary (totals per employee)
								</label>
							</div>
						</div>
						<div className='flex justify-end gap-2 mt-6'>
							<button
								onClick={() => setExportModalOpen(false)}
								className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300'
								disabled={exportLoading}
							>
								Cancel
							</button>
							<button
								onClick={handleExportSubmit}
								className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50'
								disabled={
									exportLoading || !exportMonth || exportEmployees.length === 0
								}
							>
								{exportLoading ? 'Exporting...' : 'Export CSV'}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Filters and Search */}
			<div className='bg-white rounded-xl shadow-sm p-4 mb-6'>
				<div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
					<div className='md:col-span-2'>
						<div className='relative'>
							<Search className='absolute left-3 top-3 w-4 h-4 text-gray-400' />
							<input
								type='text'
								placeholder='Search employees...'
								className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
							/>
						</div>
					</div>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Employee
						</label>
						<select
							value={selectedEmployee}
							onChange={(e) => setSelectedEmployee(e.target.value)}
							className='w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
						>
							<option value=''>All Employees</option>
							{filteredEmployeesForDropdown.map((emp) => (
								<option
									key={emp.id}
									value={emp.email}
								>
									{emp.name}
								</option>
							))}
						</select>
					</div>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Month
						</label>
						<input
							type='month'
							value={selectedMonth}
							onChange={(e) => setSelectedMonth(e.target.value)}
							className='w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
						/>
					</div>
				</div>

				{/* Date filter */}
				<div className='mt-4 flex items-center'>
					<div className='flex items-center mr-4'>
						<Filter className='w-4 h-4 text-gray-500 mr-2' />
						<span className='text-sm text-gray-600'>Date Filter:</span>
					</div>
					<div className='flex flex-wrap gap-2'>
						<input
							type='date'
							value={selectedDate || ''}
							onChange={(e) => setSelectedDate(e.target.value)}
							max={format(new Date(), 'yyyy-MM-dd')}
							className='p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
						/>
						{selectedDate && (
							<button
								onClick={clearDateFilter}
								className='px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm'
							>
								Clear Date
							</button>
						)}
					</div>
				</div>
			</div>

			

			{/* Calendar View */}
			<div className='mb-6'>
				<div className='flex justify-between items-center mb-3'>
					<h3 className='text-lg font-semibold text-gray-800'>
						Monthly Calendar View
					</h3>
					<div className='flex items-center gap-3'>
						{user?.role === 'Admin' && (
							<button
								type='button'
								onClick={() => {
									const dateToEdit = selectedDate || `${selectedMonth}-01`;
									openMarkModalForDate(dateToEdit);
								}}
								className='px-3 py-1.5 text-sm font-medium bg-white border border-gray-300 text-gray-800 rounded-lg hover:bg-gray-50 transition-colors'
								title='Open Mark Attendance'
							>
								Modify Attendance
							</button>
						)}
						{selectedDate && (
							<div className='text-sm text-gray-600'>
								Showing: {format(parseISO(selectedDate), 'MMM dd, yyyy')}
								<button
									onClick={clearDateFilter}
									className='ml-2 text-blue-600 hover:underline'
								>
									(Clear)
								</button>
							</div>
						)}
					</div>
				</div>
				<div className='grid grid-cols-7 gap-1 mb-2'>
					{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
						<div
							key={day}
							className='text-center text-sm font-medium text-gray-500 py-2'
						>
							{day}
						</div>
					))}
				</div>
				<div className='grid grid-cols-7 gap-1'>
					{Array.from({ length: padDays }).map((_, i) => (
						<div key={`pad-${i}`} />
					))}
					{daysInMonth.map((date) => {
						const dateStr = format(date, 'yyyy-MM-dd');
						const attendance = getAttendanceForDay(date);
						const dayNumber = format(date, 'd');
						const isTodayFlag = isSameDay(date, new Date());
						const isPastDate = isPast(date) && !isTodayFlag;
						if (selectedDate && selectedDate !== dateStr) return null;
						return (
							<div
								key={dateStr}
								className={`
                  min-h-20 p-2 border rounded-lg cursor-pointer
                  ${
										attendance.length > 0
											? 'bg-green-50 border-green-200'
											: isPastDate
											? 'bg-red-50 border-red-200'
											: 'bg-gray-50 border-gray-200'
									}
                  ${isTodayFlag ? 'ring-2 ring-blue-500' : ''}
                `}
								onClick={() => {
									setSelectedDate(dateStr);
									// Only admins / non-Employees can mark attendance
									if (user?.role && user.role !== 'Employee') {
										openMarkModalForDate(dateStr);
									}
								}}
							>
								<div className='flex justify-between'>
									<span
										className={`text-sm font-medium ${
											isTodayFlag ? 'text-blue-600' : 'text-gray-700'
										}`}
									>
										{dayNumber}
									</span>
									{attendance.length > 0 && (
										<span className='bg-green-100 text-green-800 text-xs px-1.5 py-0.5 rounded-full'>
											{attendance.length}
										</span>
									)}
									{isPastDate && attendance.length === 0 && (
										<span className='bg-red-100 text-red-800 text-xs px-1.5 py-0.5 rounded-full'>
											Absent
										</span>
									)}
								</div>
								{attendance.length > 0 && (
									<div className='mt-1 space-y-1'>
										{attendance.slice(0, 2).map((record) => {
											const status = getStatus(record);
											return (
												<div
													key={record.id}
													className='text-xs truncate'
												>
													<div className='font-medium truncate'>
														{record.employeeName.split(' ')[0]}
													</div>
													<div className='text-gray-500'>
														{format(parseISO(record.punchIn), 'HH:mm')}
														{record.punchOut
															? ` - ${format(
																	parseISO(record.punchOut),
																	'HH:mm'
															  )}`
															: ' (Not punched out)'}
													</div>
														<div
															className={`inline-block mt-0.5 px-1 rounded ${
																status === 'Present'
																	? 'bg-green-100 text-green-800'
																	: status === 'Incomplete'
																	? 'bg-yellow-100 text-yellow-800'
																	: status === 'Half Day'
																	? 'bg-blue-100 text-blue-800'
																	: status === 'Overtime'
																	? 'bg-purple-100 text-purple-800'
																	: 'bg-red-100 text-red-800'
															}`}
														>
															{status}
														</div>
												</div>
											);
										})}
										{attendance.length > 2 && (
											<div className='text-xs text-gray-500'>
												+{attendance.length - 2} more
											</div>
										)}
									</div>
								)}
								{isPastDate && attendance.length === 0 && (
									<div className='mt-1 text-xs text-red-600'>
										No attendance recorded
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			{/* Attendance List */}
			<div className='bg-white rounded-xl shadow-sm overflow-hidden'>
				<div className='border-b border-gray-200'>
					<div className='grid grid-cols-12 px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider'>
						<div className='col-span-4'>Employee</div>
						<div className='col-span-3'>Date</div>
						<div className='col-span-3'>Time</div>
						<div className='col-span-2 text-right'>Status</div>
					</div>
				</div>
				<div className='divide-y divide-gray-100'>
					{attendanceData.length === 0 ? (
						<div className='text-center py-12'>
							<p className='text-gray-500'>
								No attendance records found for the selected criteria
							</p>
						</div>
					) : (
						(selectedDate
							? getRecordsForSelectedDate()
							: attendanceData.flatMap((group) => group.records)
						)
							.filter(
								(record) =>
									record.employeeName
										.toLowerCase()
										.includes(searchQuery.toLowerCase()) ||
									record.employeeEmail
										.toLowerCase()
										.includes(searchQuery.toLowerCase())
							)
							.map((record) => {
								const status = getStatus(record);
								return (
									<div
										key={record.id}
										className='grid grid-cols-12 px-4 py-3 hover:bg-gray-50'
									>
										<div className='col-span-4 flex items-center'>
											<div className='bg-gray-200 border-2 border-dashed rounded-xl w-10 h-10' />
											<div className='ml-3'>
												<div className='font-medium text-gray-900'>
													{record.employeeName}
												</div>
												<div className='text-sm text-gray-500'>
													{record.employeeEmail}
												</div>
											</div>
										</div>
										<div className='col-span-3 flex items-center'>
											<CalendarIcon className='w-4 h-4 text-gray-400 mr-2' />
											<div>
												{format(parseISO(record.punchIn), 'MMM dd, yyyy')}
											</div>
										</div>
										<div className='col-span-3 flex items-center'>
											<Clock className='w-4 h-4 text-gray-400 mr-2' />
											<div>
												{format(parseISO(record.punchIn), 'HH:mm')}
												{record.punchOut
													? ` - ${format(parseISO(record.punchOut), 'HH:mm')}`
													: ' (Not punched out)'}
											</div>
										</div>
										<div className='col-span-2 flex justify-end'>
										<span
											className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
												status === 'Present'
													? 'bg-green-100 text-green-800'
													: status === 'Incomplete'
													? 'bg-yellow-100 text-yellow-800'
													: status === 'Half Day'
													? 'bg-blue-100 text-blue-800'
													: status === 'Overtime'
													? 'bg-purple-100 text-purple-800'
													: 'bg-red-100 text-red-800'
											}`}
										>
											{status}
										</span>
										</div>
									</div>
								);
							})
					)}
				</div>
			</div>

			{/* Legend */}
			<div className='mt-6 flex flex-wrap gap-4'>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-green-500 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>Present and punched out</span>
				</div>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-yellow-500 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>
						Today - Not punched out yet
					</span>
				</div>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-blue-500 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>Half Day (Admin Marked)</span>
				</div>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-purple-500 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>Overtime (Admin Marked)</span>
				</div>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-red-500 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>
						Past - Not punched out (Absent)
					</span>
				</div>
				<div className='flex items-center'>
					<div className='w-3 h-3 bg-gray-300 rounded-full mr-2'></div>
					<span className='text-sm text-gray-600'>No attendance record</span>
				</div>
			</div>

			{/* Admin Mark Attendance Modal */}
			{markModalOpen && (
				<div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
					<div className='bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4'>
						<div className='flex justify-between items-center mb-4'>
							<h3 className='text-lg font-semibold text-gray-900'>
								Mark Attendance
							</h3>
							<button
								onClick={() => setMarkModalOpen(false)}
								aria-label='Close'
							>
								<X className='w-5 h-5 text-gray-500 hover:text-gray-700' />
							</button>
						</div>
						<div className='space-y-4'>
							<div>
								<div className='text-sm text-gray-600'>
									Date:{' '}
									<span className='font-medium'>
										{markDate
											? format(new Date(markDate), 'MMM dd, yyyy')
											: '-'}
									</span>
								</div>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Employee
								</label>
								<select
									value={markEmployeeId}
									onChange={(e) => setMarkEmployeeId(e.target.value)}
									className='w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								>
									<option value=''>Select employee</option>
									{employees.map((emp) => (
										<option
											key={emp.id}
											value={emp.id}
										>
											{emp.name} ({emp.email})
										</option>
									))}
								</select>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Status
								</label>
								<div className='flex gap-4 flex-wrap'>
									<label className='flex items-center gap-2 text-sm'>
										<input
											type='radio'
											name='markStatus'
											value='present'
											checked={markStatus === 'present'}
											onChange={() => setMarkStatus('present')}
										/>
										<span>Present</span>
									</label>
									<label className='flex items-center gap-2 text-sm'>
										<input
											type='radio'
											name='markStatus'
											value='absent'
											checked={markStatus === 'absent'}
											onChange={() => setMarkStatus('absent')}
										/>
										<span>Absent</span>
									</label>
									<label className='flex items-center gap-2 text-sm'>
										<input
											type='radio'
											name='markStatus'
											value='half_day'
											checked={markStatus === 'half_day'}
											onChange={() => setMarkStatus('half_day')}
										/>
										<span>Half Day</span>
									</label>
									<label className='flex items-center gap-2 text-sm'>
										<input
											type='radio'
											name='markStatus'
											value='overtime'
											checked={markStatus === 'overtime'}
											onChange={() => setMarkStatus('overtime')}
										/>
										<span>Overtime</span>
									</label>
								</div>
							</div>
						</div>
						<div className='flex justify-end gap-2 mt-6'>
							<button
								onClick={() => setMarkModalOpen(false)}
								className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300'
								disabled={markLoading}
							>
								Cancel
							</button>
							<button
								onClick={handleMarkAttendanceSubmit}
								className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50'
								disabled={markLoading || !markEmployeeId || !markDate}
							>
								{markLoading ? 'Saving...' : 'Save'}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default AttendanceReport;