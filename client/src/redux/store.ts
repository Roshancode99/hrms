import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import type { AuthState } from './authSlice'; 
import employeeReducer from './employeeSlice';
import type { EmployeeState } from './employeeSlice';
import leaveReducer from './leaveSlice';
import type { LeaveState } from './leaveSlice';

interface RootState {
  auth: AuthState;
  employees: EmployeeState;
  leaves: LeaveState;
}

const loadState = () => {
  try {
    const serializedState = localStorage.getItem('reduxState');
    if (serializedState === null) {
      return undefined;
    }
    return JSON.parse(serializedState) as RootState;
  } catch (err) {
    console.error('Error loading state from localStorage:', err);
    return undefined;
  }
};

const saveState = (state: RootState) => {
  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem('reduxState', serializedState);
  } catch (err) {
    console.error('Error saving state to localStorage:', err);
  }
};

const persistedState = loadState();

export const store = configureStore({
  reducer: {
    auth: authReducer,
    employees: employeeReducer,
    leaves: leaveReducer,
  },
  preloadedState: persistedState as RootState | undefined,
});

store.subscribe(() => {
  saveState(store.getState());
});

export type AppDispatch = typeof store.dispatch;
export type AppRootState = ReturnType<typeof store.getState>;