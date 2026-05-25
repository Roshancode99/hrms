// import { useState, useEffect } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import api from '../services/api';
// import { Save, User } from 'lucide-react';
// import styled from 'styled-components';
// import { motion } from 'framer-motion';

// // Color system - Ocean Blue palette
// const colors = {
// 	primary: '#2563eb',
// 	secondary: '#7c3aed',
// 	neutral: {
// 		100: '#ffffff',
// 		200: '#f1f5f9',
// 		300: '#e2e8f0',
// 		500: '#64748b',
// 		600: '#475569',
// 		700: '#334155',
// 		800: '#1e293b',
// 		900: '#0f172a',
// 	},
// };

// // Styled components
// const FormContainer = styled.div`
// 	max-width: 32rem;
// 	margin: 0 auto;
// 	padding: 1.5rem;
// `;

// const Header = styled.div`
// 	display: flex;
// 	align-items: center;
// 	gap: 0.5rem;
// 	margin-bottom: 1.5rem;
// `;

// const Title = styled.h2`
// 	font-size: 1.5rem;
// 	font-weight: 600;
// 	color: ${colors.neutral[900]};
// `;

// const IconWrapper = styled.div`
// 	padding: 0.5rem;
// 	border-radius: 9999px;
// 	background-color: rgba(37, 99, 235, 0.1);
// 	display: flex;
// 	align-items: center;
// 	justify-content: center;
// `;

// const FormCard = styled(motion.div)`
// 	background: ${colors.neutral[100]};
// 	border-radius: 0.75rem;
// 	border: 1px solid ${colors.neutral[200]};
// 	box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
// 	padding: 1.5rem;
// 	transition: all 0.2s ease;

// 	&:hover {
// 		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
// 	}
// `;

// const ErrorMessage = styled.p`
// 	color: #ef4444;
// 	margin-bottom: 1rem;
// 	font-size: 0.875rem;
// `;

// const Form = styled.form`
// 	display: flex;
// 	flex-direction: column;
// 	gap: 1.25rem;
// `;

// const FormGroup = styled.div`
// 	display: flex;
// 	flex-direction: column;
// 	gap: 0.5rem;
// `;

// const Label = styled.label`
// 	font-size: 0.875rem;
// 	font-weight: 500;
// 	color: ${colors.neutral[700]};
// `;

// const Input = styled.input`
// 	width: 100%;
// 	padding: 0.75rem;
// 	background-color: ${colors.neutral[100]};
// 	border: 1px solid ${colors.neutral[300]};
// 	border-radius: 0.5rem;
// 	color: ${colors.neutral[900]};
// 	transition: all 0.2s ease;

// 	&:focus {
// 		outline: none;
// 		border-color: ${colors.primary};
// 		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
// 	}
// `;

// const Select = styled.select`
// 	width: 100%;
// 	padding: 0.75rem;
// 	background-color: ${colors.neutral[100]};
// 	border: 1px solid ${colors.neutral[300]};
// 	border-radius: 0.5rem;
// 	color: ${colors.neutral[900]};
// 	transition: all 0.2s ease;

// 	&:focus {
// 		outline: none;
// 		border-color: ${colors.primary};
// 		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
// 	}
// `;

// const SubmitButton = styled(motion.button)`
// 	width: 100%;
// 	padding: 0.75rem;
// 	background-color: ${colors.primary};
// 	color: white;
// 	border: none;
// 	border-radius: 0.5rem;
// 	font-weight: 500;
// 	display: flex;
// 	align-items: center;
// 	justify-content: center;
// 	gap: 0.5rem;
// 	cursor: pointer;
// 	transition: all 0.2s ease;

// 	&:hover {
// 		background-color: #1d4ed8;
// 	}

// 	&:focus {
// 		outline: none;
// 		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.5);
// 	}
// `;

// const EmployeeForm = () => {
// 	const { id } = useParams<{ id: string }>();
// 	const navigate = useNavigate();
// 	const [name, setName] = useState('');
// 	const [email, setEmail] = useState('');
// 	const [password, setPassword] = useState('');
// 	const [role, setRole] = useState('Employee');
// 	const [position, setPosition] = useState('');
// 	const [phone, setPhone] = useState(''); // New phone state
// 	const [error, setError] = useState<string | null>(null);

