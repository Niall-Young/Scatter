import { contextBridge, ipcRenderer } from "electron";
import type {
  AchievementState,
  AppSettings,
  AppUpdateState,
  Attachment,
  AttachmentInput,
  MarkdownCopyRequest,
  OpenProjectResult,
  ScatterDocument,
  ScatterProjectInfo
} from "../shared/types";

const api = {
  getAchievements: (): Promise<AchievementState> => ipcRenderer.invoke("scatter:get-achievements"),
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke("scatter:get-settings"),
  saveSettings: (settings: AppSettings): Promise<AppSettings> => ipcRenderer.invoke("scatter:save-settings", settings),
  updates: {
    getState: (): Promise<AppUpdateState> => ipcRenderer.invoke("scatter:updates:get-state"),
    check: (): Promise<AppUpdateState> => ipcRenderer.invoke("scatter:updates:check"),
    download: (): Promise<AppUpdateState> => ipcRenderer.invoke("scatter:updates:download"),
    install: (): Promise<AppUpdateState> => ipcRenderer.invoke("scatter:updates:install"),
    onStateChange: (listener: (state: AppUpdateState) => void): (() => void) => {
      const channel = "scatter:updates:state-changed";
      const wrappedListener = (_event: Electron.IpcRendererEvent, state: AppUpdateState): void => listener(state);
      ipcRenderer.on(channel, wrappedListener);
      return () => ipcRenderer.removeListener(channel, wrappedListener);
    }
  },
  getRecentProjects: (): Promise<ScatterProjectInfo[]> => ipcRenderer.invoke("scatter:get-recent-projects"),
  removeRecentProject: (projectPath: string): Promise<ScatterProjectInfo[]> =>
    ipcRenderer.invoke("scatter:remove-recent-project", projectPath),
  reorderRecentProjects: (projectPaths: string[]): Promise<ScatterProjectInfo[]> =>
    ipcRenderer.invoke("scatter:reorder-recent-projects", projectPaths),
  createProject: (): Promise<OpenProjectResult | null> => ipcRenderer.invoke("scatter:create-project"),
  openProject: (): Promise<OpenProjectResult | null> => ipcRenderer.invoke("scatter:open-project"),
  openKnownProject: (projectPath: string): Promise<OpenProjectResult> =>
    ipcRenderer.invoke("scatter:open-known-project", projectPath),
  chooseAttachments: (projectPath: string): Promise<Attachment[]> => ipcRenderer.invoke("scatter:choose-attachments", projectPath),
  saveDocument: (projectPath: string, document: ScatterDocument): Promise<ScatterDocument> =>
    ipcRenderer.invoke("scatter:save-document", projectPath, document),
  copyMarkdown: (request: MarkdownCopyRequest): Promise<void> => ipcRenderer.invoke("scatter:copy-markdown", request),
  saveAttachments: (projectPath: string, inputs: AttachmentInput[]): Promise<Attachment[]> =>
    ipcRenderer.invoke("scatter:save-attachments", projectPath, inputs),
  saveClipboardImage: (projectPath: string): Promise<Attachment | null> =>
    ipcRenderer.invoke("scatter:save-clipboard-image", projectPath),
  saveClipboardFiles: (projectPath: string): Promise<Attachment[]> =>
    ipcRenderer.invoke("scatter:save-clipboard-files", projectPath),
  showInFolder: (targetPath: string): Promise<void> => ipcRenderer.invoke("scatter:show-in-folder", targetPath)
};

contextBridge.exposeInMainWorld("scatter", api);

export type ScatterApi = typeof api;
