import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterCompletionRequest,
  RegisterInitRequest,
  RegistrationDetails,
  ResetPasswordRequest,
} from "../types/auth.types";
import { api } from "./api";
import { unwrap } from "./unwrap";

export const authService = {
  async login(payload: LoginRequest, skipAuthRedirect = false): Promise<LoginResponse> {
    const response = await api.post(
      "/Auth/login",
      {
        email: payload.email.trim(),
        password: payload.password,
      },
      skipAuthRedirect ? { headers: { "X-Skip-Auth-Redirect": "true" } } : undefined,
    );
    return unwrap<LoginResponse>(response);
  },

  async registerInit(payload: RegisterInitRequest): Promise<unknown> {
    return await api.post("/Auth/register/init", {
      email: payload.email.trim(),
    });
  },

  async getRegistrationDetails(token: string): Promise<RegistrationDetails> {
    const response = await api.get(
      `/Auth/registration/details?token=${encodeURIComponent(token)}`,
    );
    return unwrap<RegistrationDetails>(response);
  },

  async completeRegistration(payload: RegisterCompletionRequest): Promise<LoginResponse> {
    const response = await api.post("/Auth/register/completion", payload);
    return unwrap<LoginResponse>(response);
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<unknown> {
    return await api.post("/Auth/password/forgot", {
      email: payload.email.trim(),
    });
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<unknown> {
    return await api.post("/Auth/password/reset", payload);
  },
};