// 	useEffect(() => {
// 		if (id) {
// 			const fetchEmployee = async () => {
// 				try {
// 					const response = await api.get(`/employees/${id}`);
// 					const employee = response.data;
// 					setName(employee.name);
// 					setEmail(employee.email);
// 					setRole(employee.role);
// 					setPosition(employee.position || '');
// 					setPhone(employee.phone || ''); // Set phone from response
// 				} catch (err: any) {
// 					setError(err.response?.data?.message || 'Failed to fetch employee');
// 				}
// 			};
// 			fetchEmployee();
// 		}
// 	}, [id]);

// 	const handleSubmit = async (e: React.FormEvent) => {
// 		e.preventDefault();
// 		try {
// 			if (id) {
// 				await api.put(`/employees/${id}`, {
// 					name,
// 					email,
// 					role,
// 					position,
// 					phone,
// 				});
// 			} else {
// 				await api.post('/auth/register', {
// 					name,
// 					email,
// 					password,
// 					role,
// 					position,
// 					phone,
// 				});
// 			}
// 			navigate('/employees');
// 		} catch (err: any) {
// 			setError(err.response?.data?.message || 'Failed to save employee');
// 		}
// 	};

// 	return (
// 		<FormContainer>
// 			<Header>
// 				<IconWrapper>
// 					<User
// 						size={20}
// 						color={colors.primary}
// 					/>
// 				</IconWrapper>
// 				<Title>{id ? 'Edit Employee' : 'Add Employee'}</Title>
// 			</Header>

// 			<FormCard
// 				initial={{ opacity: 0, y: 20 }}
// 				animate={{ opacity: 1, y: 0 }}
// 			>
// 				{error && <ErrorMessage>{error}</ErrorMessage>}

// 				<Form onSubmit={handleSubmit}>
// 					<FormGroup>
// 						<Label>Name</Label>
// 						<Input
// 							type='text'
// 							value={name}
// 							onChange={(e) => setName(e.target.value)}
// 							required
// 						/>
// 					</FormGroup>

// 					<FormGroup>
// 						<Label>Email</Label>
// 						<Input
// 							type='email'
// 							value={email}
// 							onChange={(e) => setEmail(e.target.value)}
// 							required
// 						/>
// 					</FormGroup>

// 					{!id && (
// 						<FormGroup>
// 							<Label>Password</Label>
// 							<Input
// 								type='password'
// 								value={password}
// 								onChange={(e) => setPassword(e.target.value)}
// 								required
// 							/>
// 						</FormGroup>
// 					)}

// 					<FormGroup>
// 						<Label>Role</Label>
// 						<Select
// 							value={role}
// 							onChange={(e) => setRole(e.target.value)}
// 							required
// 						>
// 							<option value='Employee'>Employee</option>
// 							<option value='Admin'>Admin</option>
// 							<option value='teamLead'>Team Lead</option>
// 						</Select>
// 					</FormGroup>

// 					<FormGroup>
// 						<Label>Position</Label>
// 						<Select
// 							value={position}
// 							onChange={(e) => setPosition(e.target.value)}
// 							required
// 						>
// 							<option value=''>Select Position</option>
// 							<option value='DevOps'>DevOps</option>
// 							<option value='Fullstack Developer (SDE)'>
// 								Fullstack Developer (SDE)
// 							</option>
// 							<option value='Frontend Developer'>Frontend Developer</option>
// 							<option value='Backend Developer'>Backend Developer</option>
// 							<option value='Trader'>Trader</option>
// 							<option value='Dealer'>Dealer</option>
// 							<option value='Quant Developer'>Quant Developer</option>
// 							<option value='Quant Intern'>Quant Intern</option>
// 							<option value='Human resource manager'>
// 								Human resource manager
// 							</option>
// 							<option value='Accounts team'>Accounts team</option>
// 							<option value='teamLead'>Teamlead</option>
// 							<option value='Operations head'>Operations head</option>
// 							<option value='CEO'>CEO</option>
// 						</Select>
// 					</FormGroup>

// 					<FormGroup>
// 						<Label>Phone</Label>
// 						<Input
// 							type='tel'
// 							value={phone}
// 							onChange={(e) => setPhone(e.target.value)}
// 							placeholder='Enter phone number'
// 						/>
// 					</FormGroup>

