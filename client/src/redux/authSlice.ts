import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Employee } from '../models/employee';

export interface AuthState {
  user: Employee | null;
  token: string | null;
  name?: string;
}

const initialState: AuthState = {
  user: null,
  token: null,
};

interface DecodedTokenPayload {
  id: number;
  email: string;
  role: string;
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    login(state, action: PayloadAction<{ token: string; employee: Employee }>) {
      state.user = action.payload.employee;
      state.token = action.payload.token;
      localStorage.setItem('token', action.payload.token); 
    },
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.clear();
    },
    initializeAuth(state) {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1])) as DecodedTokenPayload;
          state.user = {
            id: payload.id.toString(), // Convert to string to match Employee id type
            email: payload.email,
            role: payload.role,
          } as Employee;
          state.token = token;
        } catch (error) {
          state.user = null;
          state.token = null;
          localStorage.removeItem('token');
          localStorage.removeItem('hideTaskPopup');
        }
      }
    },
  },
});

export const { login, logout, initializeAuth } = authSlice.actions;
export default authSlice.reducer;