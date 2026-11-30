import type {
  DepartmentItem,
  FacultyItem,
  UniversityItem,
} from "../types/university";
import { api } from "./api";
import { unwrap } from "./unwrap";

export const universityService = {
  async getUniversities(): Promise<UniversityItem[]> {
    const res = await api.get("/universities");
    const data = unwrap<UniversityItem[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getFaculties(universityId: string): Promise<FacultyItem[]> {
    const res = await api.get(`/universities/${universityId}/faculties`);
    const data = unwrap<FacultyItem[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getDepartments(facultyId: string): Promise<DepartmentItem[]> {
    const res = await api.get(`/universities/faculties/${facultyId}/departments`);
    const data = unwrap<DepartmentItem[]>(res);
    return Array.isArray(data) ? data : [];
  },
};