// 					<SubmitButton
// 						type='submit'
// 						whileHover={{ scale: 1.02 }}
// 						whileTap={{ scale: 0.98 }}
// 					>
// 						<Save size={18} />
// 						{id ? 'Update' : 'Add'} Employee
// 					</SubmitButton>
// 				</Form>
// 			</FormCard>
// 		</FormContainer>
// 	);
// };

// export default EmployeeForm;
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Save, User } from 'lucide-react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import type { Employee } from '../types/employee';

// Color system - Ocean Blue palette
const colors = {
	primary: '#2563eb',
	secondary: '#7c3aed',
	neutral: {
		100: '#ffffff',
		200: '#f1f5f9',
		300: '#e2e8f0',
		500: '#64748b',
		600: '#475569',
		700: '#334155',
		800: '#1e293b',
		900: '#0f172a',
	},
};

// Styled components
const FormContainer = styled.div`
	max-width: 32rem;
	margin: 0 auto;
	padding: 1.5rem;
`;

const Header = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	margin-bottom: 1.5rem;
`;

const Title = styled.h2`
	font-size: 1.5rem;
	font-weight: 600;
	color: ${colors.neutral[900]};
`;

const IconWrapper = styled.div`
	padding: 0.5rem;
	border-radius: 9999px;
	background-color: rgba(37, 99, 235, 0.1);
	display: flex;
	align-items: center;
	justify-content: center;
`;

const FormCard = styled(motion.div)`
	background: ${colors.neutral[100]};
	border-radius: 0.75rem;
	border: 1px solid ${colors.neutral[200]};
	box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
	padding: 1.5rem;
	transition: all 0.2s ease;

	&:hover {
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
	}
`;

const ErrorMessage = styled.p`
	color: #ef4444;
	margin-bottom: 1rem;
	font-size: 0.875rem;
`;

const Form = styled.form`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
`;

const FormGroup = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.5rem;
`;

const Label = styled.label`
	font-size: 0.875rem;
	font-weight: 500;
	color: ${colors.neutral[700]};
`;

const Input = styled.input`
	width: 100%;
	padding: 0.75rem;
	background-color: ${colors.neutral[100]};
	border: 1px solid ${colors.neutral[300]};
	border-radius: 0.5rem;
	color: ${colors.neutral[900]};
	transition: all 0.2s ease;

	&:focus {
		outline: none;
		border-color: ${colors.primary};
		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
	}
`;

const Select = styled.select`
	width: 100%;
	padding: 0.75rem;
	background-color: ${colors.neutral[100]};
	border: 1px solid ${colors.neutral[300]};
	border-radius: 0.5rem;
	color: ${colors.neutral[900]};
	transition: all 0.2s ease;

	&:focus {
		outline: none;
		border-color: ${colors.primary};
		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
	}
`;

const MultiSelectContainer = styled.div`
	max-height: 10rem;
	overflow-y: auto;
`;

const MultiSelectOption = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	padding: 0.25rem 0;
`;

const SubmitButton = styled(motion.button)`
	width: 100%;
	padding: 0.75rem;
	background-color: ${colors.primary};
	color: white;
	border: none;
	border-radius: 0.5rem;
	font-weight: 500;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	cursor: pointer;
	transition: all 0.2s ease;

	&:hover {
		background-color: #1d4ed8;
	}

	&:focus {
		outline: none;
		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.5);
	}
