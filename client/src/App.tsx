import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Layout from './components/Layout';
import AccountsLayout from './components/AccountsLayout';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './pages/Dashboard';
import ApplyLeave from './components/ApplyLeave';
import LeaveList from './components/LeaveList';
import AdminLeaveList from './components/AdminLeaveList';
import EmployeeList from './components/EmployeeList';
import EmployeeForm from './components/EmployeeForm';
import EmployeeDetails from './components/EmployeeDetails';
import PunchInOut from './components/PunchInOut';
import DailyReportForm from './components/DailyReportForm';
import AdminReportList from './components/AdminReportList';
import AssignTaskForm from './components/AssignTaskForm';
import MyTasks from './components/MyTasks';
import TaskAssigned from './components/TaskAssigned';
import ProtectedRoute from './components/ProtectedRoute';
import AttendanceReport from './components/AttendanceReport';
import Profile from './components/Profile';
import SalaryManagement from './components/SalaryManagement';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { initializeAuth } from './redux/authSlice';
import type { AppDispatch } from './redux/store';
import SalaryCalculation from './components/SalaryCalculation';
import PayrollManagement from './components/PayrollManagement';
import PayrollDetails from './components/PayrollDetails';
import EmployeeReimbursement from './components/EmployeeReimbursement';
import AccountsReimbursement from './components/AccountsReimbursement';
import ExpenseTracker from './components/ExpenseTracker';
import PersonalExpenseTracker from './components/PersonalExpenseTracker';
import LedgerOverview from './components/LedgerOverview';
import TradingLayout from './components/TradingLayout';
// import TradingDataEntry from './components/TradingDataEntry';
import TradingDataEntryDev from './components/TradingDataEntryDev';
import EmployeeDataEntry from './components/EmployeeDataEntry';
import TradingEntriesList from './components/TradingEntriesList';
import TradingSettings from './components/TradingSettings';
import TradingNewSettings from './components/TradingNewSettings';
import TradingNewImplementation from './components/TradingNewImplementation';
import TradingAnalytics from './components/TradingAnalytics';
import TradingLedger from './components/TradingLedger';
import EntityMappingsTable from './components/EntityMappingsTable';
import {
	brokers,
	exchanges,
	servers,
	serverIps,
	dealers,
	entityMappings,
} from './data/sampleData';

const TradingHierarchy = () => {
	const [entityMappingsList, setEntityMappingsList] = useState(entityMappings);

	return (
		<EntityMappingsTable
			entityMappings={entityMappingsList}
			setEntityMappings={setEntityMappingsList}
			brokers={brokers}
			exchanges={exchanges}
			servers={servers}
			serverIps={serverIps}
			dealers={dealers}
		/>
	);
};

