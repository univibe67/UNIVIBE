export interface PublicUserProfile {
  id: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profilePictureUrl?: string | null;
  bio?: string | null;
  dateOfBirth?: string | null;
  gender?: number | string | null;
  grade?: number | string | null;
  title?: string | null;
  role: number | string;
  socialMediaLink?: string | null;
  department?: string | null;
  faculty?: string | null;
  university?: string | null;
}

export interface EventParticipant {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  profilePictureUrl?: string | null;
}
