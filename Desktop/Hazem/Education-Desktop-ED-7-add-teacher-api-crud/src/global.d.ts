import { GetTeachersResult } from "./types/types";

export {};
declare global {
  interface Window {
    electronAPI: {
      getTeachers: () => Promise<GetTeachersResult>;
    };
  }
}
