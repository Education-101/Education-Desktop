// Subject Types

export type RoomType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  INFORMATIQUE: 'Computer lab',
  TECHNIQUE: 'Technology lab',
  SCIENCE: 'Science lab',
  PHYSIC: 'Physics lab',
  SPORT: 'Sports hall',
};

export interface Subject {
  id: number;
  name: string;
  code: string;
  roomType?: RoomType | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectFormData {
  name: string;
  code: string;
  /** lessons need a room of this type; null = any classroom */
  roomType: RoomType | null;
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