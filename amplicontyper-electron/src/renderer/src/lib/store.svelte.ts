import type { AmpliconTyperRunParameters, AppState } from "../../../shared/types";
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