// Previous TradingHierarchy definition removed
const App = () => {
	const dispatch = useDispatch<AppDispatch>();

	useEffect(() => {
		dispatch(initializeAuth());
	}, [dispatch]);

	return (
		<BrowserRouter>
			<Routes>
				<Route
					path='/'
					element={<Layout />}
				>
					<Route element={<ProtectedRoute requireAuth={true} />}>
						<Route
							index
							element={<Dashboard />}
						/>

						<Route
							path='leaves/apply'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead',]}
								>
									<ApplyLeave />
								</ProtectedRoute>
							}
						/>

						<Route
							path='/profile'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead', 'Admin']}
								>
									<Profile />
								</ProtectedRoute>
							}
						/>
						<Route
							path='reimbursements'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'teamLead', 'Employee']}
								>
									<EmployeeReimbursement />
								</ProtectedRoute>
							}
						/>
						<Route
							path='my-expenses'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'teamLead', 'Employee']}
								>
									<PersonalExpenseTracker />
								</ProtectedRoute>
							}
						/>

						<Route
							path='leaves'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead']}
								>
									<LeaveList />
								</ProtectedRoute>
							}
						/>

						<Route
							path='leaves/admin'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin']}
								>
									<AdminLeaveList />
								</ProtectedRoute>
							}
						/>

						<Route
							path='employees'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin','superAdmin']}
								>
									<EmployeeList />
								</ProtectedRoute>
							}
						/>

						<Route
							path='employees/new'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin','superAdmin']}
								>
									<EmployeeForm />
								</ProtectedRoute>
							}
						/>

						<Route
							path='employees/edit/:id'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin','superAdmin']}
								>
									<EmployeeForm />
								</ProtectedRoute>
							}
						/>

						<Route
							path='employees/:id'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin','superAdmin']}
								>
									<EmployeeDetails />
								</ProtectedRoute>
							}
						/>

						<Route
							path='attendance'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead', 'Admin','superAdmin']}
								>
									<PunchInOut />
								</ProtectedRoute>
							}
						/>

						<Route
							path='reports/submit'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead','superAdmin']}
								>
									<DailyReportForm />
								</ProtectedRoute>
							}
						/>

						<Route
							path='reports/admin'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin','superAdmin']}
								>
									<AdminReportList />
								</ProtectedRoute>
							}
						/>

						<Route
							path='tasks/assign'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'teamLead','superAdmin']}
								>
									<AssignTaskForm />
								</ProtectedRoute>
							}
						/>

						<Route
							path='tasks/admin'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'teamLead','superAdmin']}
								>
									<TaskAssigned />
								</ProtectedRoute>
							}
						/>

						<Route
							path='tasks'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Employee', 'teamLead',]}
								>
									<MyTasks />
								</ProtectedRoute>
							}
						/>

						<Route
							path='attendance/report'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'teamLead','superAdmin']}
								>
									<AttendanceReport />
								</ProtectedRoute>
							}
						/>

						{/* Employee Data Entry - accessible by authorized employees */}
						<Route
							path='my-data-entry'
							element={
								<ProtectedRoute
									requireAuth={true}
									allowedRole={['Admin', 'Employee', 'teamLead','superAdmin']}
								>
									<EmployeeDataEntry />
								</ProtectedRoute>
							}
						/>
					</Route>

					<Route element={<ProtectedRoute requireAuth={false} />}>
						<Route
							path='login'
							element={<Login />}
						/>
						<Route
							path='register'
							element={<Register />}
						/>
					</Route>
				</Route>

				<Route
					path='/accounts/*'
					element={
						<ProtectedRoute
							requireAuth={true}
							allowedRole={['Admin', 'teamLead','superAdmin']}
						>
							<AccountsLayout />
						</ProtectedRoute>
					}
				>
					<Route
						index
						element={<SalaryManagement />}
					/>

					<Route
						path='payroll'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead','superAdmin']}
							>
								<PayrollManagement />
							</ProtectedRoute>
						}
					/>
					<Route
						path='payroll/:id'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead','superAdmin']}
							>
								<PayrollDetails />
							</ProtectedRoute>
						}
					/>
					<Route
						path='reimbursements'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead','superAdmin']}
							>
								<AccountsReimbursement />
							</ProtectedRoute>
						}
					/>
					<Route
						path='salary-calculation'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead','superAdmin']}
							>
								<SalaryCalculation />
							</ProtectedRoute>
						}
					/>
					<Route
						path='expenses'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead']}
							>
								<ExpenseTracker />
							</ProtectedRoute>
						}
					/>
					<Route
						path='ledger'
						element={
							<ProtectedRoute
								requireAuth={true}
								allowedRole={['Admin', 'teamLead','superAdmin']}
							>
								<LedgerOverview />
							</ProtectedRoute>
						}
					/>
				</Route>

				<Route
					path='/trading/*'
					element={
						<ProtectedRoute
							requireAuth={true}
							allowedRole={['superAdmin']}
						>
							<TradingLayout />
						</ProtectedRoute>
					}
				>
					{/* <Route
						index
						element={<TradingDataEntry />}
					/> */}
					<Route
						path=''
						element={<TradingDataEntryDev />}
					/>
					<Route
						path='entries'
						element={<TradingEntriesList />}
					/>
					<Route
						path='analytics'
						element={<TradingAnalytics />}
					/>
					<Route
						path='new-implementation'
						element={<TradingNewImplementation />}
					/>
					<Route
						path='settings'
						element={<TradingSettings />}
					/>
					<Route
						path='hierarchy'
						element={<TradingHierarchy />}
					/>
					<Route
						path='new-settings'
						element={<TradingNewSettings />}
					/>
					<Route
						path='ledger'
						element={<TradingLedger />}
					/>
					<Route
						path='employee-direct-entries'
						element={<EmployeeDataEntry />}
					/>
				</Route>
			</Routes>
		</BrowserRouter>
	);
};

export default App;
