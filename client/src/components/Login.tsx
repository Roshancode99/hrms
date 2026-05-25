import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login } from '../redux/authSlice';
import api from '../services/api';
import { ArrowRight } from 'lucide-react';
import logo from '../assets/Bulls-catch-logo.png';

const Login = () => {
	const [emailUsername, setEmailUsername] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [focusedField, setFocusedField] = useState<string | null>(null);
	const [showPassword, setShowPassword] = useState(false);
	const dispatch = useDispatch();
	const navigate = useNavigate();

	const emailDomain = '@bullscatchsecurities.com';
	
	// Get the final email - if user already typed @bullscatchsecurities.com, use it as-is, otherwise append
	const getFullEmail = () => {
		const input = emailUsername.trim();
		if (input.includes('@bullscatchsecurities.com')) {
			return input;
		}
		// If they typed just "@" or "@something", remove it and append our domain
		if (input.includes('@')) {
			const usernamePart = input.split('@')[0];
			return usernamePart + emailDomain;
		}
		return input + emailDomain;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError(null);
		try {
			const fullEmail = getFullEmail();
			const response = await api.post('/auth/login', { email: fullEmail, password });
			dispatch(login(response.data));
			if (response?.data.employee) {
				localStorage.setItem(
					'userData',
					JSON.stringify(response.data.employee)
				);
			}
			navigate('/');
		} catch (err) {
			const error = err as { response?: { data?: { message?: string } } };
			setError(error.response?.data?.message || 'Login failed');
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 p-4 relative overflow-hidden'>
			<div className='absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.03),transparent_50%)]' />
			<div className='absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(147,51,234,0.02),transparent_50%)]' />

			<div className='relative w-full max-w-md'>
				<div className='bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-2xl shadow-slate-200/50 border border-white/20 overflow-hidden'>
					<div className='pt-12 pb-8 px-8 text-center'>
						<div className='flex justify-center mb-6'>
							<div className='w-24 h-24 rounded-3xl bg-black shadow-xl shadow-slate-900/20 flex items-center justify-center p-3 ring-1 ring-slate-900/10'>
								<img
									src={logo}
									alt='Bulls Catch'
									className='w-full h-full object-contain'
								/>
							</div>
						</div>
						<h1 className='text-3xl font-semibold text-slate-900 tracking-tight mb-2'>
							Welcome back
						</h1>
						<p className='text-sm text-slate-500 font-medium'>
							Sign in to continue to your account
						</p>
					</div>

					{error && (
						<div className='mx-8 mb-6'>
							<div className='bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-2'>
								<svg
									className='w-5 h-5 flex-shrink-0'
									fill='currentColor'
									viewBox='0 0 20 20'
								>
									<path
										fillRule='evenodd'
										d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
										clipRule='evenodd'
									/>
								</svg>
								<span>{error}</span>
							</div>
						</div>
					)}

					<form
						onSubmit={handleSubmit}
						className='px-8 pb-8 space-y-6'
					>
						<div className='space-y-2'>
							<label className='text-sm font-semibold text-slate-700 ml-1 flex items-center gap-2'>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207' />
								</svg>
								Email Address
							</label>
							<div className='relative'>
								<input
									type='text'
									value={emailUsername}
									onChange={(e) => setEmailUsername(e.target.value.toLowerCase())}
									onFocus={() => setFocusedField('email')}
									onBlur={() => setFocusedField(null)}
									className={`w-full px-4 py-4 bg-slate-50/50 border-2 rounded-2xl text-slate-900 placeholder:text-slate-400 
										transition-all duration-200 outline-none font-medium
										${
											focusedField === 'email'
												? 'border-slate-900 bg-white shadow-lg shadow-slate-200/50 scale-[1.01]'
												: 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
										}`}
									placeholder='username'
									required
									autoComplete='username'
								/>
							</div>
						</div>

						<div className='space-y-2'>
							<label className='text-sm font-semibold text-slate-700 ml-1 flex items-center gap-2'>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' />
								</svg>
								Password
							</label>
							<div className='relative'>
								<input
									type={showPassword ? 'text' : 'password'}
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									onFocus={() => setFocusedField('password')}
									onBlur={() => setFocusedField(null)}
									className={`w-full px-4 py-4 pr-12 bg-slate-50/50 border-2 rounded-2xl text-slate-900 placeholder:text-slate-400 
										transition-all duration-200 outline-none font-medium
										${
											focusedField === 'password'
												? 'border-slate-900 bg-white shadow-lg shadow-slate-200/50 scale-[1.01]'
												: 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
										}`}
									placeholder='Enter your password'
									required
									autoComplete='current-password'
								/>
								<button
									type='button'
									onClick={() => setShowPassword(!showPassword)}
									className='absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors duration-200 focus:outline-none'
									tabIndex={-1}
								>
									{showPassword ? (
										<svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
											<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21' />
										</svg>
									) : (
										<svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
											<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M15 12a3 3 0 11-6 0 3 3 0 016 0z' />
											<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z' />
										</svg>
									)}
								</button>
							</div>
						</div>

						<button
							type='submit'
							disabled={isLoading}
							className='w-full mt-6 py-4 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white rounded-2xl 
								font-semibold text-base transition-all duration-200 
								flex items-center justify-center gap-2 
								shadow-lg shadow-slate-900/25 hover:shadow-xl hover:shadow-slate-900/30 
								disabled:opacity-50 disabled:cursor-not-allowed
								hover:scale-[1.02] active:scale-[0.98]'
						>
							{isLoading ? (
								<>
									<svg
										className='animate-spin h-5 w-5'
										fill='none'
										viewBox='0 0 24 24'
									>
										<circle
											className='opacity-25'
											cx='12'
											cy='12'
											r='10'
											stroke='currentColor'
											strokeWidth='4'
										/>
										<path
											className='opacity-75'
											fill='currentColor'
											d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
										/>
									</svg>
									<span>Signing in...</span>
								</>
							) : (
								<>
									<span>Sign in</span>
									<ArrowRight className='w-5 h-5' />
								</>
							)}
						</button>
					</form>
				</div>

				<div className='absolute -bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 bg-gradient-to-t from-slate-200/30 to-transparent blur-2xl -z-10 rounded-full' />
			</div>
		</div>
	);
};

export default Login;
