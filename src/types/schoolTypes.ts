export interface SchoolClassCounts {
  totalNormalClassesNumber: number;
  totalSportClassesNumber: number;
  totalScienceClassesNumber: number;
  totalPhysicClassesNumber: number;
  totalInformatiqueClassesNumber: number;
  totalTechniqueClassesNumber: number;
}

export interface School extends SchoolClassCounts {
  id: number;
  name: string;
  code: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  /** the school year, YYYY-MM-DD: the first school week is week A */
  yearStart?: string | null;
  semester2Start?: string | null;
  yearEnd?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { teachers: number; classes: number; levels: number };
  /** rooms the school really has, by kind */
  roomCounts?: Record<'NORMAL' | 'SCIENCE' | 'PHYSIC' | 'INFORMATIQUE' | 'TECHNIQUE' | 'SPORT', number>;
  /** What the signed-in user may do here (super admins: always MANAGE) */
  access: 'VIEW' | 'MANAGE';
}

export interface SchoolFormData extends SchoolClassCounts {
  name: string;
  code: string;
  address: string;
  phone: string;
  email: string;
}
