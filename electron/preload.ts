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
} from './api';
// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...args) =>
      listener(event, ...args),
    );
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args;
    return ipcRenderer.off(channel, ...omit);
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args;
    return ipcRenderer.send(channel, ...omit);
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args;
    return ipcRenderer.invoke(channel, ...omit);
  },

  // You can expose other APTs you need here.
  // ...
});

const api = {
  ...schoolApi,
  ...teacherApi,
  ...subjectApi,
  ...levelApi,
  ...teacherSubjectApi,
  ...levelSubjectApi,
  ...availabilityApi,
  ...teacherClassApi,
  ...dashboardApi,
};
contextBridge.exposeInMainWorld("api", api);

declare global {
  interface Window {
    api: typeof api;
  }
}
