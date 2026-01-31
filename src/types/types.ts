// Form Error Types
export type FormErrors<T> = {
  [K in keyof T]?: string;
};

// UI Types
export interface MenuItem {
  id: string;
  icon: any; // LucideIcon type
  label: string;
}

export interface StatCardData {
  label: string;
  value: string;
  change: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
}

export interface Activity {
  type: string;
  name: string;
  action: string;
  time: string;
  icon: any; // LucideIcon type
}

export interface FetchArgs {
  page: number;
  pageSize: number;
  search: string;
}