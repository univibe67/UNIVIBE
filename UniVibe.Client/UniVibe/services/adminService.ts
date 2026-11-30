import type { UserRole } from "../utils/userRole";
import { api } from "./api";
import { unwrap } from "./unwrap";

export interface AdminUser {
  id: string;
  firstName?: string;
  lastName?: string;
  title?: string;
  email?: string;
  role: string | number;
  isActive: boolean;
  isDeleted?: boolean;
}

export interface AdminEvent {
  id: string;
  title: string;
  description?: string;
  categoryId?: string;
  categoryName?: string;
  eventDate: string;
  location?: string;
  status: string | number;
  organizerName?: string;
  creatorName?: string;
  imageUrl?: string | null;
  department?: string | null;
  grade?: number | null;
  isCreator?: boolean;
  isJoined?: boolean;
  isDeleted?: boolean;
  participantCount?: number;
  rejectionReason?: string | null;
  cancellationReason?: string | null;
  minGrade?: number | null;
  maxGrade?: number | null;
  targetFaculty?: string | null;
  targetDepartment?: string | null;
}

export interface AdminFeedback {
  id: string;
  subject?: string;
  message?: string;
  userFullName?: string;
  createdAt: string;
  isResolved: boolean;
}

export interface AdminEventStatistics {
  totalCreatedEvents: number;
  activeEvents: number;
  pendingEvents: number;
}

export const adminService = {
  async getUsers(pageNumber = 1, pageSize = 100): Promise<AdminUser[]> {
    try {
      const res = await api.get(
        `/admin/users?pageNumber=${pageNumber}&pageSize=${pageSize}`,
      );
      const data = unwrap<any>(res);
      const items = data?.items ?? (Array.isArray(data) ? data : []);
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  },

  async suspendUser(id: string): Promise<unknown> {
    return await api.patch(`/admin/users/${id}/suspension`);
  },

  async activateUser(id: string): Promise<unknown> {
    return await api.patch(`/admin/users/${id}/activation`);
  },

  async deleteUser(id: string): Promise<unknown> {
    return await api.delete(`/admin/users/${id}`);
  },

  async changeUserRole(id: string, newRole: UserRole | number): Promise<unknown> {
    return await api.patch(`/admin/users/${id}/role`, { newRole });
  },

  async getPendingEvents(): Promise<AdminEvent[]> {
    try {
      const res = await api.get("/admin/events/pending");
      const data = unwrap<unknown>(res);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async getEvents(): Promise<AdminEvent[]> {
    try {
      const res = await api.get("/admin/events");
      const data = unwrap<unknown>(res);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async getEvent(id: string): Promise<AdminEvent> {
    const res = await api.get(`/admin/events/${id}`);
    return unwrap<AdminEvent>(res);
  },

  async approveEvent(id: string): Promise<unknown> {
    return await api.patch(`/admin/events/${id}/approval`);
  },

  async rejectEvent(id: string, reason: string): Promise<unknown> {
    return await api.patch(`/admin/events/${id}/rejection`, { reason });
  },

  async getFeedbacks(): Promise<AdminFeedback[]> {
    try {
      const res = await api.get("/feedbacks");
      const data = unwrap<unknown>(res);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async resolveFeedback(id: string): Promise<unknown> {
    return await api.patch(`/feedbacks/${id}/resolution`, {});
  },

  async getStatistics(): Promise<AdminEventStatistics> {
    const res = await api.get("/events/statistics");
    const data = unwrap<AdminEventStatistics>(res);
    return (
      data ?? {
        totalCreatedEvents: 0,
        activeEvents: 0,
        pendingEvents: 0,
      }
    );
  },
};
