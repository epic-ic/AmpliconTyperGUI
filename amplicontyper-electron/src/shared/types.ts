// TODO: add AT version
export interface AmpliconTyperVersions {
  ampliconTyperGUI: string;
}

export interface AmpliconTyperRunParameters {
  bamDir: string;
  modelFile: string;
  outputReportFile: string;
}

export interface AmpliconTyperSettings {
  // TODO: These settings change more rarely than the run parameters
}

export interface AmpliconTyperRunOptions {
  parameters: AmpliconTyperRunParameters;
  settings: AmpliconTyperSettings;
}

export interface AppState {
  doneInitialSubmit: boolean;
  doneInitialValidate: boolean;
}

export type FileDialogFilters = {
  name: string;
  extensions: string[];
}[];

export interface SaveFileDialogOptions {
  title: string;
  defaultPath: string;
  filters?: FileDialogFilters;
}

export interface OpenFileDialogOptions extends SaveFileDialogOptions {
  selectFolder: boolean;
}

export interface AmpliconTyperWindowAPI {
  ampliconTyperVersions: () => Promise<AmpliconTyperVersions>;
  runAmpliconTyper: (options: AmpliconTyperRunOptions) => Promise<void>;
  showOpenFileDialog: (options: OpenFileDialogOptions) => Promise<string | null>;
  showSaveFileDialog: (option: SaveFileDialogOptions) => Promise<string | null>;
  openRunReport: (reportFilePath: string) => Promise<void>;
  onChunk: (callback: (chunk: ArrayBuffer) => void) => void;
  onEnd: (callback: () => void) => void;
  onSuccess: (callback: () => void) => void;
  onError: (callback: (message: string, detail: string) => void) => void;
}
