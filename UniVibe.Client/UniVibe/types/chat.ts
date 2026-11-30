export interface EventMessageItem {
  id: string;
  eventId: string;
  userId: string;
  senderName: string;
  senderProfileImage?: string | null;
  content: string;
  createdAt: string;
}
