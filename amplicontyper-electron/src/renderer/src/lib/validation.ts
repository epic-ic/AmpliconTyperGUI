import Papa from "papaparse";
import { appState } from "$lib/store.svelte";
import { ampliconTyperAPI } from "$lib/ampliconTyperAPI.svelte";

type ValidationResult = {
  success: boolean;
  message?: string;
};

export const validateMetadataFile = async (
  metadataFilePath: string,
  delimiter: string
): Promise<ValidationResult> => {
  appState.availableMetadataColumns = [];
  let availableColumns: string[] = [];
  if (metadataFilePath) {
    // Read file and check if it is a valid delimited file
    let fileText;
    try {
      fileText = await ampliconTyperAPI.readTextFile(metadataFilePath);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return { success: false, message: `Cannot read file: ${message}` };
    }

    const result = Papa.parse(fileText, {
      header: true,
      skipEmptyLines: true,
      delimiter: delimiter
    });

    // If parse errors, just report the first one
    if (result.errors.length > 0) {
      const firstError = result.errors[0];
      const rowIdx = (firstError.row ?? 0) + 1;
      return {
        success: false,
        message: `Row ${rowIdx} is invalid. ${firstError.message}`
      };
    }

    if (result.data.length === 0) {
      return { success: false, message: "File contains 0 rows" };
    }

    if (!result.meta.fields || result.meta.fields.length < 2) {
      return { success: false, message: "Expected at least two columns" };
    }
    availableColumns = result.meta.fields || [];
  }

  // No errors, or no file set, so update available metadata columns in the store
  appState.availableMetadataColumns = [...availableColumns];

  return { success: true };
};

export const validateMetadataDescriptionColumn = (descriptionColumn: string): ValidationResult => {
  // Check if currently set description column is in the list of available columns in the
  // metadata file.
  if (!descriptionColumn) {
    return { success: false, message: "Required value" };
  }
  if (descriptionColumn && !appState.availableMetadataColumns.includes(descriptionColumn)) {
    return {
      success: false,
      message: `Column "${descriptionColumn}" is not present in metadata file.`
    };
  }

  return { success: true };
};
