// src/components/Profile.tsx
import { useState } from 'react';
// import { useSelector } from 'react-redux';
// import type { RootState } from '../redux/store';
import api from '../services/api';
import {
	Key,
	Upload,

	// Check,
	User as UserIcon,
	Eye,
	EyeOff,
	Loader2,
} from 'lucide-react';
import { useToast } from '../hooks/useToast';

const Profile = () => {
	// const _user = useSelector((state: RootState) => state.auth.user);
	const { toast } = useToast();

	// Password reset state
	const [passwordData, setPasswordData] = useState({
		currentPassword: '',
		newPassword: '',
		confirmPassword: '',
		showCurrent: false,
		showNew: false,
		showConfirm: false,
	});
	const [isResetting, setIsResetting] = useState(false);

	// Document upload state
	const [files, setFiles] = useState({
		profileImage: null as File | null,
		marksheets: [] as File[],
		aadharCard: null as File | null,
		panCard: null as File | null,
	});
	const [isUploading, setIsUploading] = useState(false);

	const togglePasswordVisibility = (field: keyof typeof passwordData) => {
		setPasswordData((prev) => ({
			...prev,
			[field]: !prev[field],
		}));
	};

	const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value } = e.target;
		setPasswordData((prev) => ({
			...prev,
			[name]: value,
		}));
	};

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, files: selectedFiles } = e.target;

		if (!selectedFiles) return;

		if (name === 'marksheets') {
			setFiles((prev) => ({
				...prev,
				marksheets: Array.from(selectedFiles),
			}));
		} else {
			setFiles((prev) => ({
				...prev,
				[name]: selectedFiles[0],
			}));
		}
	};

	const handleResetPassword = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsResetting(true);

		const { currentPassword, newPassword, confirmPassword } = passwordData;

		// Validation
		if (!currentPassword || !newPassword || !confirmPassword) {
			toast({
				title: 'Error',
				description: 'All fields are required',
				variant: 'destructive',
			});
			setIsResetting(false);
			return;
		}

		if (newPassword.length < 8) {
			toast({
				title: 'Error',
				description: 'Password must be at least 8 characters',
				variant: 'destructive',
			});
			setIsResetting(false);
			return;
		}

		if (newPassword !== confirmPassword) {
			toast({
				title: 'Error',
				description: 'Passwords do not match',
				variant: 'destructive',
			});
			setIsResetting(false);
			return;
		}

		try {
			const token = localStorage.getItem('token');
			if (!token) throw new Error('No authentication token found');

			await api.post(
				'/employees/reset-password',
				{ currentPassword, newPassword },
				{ headers: { Authorization: `Bearer ${token}` } }
			);

			toast({
				title: 'Success',
				description: 'Password reset successfully!',
			});

			// Reset form
			setPasswordData({
				currentPassword: '',
				newPassword: '',
				confirmPassword: '',
				showCurrent: false,
				showNew: false,
				showConfirm: false,
			});
		} catch (error: any) {
			toast({
				title: 'Error',
				description:
					error.response?.data?.message || 'Failed to reset password',
				variant: 'destructive',
			});
		} finally {
			setIsResetting(false);
		}
	};

	const handleUploadDocuments = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsUploading(true);

		const formData = new FormData();

		// Append files to form data
		if (files.profileImage) formData.append('profileImage', files.profileImage);
		files.marksheets.forEach((file) => formData.append('marksheets', file));
		if (files.aadharCard) formData.append('aadharCard', files.aadharCard);
		if (files.panCard) formData.append('panCard', files.panCard);

		try {
			const token = localStorage.getItem('token');
			if (!token) throw new Error('No authentication token found');

			await api.post('/employees/upload-documents', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
					Authorization: `Bearer ${token}`,
				},
			});

			toast({
				title: 'Success',
				description: 'Documents uploaded successfully!',
			});

			// Reset form
			setFiles({
				profileImage: null,
				marksheets: [],
				aadharCard: null,
				panCard: null,
			});
		} catch (error: any) {
			toast({
				title: 'Error',
				description:
					error.response?.data?.message || 'Failed to upload documents',
				variant: 'destructive',
			});
		} finally {
			setIsUploading(false);
		}
	};

	return (
		<div className='max-w-4xl mx-auto p-4 space-y-8'>
			{/* Header */}
			<div className='space-y-2'>
				<h1 className='text-3xl font-bold flex items-center gap-2'>
					<UserIcon className='w-8 h-8 text-primary' />
					Profile Settings
				</h1>
				<p className='text-muted-foreground'>
					Manage your account security and documents
				</p>
			</div>

			{/* Password Reset Card */}
			<div className='bg-card rounded-lg border p-6 shadow-sm'>
				<div className='mb-6 space-y-1'>
					<h2 className='text-xl font-semibold flex items-center gap-2'>
						<Key className='w-5 h-5 text-primary' />
						Change Password
					</h2>
					<p className='text-sm text-muted-foreground'>
						Update your account password securely
					</p>
				</div>

				<form
					onSubmit={handleResetPassword}
					className='space-y-4'
				>
					{/* Current Password */}
					<div className='space-y-2'>
						<label
							htmlFor='currentPassword'
							className='block text-sm font-medium'
						>
							Current Password
						</label>
						<div className='relative'>
							<input
								id='currentPassword'
								name='currentPassword'
								type={passwordData.showCurrent ? 'text' : 'password'}
								value={passwordData.currentPassword}
								onChange={handlePasswordChange}
								className='w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary'
								placeholder='Enter current password'
							/>
							<button
								type='button'
								className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary'
								onClick={() => togglePasswordVisibility('showCurrent')}
							>
								{passwordData.showCurrent ? (
									<EyeOff className='w-4 h-4' />
								) : (
									<Eye className='w-4 h-4' />
								)}
							</button>
						</div>
					</div>

					{/* New Password */}
					<div className='space-y-2'>
						<label
							htmlFor='newPassword'
							className='block text-sm font-medium'
						>
							New Password
							<span className='text-xs text-muted-foreground ml-1'>
								(Min 8 characters)
							</span>
						</label>
						<div className='relative'>
							<input
								id='newPassword'
								name='newPassword'
								type={passwordData.showNew ? 'text' : 'password'}
								value={passwordData.newPassword}
								onChange={handlePasswordChange}
								className='w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary'
								placeholder='Enter new password'
							/>
							<button
								type='button'
								className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary'
								onClick={() => togglePasswordVisibility('showNew')}
							>
								{passwordData.showNew ? (
									<EyeOff className='w-4 h-4' />
								) : (
									<Eye className='w-4 h-4' />
								)}
							</button>
						</div>
					</div>

					{/* Confirm Password */}
					<div className='space-y-2'>
						<label
							htmlFor='confirmPassword'
							className='block text-sm font-medium'
						>
							Confirm New Password
						</label>
						<div className='relative'>
							<input
								id='confirmPassword'
								name='confirmPassword'
								type={passwordData.showConfirm ? 'text' : 'password'}
								value={passwordData.confirmPassword}
								onChange={handlePasswordChange}
								className='w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary'
								placeholder='Confirm new password'
							/>
							<button
								type='button'
								className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary'
								onClick={() => togglePasswordVisibility('showConfirm')}
							>
								{passwordData.showConfirm ? (
									<EyeOff className='w-4 h-4' />
								) : (
									<Eye className='w-4 h-4' />
								)}
							</button>
						</div>
					</div>

					<button
						type='submit'
						disabled={isResetting}
						className='w-full py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed'
					>
						{isResetting ? (
							<>
								<Loader2 className='w-4 h-4 animate-spin' />
								Updating...
							</>
						) : (
							<>
								<Key className='w-4 h-4' />
								Update Password
							</>
						)}
					</button>
				</form>
			</div>

			{/* Document Upload Card */}
			<div className='bg-card rounded-lg border p-6 shadow-sm'>
				<div className='mb-6 space-y-1'>
					<h2 className='text-xl font-semibold flex items-center gap-2'>
						<Upload className='w-5 h-5 text-primary' />
						Upload Documents
					</h2>
					<p className='text-sm text-muted-foreground'>
						Upload your required documents here
					</p>
				</div>

				<form
					onSubmit={handleUploadDocuments}
					className='space-y-4'
				>
					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						{/* Profile Image */}
						<div className='space-y-2'>
							<label
								htmlFor='profileImage'
								className='block text-sm font-medium'
							>
								Profile Image
								<span className='text-xs text-muted-foreground ml-1'>
									(JPG/PNG, max 5MB)
								</span>
							</label>
							<input
								id='profileImage'
								name='profileImage'
								type='file'
								accept='image/jpeg,image/png'
								onChange={handleFileChange}
								className='w-full px-3 py-2 border rounded-md bg-background file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-secondary file:text-secondary-foreground hover:file:bg-secondary/80'
							/>
							{files.profileImage && (
								<p className='text-xs text-muted-foreground'>
									Selected: {files.profileImage.name}
								</p>
							)}
						</div>

						{/* Marksheets */}
						<div className='space-y-2'>
							<label
								htmlFor='marksheets'
								className='block text-sm font-medium'
							>
								Marksheets
								<span className='text-xs text-muted-foreground ml-1'>
									(PDF, max 10MB each)
								</span>
							</label>
							<input
								id='marksheets'
								name='marksheets'
								type='file'
								accept='application/pdf'
								multiple
								onChange={handleFileChange}
								className='w-full px-3 py-2 border rounded-md bg-background file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-secondary file:text-secondary-foreground hover:file:bg-secondary/80'
							/>
							{files.marksheets.length > 0 && (
								<p className='text-xs text-muted-foreground'>
									Selected: {files.marksheets.length} files
								</p>
							)}
						</div>

						{/* Aadhar Card */}
						<div className='space-y-2'>
							<label
								htmlFor='aadharCard'
								className='block text-sm font-medium'
							>
								Aadhar Card
								<span className='text-xs text-muted-foreground ml-1'>
									(PDF, max 5MB)
								</span>
							</label>
							<input
								id='aadharCard'
								name='aadharCard'
								type='file'
								accept='application/pdf'
								onChange={handleFileChange}
								className='w-full px-3 py-2 border rounded-md bg-background file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-secondary file:text-secondary-foreground hover:file:bg-secondary/80'
							/>
							{files.aadharCard && (
								<p className='text-xs text-muted-foreground'>
									Selected: {files.aadharCard.name}
								</p>
							)}
						</div>

						{/* PAN Card */}
						<div className='space-y-2'>
							<label
								htmlFor='panCard'
								className='block text-sm font-medium'
							>
								PAN Card
								<span className='text-xs text-muted-foreground ml-1'>
									(PDF, max 5MB)
								</span>
							</label>
							<input
								id='panCard'
								name='panCard'
								type='file'
								accept='application/pdf'
								onChange={handleFileChange}
								className='w-full px-3 py-2 border rounded-md bg-background file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-secondary file:text-secondary-foreground hover:file:bg-secondary/80'
							/>
							{files.panCard && (
								<p className='text-xs text-muted-foreground'>
									Selected: {files.panCard.name}
								</p>
							)}
						</div>
					</div>

					<button
						type='submit'
						disabled={
							isUploading ||
							(!files.profileImage &&
								files.marksheets.length === 0 &&
								!files.aadharCard &&
								!files.panCard)
						}
						className='w-full py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed'
					>
						{isUploading ? (
							<>
								<Loader2 className='w-4 h-4 animate-spin' />
								Uploading...
							</>
						) : (
							<>
								<Upload className='w-4 h-4' />
								Upload Documents
							</>
						)}
					</button>
				</form>
			</div>
		</div>
	);
};

export default Profile;
