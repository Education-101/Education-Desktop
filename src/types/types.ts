import type { LucideIcon } from 'lucide-react';

// Form Error Types
export type FormErrors<T> = {
  [K in keyof T]?: string;
};

// UI Types
export interface MenuItem {
  id: string;
  icon: LucideIcon;
  label: string;
}

export interface StatCardData {
  label: string;
  value: string;
  change: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
}

export interface FetchArgs {
  page: number;
  pageSize: number;
  search: string;
}