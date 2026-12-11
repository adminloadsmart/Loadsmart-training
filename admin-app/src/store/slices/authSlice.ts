import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthSession, AuthUser } from '@/types/auth';

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  role: string | null;
  permissions: string[];
  onboardingStatus: string | null;
  onboardingStep: string | null;
  nextStep: string | null;
  loginToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
};

const initialState: AuthState = {
  user: null,
  accessToken: null,
  role: null,
  permissions: [],
  onboardingStatus: null,
  onboardingStep: null,
  nextStep: null,
  loginToken: null,
  isAuthenticated: false,
  isBootstrapping: true,
};

const applySession = (state: AuthState, session: AuthSession) => {
  state.user = session.user;
  state.accessToken = session.accessToken;
  state.role = session.role;
  state.permissions = session.permissions;
  state.onboardingStatus = session.onboardingStatus;
  state.onboardingStep = session.onboardingStep;
  state.nextStep = session.nextStep;
  state.loginToken = null;
  state.isAuthenticated = true;
  state.isBootstrapping = false;
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setLoginToken: (state, action: PayloadAction<string>) => {
      state.loginToken = action.payload;
    },
    clearLoginToken: (state) => {
      state.loginToken = null;
    },
    setSession: (state, action: PayloadAction<AuthSession>) => {
      applySession(state, action.payload);
    },
    updateSession: (state, action: PayloadAction<AuthSession>) => {
      applySession(state, action.payload);
    },
    clearSession: (state) => {
      state.user = null;
      state.accessToken = null;
      state.role = null;
      state.permissions = [];
      state.onboardingStatus = null;
      state.onboardingStep = null;
      state.nextStep = null;
      state.loginToken = null;
      state.isAuthenticated = false;
      state.isBootstrapping = false;
    },
    finishBootstrapping: (state) => {
      state.isBootstrapping = false;
    },
  },
});

export const {
  setLoginToken,
  clearLoginToken,
  setSession,
  updateSession,
  clearSession,
  finishBootstrapping,
} = authSlice.actions;
export default authSlice.reducer;
