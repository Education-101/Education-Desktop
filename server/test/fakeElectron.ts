// Stand-in for the `electron` module in the client contract test:
// ipcRenderer.invoke calls straight into whatever ipcMain.handle registered.
type Handler = (event: unknown, ...args: unknown[]) => unknown;
const handlers = new Map<string, Handler>();

export const ipcMain = {
  handle: (channel: string, handler: Handler) => handlers.set(channel, handler),
};

// tokenStore.ts imports these; the test uses its in-memory store instead
export const app = {};
export const safeStorage = {};

export const ipcRenderer = {
  invoke: async (channel: string, ...args: unknown[]) => {
    const handler = handlers.get(channel);
    if (!handler) throw new Error(`No handler for ${channel}`);
    return handler({}, ...args);
  },
};
