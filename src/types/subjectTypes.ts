// Subject Types

export interface Subject {
  id: number;
  name: string;
  code: string;
  requiredEquipment?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectFormData {
  name: string;
  code: string;
  /** lessons go only to rooms with this equipment (e.g. PCs); empty = any room */
  requiredEquipment: string;
}
export interface GetSubjectsResult {
  success: boolean;
  data: Subject[];
  error?: string;
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
}