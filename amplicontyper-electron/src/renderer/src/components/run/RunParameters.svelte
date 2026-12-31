<script lang="ts">
  import { z } from "zod";
  import { Button } from "$lib/shadcn/ui/button";
  import FormField from "../forms/FormField.svelte";
  import { Label } from "$lib/shadcn/ui/label";
  import * as RadioGroup from "$lib/shadcn/ui/radio-group";
  import * as Select from "$lib/shadcn/ui/select";
  import { ampliconTyperAPI } from "$lib/ampliconTyperAPI.svelte";
  import { appState, runParameters, settings } from "$lib/store.svelte";
  import FileSelect from "../forms/FileSelect.svelte";
  import Settings from "./Settings.svelte";
  import { runParametersSchema } from "./RunFormSchema";
  import { type AmpliconTyperRunParameters, SampleFileType } from "../../../../shared/types";

  type ErrorProperties = Record<string, { errors?: string[]; properties?: ErrorProperties }>;

  let errors = $state<ErrorProperties>({});

  const labels = {
    sampleFileType: {
      label: "Sample file type",
      help: "Select whether your input files are in FASTQ or BAM format"
    },
    // TODO: single file location options
    bamLoc: {
      label: "BAM location",
      help: "Folder which contains either input BAM files, or an individual BAM and corresponding BAM index files (.bai)."
    },
    fastqDir: {
      label: "FASTQ folder",
      help: "Folder which contains input FASTQ files."
    },
    modelFile: {
      label: "Model file",
      help: "Pickle (.pkl) file containing pre-trained model. Model must be trained on same reference."
    },
    metadataFile: {
      label: "Metadata file",
      help: "Delimited file containing sample descriptions."
    },
    metadataFileDelimiter: {
      label: "Metadata file delimiter",
      help: "Character used to delimit values in the metadata file."
    },
    metadataFileDescriptionColumn: {
      label: "Description column",
      help: "Name of the column in the metadata file which contains sample descriptions."
    },
    outputReportFile: {
      label: "Output report file name",
      help: "Path of output HTML file to store classification results."
    },
    outputBamDir: {
      label: "Output BAM folder",
      help: "Folder to which mapped BAMS will be saved."
    }
  };

  const metadataDelimiters = [
    { label: "tab", value: "\t" },
    { label: "comma", value: "," },
    { label: "space", value: " " },
    { label: "semicolon", value: ";" }
  ];

  async function validate(parameters?: AmpliconTyperRunParameters): Promise<boolean> {
    if (!parameters) {
      parameters = runParameters as AmpliconTyperRunParameters;
    }
    const result = await runParametersSchema().safeParseAsync({ ...parameters });
    if (!result.success) {
      const errorProperties = z.treeifyError(result.error).properties;
      if (appState.doneInitialSubmit) {
        errors = errorProperties || {};
      } else {
        // In the special case where we're updating metadata file before initial
        // submit we do want to see errors for the file (which explains why description
        // column options may not appear) but not for anything else.
        if (errorProperties?.metadataFile?.properties) {
          errors = {
            metadataFile: {
              properties: errorProperties.metadataFile.properties
            }
          };
        } else {
          // metadata file is ok, so clear any errors
          errors = {};
        }
      }
    } else {
      errors = {};
    }
    appState.doneInitialValidate = true;
    return result.success;
  }

  async function onChange(metadataFileChange = false): Promise<void> {
    // validate after every change after initial failed submit, so user
    // can see when form becomes valid
    // In the case of metadataFilePath or delimiter - because this selection creates
    // the options for description column, we want to see any errors
    // for that immediately, and also want to trigger the validate code
    // to generate the columns.
    if (appState.doneInitialSubmit || metadataFileChange) {
      await validate();
    }
  }

  async function onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    appState.doneInitialSubmit = true;
    const parameters = $state.snapshot(runParameters) as AmpliconTyperRunParameters;
    const valid = await validate(parameters);
    if (valid) {
      await ampliconTyperAPI.runAmpliconTyper(parameters, $state.snapshot(settings));
    }
  }

  // We may be reloading after nav to another page - validate if initial submit has been done
  if (appState.doneInitialSubmit) {
    validate();
  }
</script>

