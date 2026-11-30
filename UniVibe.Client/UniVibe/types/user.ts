export interface CurrentUser {
  firstName?: string;
  lastName?: string;
  username?: string;
  profilePictureUrl?: string;
}

export interface UserProfile {
  id?: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phoneNumber?: string;
  bio?: string;
  socialMediaLink?: string;
  universityName?: string;
  facultyName?: string;
  departmentName?: string;
  profilePictureUrl?: string;
  role?: string | number;
  title?: string;
  grade?: number;
}

export interface UpdateProfileRequest {
  username: string;
  bio?: string;
  socialMediaLink?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
