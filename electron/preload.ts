import { ipcRenderer, contextBridge } from "electron";
import {
  schoolApi,
  teacherApi,
  subjectApi,
  levelApi,
  teacherSubjectApi,
  levelSubjectApi,
  availabilityApi,
  teacherClassApi,
  dashboardApi,
  roomsApi,
  authApi,
  usersApi,
  analysisApi,
  classesApi,
  classroomsApi,
  timeSlotsApi,
  timetableApi,
  examsApi,
} from './api';
// The page gets window.api (one function per server route) and one event.
// No raw ipcRenderer: the page cannot reach any other IPC channel.

const api = {
  /** Called when the server ends the session; returns an unsubscribe function. */
  onAuthExpired: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on("auth:expired", listener);
    return () => {
      ipcRenderer.off("auth:expired", listener);
    };
  },
  /** Give keyboard focus back to the page (after a native popup). */
  refocus: () => ipcRenderer.invoke("window:refocus") as Promise<void>,
  ...schoolApi,
  ...teacherApi,
  ...subjectApi,
  ...levelApi,
  ...teacherSubjectApi,
  ...levelSubjectApi,
  ...availabilityApi,
  ...teacherClassApi,
  ...dashboardApi,
  ...roomsApi,
  ...authApi,
  ...usersApi,
  ...analysisApi,
  ...classesApi,
  ...classroomsApi,
  ...timeSlotsApi,
  ...timetableApi,
  ...examsApi,
};
contextBridge.exposeInMainWorld("api", api);

declare global {
  interface Window {
    api: typeof api;
  }
}
