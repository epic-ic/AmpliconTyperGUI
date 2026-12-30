// TODO: add AT version
export interface AmpliconTyperVersions {
  ampliconTyperGUI: string;
}

export interface MetadataFileParameters {
  filePath: string;
  delimiter: string;
  descriptionColumn: string;
}

// Parameters which are shared between both run parameters types
export interface BaseRunParameters {
  modelFile: string;
  outputReportFile: string;
  metadataFile?: MetadataFileParameters;
}

export enum SampleFileType {
  BAM = "BAM",
  FASTQ = "FASTQ"
}

export interface BAMRunParameters extends BaseRunParameters {
  sampleFileType: SampleFileType.BAM;
  bamLoc: string;
}

export interface FASTQRunParameters extends BaseRunParameters {
  sampleFileType: SampleFileType.FASTQ;
  fastqDir: string;
  outputBamDir: string;
}

export type AmpliconTyperRunParameters = BAMRunParameters | FASTQRunParameters;

export interface AmpliconTyperSettings {
  // TODO: These settings change more rarely than the run parameters
  cpus: number;
  maxSoftClip: number;
  maxReadLengthDifference: number;
}

export interface AmpliconTyperRunOptions {
  parameters: AmpliconTyperRunParameters;
  settings: AmpliconTyperSettings;
}

export interface AppState {
  doneInitialSubmit: boolean;
  doneInitialValidate: boolean;
  availableMetadataColumns: string[];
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
  readTextFile: (filePath: string) => Promise<string>;
  showOpenFileDialog: (options: OpenFileDialogOptions) => Promise<string | null>;
  showSaveFileDialog: (option: SaveFileDialogOptions) => Promise<string | null>;
  openRunReport: (reportFilePath: string) => Promise<void>;
  onChunk: (callback: (chunk: ArrayBuffer) => void) => void;
  onEnd: (callback: () => void) => void;
  onSuccess: (callback: () => void) => void;
  onError: (callback: (message: string, detail: string) => void) => void;
}
