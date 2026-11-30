export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  accessToken?: string;
  role?: string | number;
  firstName?: string;
  lastName?: string;
}

export interface RegisterInitRequest {
  email: string;
}

export interface RegistrationDetails {
  universityId?: string;
  universityName?: string;
  facultyId?: string;
  facultyName?: string;
  role?: string;
  userType?: string;
  isTeacher?: boolean;
}

export interface RegisterCompletionRequest {
  token: string;
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  phoneNumber: string;
  departmentId: string;
  grade?: number | null;
  title?: string | null;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

export type ModalType = "grade" | "uni" | "fac" | "dep" | null;

export interface ItemModel {
  id: number | string;
  name: string;
}
