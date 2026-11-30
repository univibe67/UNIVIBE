export interface EventItem {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string | null;
  location?: string;
  creatorName?: string;
  organizerName?: string;
  creatorId?: string;
  createdById?: string;
  organizerId?: string;
  userId?: string;
  eventDate: string;
  status: string | number;
  categoryId?: string;
  categoryName?: string;
  isCreator?: boolean;
  isJoined?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
  participantCount?: number;
  minGrade?: number | null;
  maxGrade?: number | null;
  targetFaculty?: string | null;
  targetDepartment?: string | null;
  cancellationReason?: string | null;
  rejectionReason?: string | null;
}

export type EventRoleFlags = Pick<EventItem, "isJoined" | "isCreator">;

export interface EventCategoryItem {
  id: string;
  name: string;
  icon?: string;
  color?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface EventStatistics {
  activeEventsCount?: number;
  totalEventsCount?: number;
  pendingEventsCount?: number;
  totalUsersCount?: number;
}
