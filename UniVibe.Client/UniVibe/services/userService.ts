import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from "../types/user";
import { api } from "./api";
import { unwrap } from "./unwrap";

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readName(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      return GUID_PATTERN.test(value.trim()) ? "" : value.trim();
    }
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      const name = nested.name ?? nested.Name ?? nested.title ?? nested.Title;
      if (typeof name === "string" && name.trim()) return name.trim();
    }
  }
  return "";
}

export function normalizeProfile(data: Record<string, unknown>): UserProfile {
  return {
    ...(data as unknown as UserProfile),
    departmentName: readName(data, [
      "departmentName",
      "department",
      "DepartmentName",
      "Department",
    ]),
    universityName: readName(data, [
      "universityName",
      "university",
      "UniversityName",
      "University",
    ]),
    facultyName: readName(data, [
      "facultyName",
      "faculty",
      "FacultyName",
      "Faculty",
    ]),
  };
}

export const userService = {
  async getMyProfile(): Promise<UserProfile> {
    const res = await api.get("/users/profile/me");
    const raw = unwrap<Record<string, unknown>>(res);
    return normalizeProfile(raw || {});
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<unknown> {
    return await api.put("/users/profile", payload);
  },

  async uploadProfilePicture(imageUri: string): Promise<{ imageUrl?: string }> {
    const formData = new FormData();
    const filename = imageUri.split("/").pop() || "profile.jpg";
    const match = /\.(\w+)$/.exec(filename);
    const ext = match ? match[1].toLowerCase() : "jpeg";
    const mimeType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;

    formData.append("profileImage", {
      uri: imageUri,
      name: filename,
      type: mimeType,
    } as any);

    const res = await api.post("/users/profile/picture", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return unwrap<{ imageUrl?: string }>(res);
  },

  async changePassword(payload: ChangePasswordRequest): Promise<unknown> {
    return await api.post("/users/password/change", payload);
  },

  async deleteAccount(): Promise<unknown> {
    return await api.delete("/users/account");
  },
};
