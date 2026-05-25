import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';

interface ProtectedRouteProps {
	requireAuth: boolean;
	allowedRole?: ('Admin' | 'superAdmin' | 'Employee' | 'teamLead')[];
	allowedEmails?: string[]; // Allow specific users by email
	children?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
	requireAuth,
	allowedRole,
	allowedEmails,
	children,
}) => {
	const user = useSelector((state: AppRootState) => state.auth.user);

	// console.log('user in ProtectedRoute:', user, 'requireAuth:', requireAuth, 'allowedRole:', allowedRole);

	if (requireAuth && !user) {
		return (
			<Navigate
				to='/login'
				replace
			/>
		);
	}

	if (!requireAuth && user) {
		return (
			<Navigate
				to='/'
				replace
			/>
		);
	}

	// Check if user's email is in allowed emails list (bypass role check)
	const isEmailAllowed = allowedEmails && user && allowedEmails.includes(user.email);

	// Also check localStorage for dynamically authorized trading emails
	const isAuthorizedInStorage = (): boolean => {
		if (!user?.email) return false;
		try {
			const stored = localStorage.getItem('authorizedTradingEmails');
			const authorizedEmails = stored ? JSON.parse(stored) : [];
			return authorizedEmails.includes(user.email);
		} catch {
			return false;
		}
	};
	const isDynamicallyAuthorized = isAuthorizedInStorage();

	if (
		allowedRole &&
		user &&
		!isEmailAllowed && // Allow if email is in allowedEmails
		!isDynamicallyAuthorized && // Allow if authorized via Settings
		!allowedRole.includes(user.role as 'Admin' | 'superAdmin' | 'Employee' | 'teamLead')
	) {
		return (
			<Navigate
				to='/'
				replace
			/>
		);
	}

	return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
