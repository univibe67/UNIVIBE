export interface UniversityItem {
  id: string;
  name: string;
}

export interface FacultyItem {
  id: string;
  name: string;
  universityId?: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  facultyId?: string;
}
