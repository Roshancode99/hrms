import  { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './tailwind.css';
import { Provider, useDispatch } from 'react-redux';
import { store } from './redux/store';
import { initializeAuth } from './redux/authSlice';

const root = ReactDOM.createRoot(
	document.getElementById('root') as HTMLElement
);

const AppWrapper = () => {
	const dispatch = useDispatch();

	useEffect(() => {
		dispatch(initializeAuth());
	}, [dispatch]);

	return <App />;
};

root.render(
	<Provider store={store}>
		<AppWrapper />
	</Provider>
);