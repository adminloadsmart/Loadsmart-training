export type ApiErrorPayload = {
  error: {
    code: string;
    message: string;
    details?: string;
  };
};

export type AuthUser = {
  id: string;
  phoneNumber: string;
  hasPassword: boolean;
  fullName?: string;
  name?: string;
};

export type CurrentUserProfile = {
  id: string;
  tenantId: string | null;
  fullName: string | null;
  phoneNumber: string;
  email: string | null;
  designation: string | null;
  manualDesignation: string | null;
  department: string | null;
  role: string;
  coverage: string | null;
  permissions: string[];
  hasPassword: boolean;
  profilePhotoUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

// PATCH auth/me takes `name`, not `fullName` — the field is renamed on the way in.
export type UpdateProfileBody = {
  name?: string;
  profilePhotoKey?: string | null;
};

export type ChangePasswordBody = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type AuthSession = {
  accessToken: string;
  role: string;
  portal: 'organization' | 'platform';
  permissions: string[];
  user: AuthUser;
  onboardingStatus: string;
  onboardingStep: string;
  nextStep: string;
};

export type BackendAuthSession = AuthSession & {
  refreshToken: string;
};

export type ApiDataResponse<T> = {
  data: T;
};

export type LoginOtpRequestBody = {
  phoneNumber: string;
};

export type LoginOtpRequestData = {
  loginToken: string;
  expiresIn: number;
  message: string;
};

export type LoginOtpRequestResponse = ApiDataResponse<LoginOtpRequestData>;

export type VerifyLoginOtpBody = {
  otp: string;
};

export type LoginWithPasswordBody = {
  phoneNumber: string;
  password: string;
};

export type VerifyLoginOtpResponse = ApiDataResponse<AuthSession>;

export type BackendVerifyLoginOtpResponse = ApiDataResponse<BackendAuthSession>;

export type LoginWithPasswordResponse = ApiDataResponse<BackendAuthSession>;

export type RefreshSessionResponse = ApiDataResponse<AuthSession>;

export type BackendRefreshSessionResponse = ApiDataResponse<BackendAuthSession>;
