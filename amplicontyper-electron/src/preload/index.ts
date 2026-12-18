import { contextBridge, ipcRenderer } from "electron";
import {
  OpenFileDialogOptions,
  SaveFileDialogOptions,
  AmpliconTyperRunOptions,
  AmpliconTyperWindowAPI
} from "../shared/types";

// Custom API for renderer
const api: AmpliconTyperWindowAPI = {
  ampliconTyperVersions: () => {
    return ipcRenderer.invoke("amplicontyper-versions");
  },
  runAmpliconTyper: (options: AmpliconTyperRunOptions) => {
    return ipcRenderer.invoke("run-amplicontyper", options);
  },
  showOpenFileDialog: (options: OpenFileDialogOptions) =>
    ipcRenderer.invoke("show-open-file-dialog", options),
  showSaveFileDialog: (options: SaveFileDialogOptions) =>
    ipcRenderer.invoke("show-save-file-dialog", options),
  readTextFile: (path: string) => {
    return ipcRenderer.invoke("read-text-file", path);
  },
  openRunReport: (reportFilePath: string) => ipcRenderer.invoke("open-run-report", reportFilePath),
  onChunk: (callback) => ipcRenderer.on("stream-chunk", (_event, value) => callback(value)),
  onEnd: (callback) => ipcRenderer.on("stream-end", (_event) => callback()),
  onSuccess: (callback) => ipcRenderer.on("success", (_event) => callback()),
  onError: (callback) => ipcRenderer.on("error", (_event, error, detail) => callback(error, detail))
};

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error(error);
  }
} else {
  // @ts-ignore (define in dts)
  window.api = api;
}
