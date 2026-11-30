import type { FeedbackRequest } from "../types/feedback";
import { api } from "./api";

export const feedbackService = {
  async submitFeedback(payload: FeedbackRequest, isGuest = false): Promise<unknown> {
    const body = isGuest && payload.email
      ? {
          subject: payload.subject,
          message: `[Gönderen E-posta: ${payload.email}]\n\n${payload.message}`,
        }
      : {
          subject: payload.subject,
          message: payload.message,
        };

    return await api.post(
      "/feedbacks",
      body,
      isGuest ? { headers: { "X-Skip-Auth-Redirect": "true" } } : undefined,
    );
  },
};
