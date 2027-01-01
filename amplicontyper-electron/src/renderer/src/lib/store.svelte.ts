import type { AmpliconTyperSettings, AppState } from "../../../shared/types";
import { SampleFileType } from "../../../shared/types";
import type { RunParametersForm } from "$lib/types";

export const appState: AppState = $state({
  doneInitialValidate: false,
  doneInitialSubmit: false,
  availableMetadataColumns: []
});

export const defaultRunParameters = (): RunParametersForm => ({
  // both types
  sampleFileType: SampleFileType.FASTQ,
  modelFile: "",
  outputReportFile: "",
  metadataFile: {
    filePath: "",
    delimiter: "\t",
    descriptionColumn: ""
  },
  // FASTQ only
  fastqDir: "",
  outputBamDir: "",
  // BAM only
  bamLoc: ""
});

export const runParameters: RunParametersForm = $state(defaultRunParameters());

export const defaultSettings = (): AmpliconTyperSettings => ({
  cpus: 1,
  maxSoftClip: 10_000,
  maxReadLengthDifference: 20
});

export const settings: AmpliconTyperSettings = $state(defaultSettings());