<h2 data-testid="new-run-title">New Run</h2>
<form onsubmit={onSubmit}>
  <div id="scrolling-container" class="max-h-[calc(100vh-10rem)] overflow-y-auto px-2">
    <div class="space-y-2 py-3">
      <FormField
        label={labels.sampleFileType.label}
        help={labels.sampleFileType.help}
        error={errors.sampleFileType?.errors}
      >
        <RadioGroup.Root id="sample-file-type-field" bind:value={runParameters.sampleFileType}>
          <div class="flex items-center gap-3">
            <RadioGroup.Item value="FASTQ" id="fastq" />
            <Label for="fastq">FASTQ</Label>
          </div>
          <div class="flex items-center gap-3">
            <RadioGroup.Item value="BAM" id="bam" />
            <Label for="bam">BAM</Label>
          </div>
        </RadioGroup.Root>
      </FormField>
    </div>
    {#if runParameters.sampleFileType == SampleFileType.BAM}
      <FormField
        label={labels.bamLoc.label}
        help={labels.bamLoc.help}
        error={errors.bamLoc?.errors}
        labelFor="bam-loc-field"
      >
        <FileSelect
          id="bam-loc-field"
          title={labels.bamLoc.label}
          save={false}
          selectFolder={true}
          onchange={onChange}
          bind:value={runParameters.bamLoc}
        ></FileSelect>
      </FormField>
    {/if}
    {#if runParameters.sampleFileType == SampleFileType.FASTQ}
      <FormField
        label={labels.fastqDir.label}
        help={labels.fastqDir.help}
        error={errors.fastqDir?.errors}
        labelFor="fastq-dir-field"
      >
        <FileSelect
          id="fastq-dir-field"
          title={labels.fastqDir.label}
          save={false}
          selectFolder={true}
          onchange={onChange}
          bind:value={runParameters.fastqDir}
        ></FileSelect>
      </FormField>
    {/if}
    <FormField
      label={labels.modelFile.label}
      help={labels.modelFile.help}
      error={errors.modelFile?.errors}
      labelFor="model-field"
    >
      <FileSelect
        id="model-field"
        title={labels.modelFile.label}
        save={false}
        selectFolder={false}
        filters={[{ name: "Pickle Files", extensions: ["pkl"] }]}
        onchange={onChange}
        bind:value={runParameters.modelFile}
      ></FileSelect>
    </FormField>
    <FormField
      label={labels.metadataFile.label}
      help={labels.metadataFile.help}
      error={errors.metadataFile?.properties?.filePath?.errors}
      labelFor="metadata-file-field"
    >
      <FileSelect
        id="metadata-file-field"
        title={labels.metadataFile.label}
        save={false}
        selectFolder={false}
        filters={[{ name: "Metadata Files", extensions: ["tsv", "csv", "txt"] }]}
        allowClear={true}
        onchange={() => onChange(true)}
        bind:value={runParameters.metadataFile!.filePath}
      ></FileSelect>
    </FormField>
    <div class="flex space-x-5 gap-5">
      <FormField
        label={labels.metadataFileDelimiter.label}
        help={labels.metadataFileDelimiter.help}
        error={errors.metadataFile?.properties?.delimiter?.errors}
        labelFor="metadata-file-delimiter-field"
      >
        <Select.Root
          disabled={!runParameters.metadataFile!.filePath}
          type="single"
          items={metadataDelimiters}
          bind:value={runParameters.metadataFile!.delimiter}
          onValueChange={() => onChange(true)}
        >
          <Select.Trigger id="metadata-file-delimiter-field" class="w-24">
            <Select.Value placeholder="Metadata file delimiter" />
          </Select.Trigger>
          <Select.Content>
            {#each metadataDelimiters as delimiter (delimiter.value)}
              <Select.Item value={delimiter.value} label={delimiter.label}>
                {delimiter.label}
              </Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
      </FormField>
      <FormField
        label={labels.metadataFileDescriptionColumn.label}
        help={labels.metadataFileDescriptionColumn.help}
        error={errors.metadataFile?.properties?.descriptionColumn?.errors}
        labelFor="metadata-file-description-column-field"
      >
        <Select.Root
          disabled={!appState.availableMetadataColumns.length}
          type="single"
          items={appState.availableMetadataColumns.map((s: string) => ({ value: s, label: s }))}
          bind:value={runParameters.metadataFile!.descriptionColumn}
          onValueChange={() => onChange(true)}
        >
          <Select.Trigger id="metadata-file-description-column-field" class="w-60">
            <Select.Value placeholder="Description column" />
          </Select.Trigger>
          <Select.Content>
            {#each appState.availableMetadataColumns as column (column)}
              <Select.Item value={column} label={column}>
                {column}
              </Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
      </FormField>
    </div>
    <FormField
      label={labels.outputReportFile.label}
      help={labels.outputReportFile.help}
      error={errors.outputReportFile?.errors}
      labelFor="output-report-file-field"
    >
      <FileSelect
        id="output-report-file-field"
        title={labels.outputReportFile.label}
        save={true}
        selectFolder={false}
        filters={[{ name: "HTML Files", extensions: ["html"] }]}
        onchange={onChange}
        bind:value={runParameters.outputReportFile}
      ></FileSelect>
    </FormField>
    {#if runParameters.sampleFileType == SampleFileType.FASTQ}
      <FormField
        label={labels.outputBamDir.label}
        help={labels.outputBamDir.help}
        error={errors.outputBamDir?.errors}
        labelFor="output-bam-dir-field"
      >
        <FileSelect
          id="output-bam-dir-field"
          title={labels.outputBamDir.label}
          save={false}
          selectFolder={true}
          onchange={onChange}
          bind:value={runParameters.outputBamDir}
        ></FileSelect>
      </FormField>
    {/if}
  </div>
  <Settings></Settings>
  <Button class="action float-end mt-2" onclick={onSubmit} data-testid="run">Start run</Button>
</form>
