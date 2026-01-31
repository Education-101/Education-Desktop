// Subject Types

export interface Subject {
  id: number;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectFormData {
  name: string;
  code: string;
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