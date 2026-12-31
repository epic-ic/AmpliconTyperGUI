import type { BAMRunParameters, FASTQRunParameters } from "../../../shared/types";
import { SampleFileType } from "../../../shared/types";

// Keep all parameters value in a type intersecting both sample type parameters, which can
// be bound to the form
export type RunParametersForm = Omit<BAMRunParameters, "sampleFileType"> &
  Omit<FASTQRunParameters, "sampleFileType"> & {
    sampleFileType: SampleFileType;
  };

export type ErrorProperties = Record<string, { errors?: string[]; properties?: ErrorProperties }>;