`;

const EmployeeForm = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [role, setRole] = useState('Employee');
	const [position, setPosition] = useState('');
	const [phone, setPhone] = useState('');
	const [teamIds, setTeamIds] = useState<string[]>([]);
	const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchEmployee = async () => {
			if (id) {
				try {
					const response = await api.get(`/employees/${id}`);
					const employee = response.data;
					setName(employee.name);
					setEmail(employee.email);
					setRole(employee.role);
					setPosition(employee.position || '');
					setPhone(employee.phone || '');
					setTeamIds(employee.teamIds || []); // Fetch existing team if available
				} catch (err: any) {
					setError(err.response?.data?.message || 'Failed to fetch employee');
				}
			}
		};
		fetchEmployee();
	}, [id]);

	useEffect(() => {
		if (role === 'teamLead') {
			const fetchAllEmployees = async () => {
				try {
					const response = await api.get('/employees');
					const employees = response.data.filter(
						(emp: Employee) => emp.id !== id && emp.role !== 'Admin'
					);
					setAllEmployees(employees);
				} catch (err: any) {
					setError(err.response?.data?.message || 'Failed to fetch employees');
				}
			};
			fetchAllEmployees();
		} else {
			setAllEmployees([]);
			setTeamIds([]);
		}
	}, [role, id]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			const payload = {
				name,
				email,
				role,
				position,
				phone,
				teamIds, // Send teamIds to backend
			};
			if (id) {
				await api.put(`/employees/${id}`, payload);
			} else {
				await api.post('/auth/register', {
					...payload,
					password,
				});
			}
			navigate('/employees');
		} catch (err: any) {
			setError(err.response?.data?.message || 'Failed to save employee');
		}
	};

	const handleTeamSelect = (employeeId: string) => {
		setTeamIds((prev) =>
			prev.includes(employeeId)
				? prev.filter((id) => id !== employeeId)
				: [...prev, employeeId]
		);
	};

	return (
		<FormContainer>
			<Header>
				<IconWrapper>
					<User
						size={20}
						color={colors.primary}
					/>
				</IconWrapper>
				<Title>{id ? 'Edit Employee' : 'Add Employee'}</Title>
			</Header>

			<FormCard
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
			>
				{error && <ErrorMessage>{error}</ErrorMessage>}

				<Form onSubmit={handleSubmit}>
					<FormGroup>
						<Label>Name</Label>
						<Input
							type='text'
							value={name}
							onChange={(e) => setName(e.target.value)}
							required
						/>
					</FormGroup>

					<FormGroup>
						<Label>Email</Label>
						<Input
							type='email'
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							required
						/>
					</FormGroup>

					{!id && (
						<FormGroup>
							<Label>Password</Label>
							<Input
								type='password'
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
							/>
						</FormGroup>
					)}

					<FormGroup>
						<Label>Role</Label>
						<Select
							value={role}
							onChange={(e) => setRole(e.target.value)}
							required
						>
							<option value='Employee'>Employee</option>
							<option value='Admin'>Admin</option>
							<option value='superAdmin'>Super Admin</option>
							<option value='teamLead'>Team Lead</option>
						</Select>
					</FormGroup>

					<FormGroup>
						<Label>Position</Label>
						<Select
							value={position}
							onChange={(e) => setPosition(e.target.value)}
							required
						>
							<option value=''>Select Position</option>
							<option value='DevOps'>DevOps</option>
							<option value='Fullstack Developer (SDE)'>
								Fullstack Developer (SDE)
							</option>
							<option value='Frontend Developer'>Frontend Developer</option>
							<option value='Backend Developer'>Backend Developer</option>
							<option value='Trader'>Trader</option>
							<option value='Dealer'>Dealer</option>
							<option value='Quant Developer'>Quant Developer</option>
							<option value='Quant Intern'>Quant Intern</option>
							<option value='Human resource manager'>
								Human resource manager
							</option>
							<option value='Accounts team'>Accounts team</option>
							<option value='teamLead'>Teamlead</option>
							<option value='Operations head'>Operations head</option>
							<option value='CEO'>CEO</option>
						</Select>
					</FormGroup>

					<FormGroup>
						<Label>Phone</Label>
						<Input
							type='tel'
							value={phone}
							onChange={(e) => setPhone(e.target.value)}
							placeholder='Enter phone number'
						/>
					</FormGroup>

					{role === 'teamLead' && allEmployees.length > 0 && (
						<FormGroup>
							<Label>Team Members</Label>
							<MultiSelectContainer>
								{allEmployees.map((employee) => (
									<MultiSelectOption key={employee.id}>
										<input
											type='checkbox'
											checked={teamIds.includes(employee.id)}
											onChange={() => handleTeamSelect(employee.id)}
											id={`team-${employee.id}`}
										/>
										<Label htmlFor={`team-${employee.id}`}>
											{employee.name} ({employee.email})
										</Label>
									</MultiSelectOption>
								))}
							</MultiSelectContainer>
						</FormGroup>
					)}

					<SubmitButton
						type='submit'
						whileHover={{ scale: 1.02 }}
						whileTap={{ scale: 0.98 }}
					>
						<Save size={18} />
						{id ? 'Update' : 'Add'} Employee
					</SubmitButton>
				</Form>
			</FormCard>
		</FormContainer>
	);
};

export default EmployeeForm;