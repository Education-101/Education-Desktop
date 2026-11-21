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
  studentsApi,
  classLifeApi,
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
  /** Called when a language is picked in the window's Language menu. */
  onLanguageMenu: (callback: (lang: string) => void) => {
    const listener = (_event: unknown, lang: string) => callback(lang);
    ipcRenderer.on("language:set", listener);
    return () => {
      ipcRenderer.off("language:set", listener);
    };
  },
  /** Tell the window's menu which language the page shows. */
  reportLanguage: (lang: string) => ipcRenderer.send("language:current", lang),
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
  ...studentsApi,
  ...classLifeApi,
};
contextBridge.exposeInMainWorld("api", api);

declare global {
  interface Window {
    api: typeof api;
  }
}
