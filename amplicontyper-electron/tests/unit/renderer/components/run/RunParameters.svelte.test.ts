import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@testing-library/svelte";
import RunRelatedComponentInTestContext from "./RunRelatedComponentInTestContext.svelte";
import { SampleFileType } from "../../../../../src/shared/types";
import { type AmpliconTyperAPI } from "$lib/ampliconTyperAPI.svelte";
import { mockAmpliconTyperAPI } from "../../MockAmpliconTyperAPI.svelte";
import {
  defaultRunParameters,
  defaultSettings,
  runParameters,
  appState
} from "../../../../../src/renderer/src/lib/store.svelte";

describe("RunParameters", () => {
  const user = userEvent.setup();

  const settings = defaultSettings();

  let mockAPI: AmpliconTyperAPI;

  const initialiseParameters = (): void => {
    // reset runParameters in store
    const defaultValues = defaultRunParameters();

    Object.entries(defaultValues).forEach(([key, value]) => {
      (runParameters as any)[key] = value;
    });
  };

  beforeAll(async () => {
    mockAPI = mockAmpliconTyperAPI({});
  });

  beforeEach(() => {
    appState.doneInitialSubmit = false;
    appState.doneInitialValidate = false;
    appState.availableMetadataColumns = [];
    initialiseParameters();

    const mockShowOpenFileDialog = vi.fn().mockImplementation((options) => {
      if (options.title == "BAM location") {
        return "/test/bams";
      }
      if (options.title == "FASTQ folder") {
        return "/test/fastq";
      }
      if (options.title == "Metadata file") {
        return "/test/metadata.tsv";
      }
      if (options.title == "Model file") {
        return "/test/model.pkl";
      }
      if (options.title == "Output BAM folder") {
        return "/test/outputBAM";
      }
      throw new Error(`unexpected title: ${options.title}`);
    });

    const mockShowSaveFileDialog = vi.fn().mockImplementation((options) => {
      if (options.title == "Output report file name") {
        return "/test/output.html";
      }
      throw new Error(`unexpected title: ${options.title}`);
    });

    window.api = {
      showOpenFileDialog: mockShowOpenFileDialog,
      showSaveFileDialog: mockShowSaveFileDialog
    } as any;
  });

  const renderSut = (): HTMLElement => {
    const { container } = render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    return container;
  };

  const getBAMSampleTypeRadio = (): HTMLElement => screen.getByRole("radio", { name: "BAM" });
  const getFASTQSampleTypeRadio = (): HTMLElement => screen.getByRole("radio", { name: "FASTQ" });
  const getFASTQFolderInput = (): HTMLElement => screen.getByLabelText("FASTQ folder");
  const getBAMLocationInput = (): HTMLElement => screen.getByLabelText("BAM location");
  const getModelFileInput = (): HTMLElement => screen.getByLabelText("Model file");
  const getOutputBAMFolderInput = (): HTMLElement => screen.getByLabelText("Output BAM folder");
  const getOutputReportFileInput = (): HTMLElement =>
    screen.getByLabelText("Output report file name");
  const getMetadataFileInput = (): HTMLElement => screen.getByLabelText("Metadata file");
  const getMetadataFileDelimiterSelect = (): HTMLElement =>
    screen.getByLabelText("Metadata file delimiter");
  const getDescriptionColumnSelect = (): HTMLElement => screen.getByLabelText("Description column");
  const getRunButton = (): HTMLElement => screen.getByTestId("run");

  const expectNoErrors = (container: HTMLElement): void =>
    expect(container.querySelectorAll(".field-error")).toHaveLength(0);
  const expectErrors = (
    container: HTMLElement,
    errorFields: { field: string; error?: string }[]
  ): void => {
    errorFields.forEach(({ field, error }) => {
      const container = screen.getByTestId(`${field}-container`);
      const errorEl = within(container).getByTestId(`${field}-error`);
      const expectedError = error || /Required value/;
      expect(errorEl).toHaveTextContent(expectedError);
      expect(errorEl).toHaveClass("field-error");
    });
    expect(container.querySelectorAll(".field-error")).toHaveLength(errorFields.length);
  };

  const expectCommonElements = async (): Promise<void> => {
    expect(getBAMSampleTypeRadio()).toHaveAttribute("id", "bam");
    expect(getFASTQSampleTypeRadio()).toHaveAttribute("id", "fastq");
    expect(getModelFileInput()).toHaveAttribute("id", "model-field");
    expect(getMetadataFileInput()).toHaveAttribute("id", "metadata-file-field");
    expect(getMetadataFileDelimiterSelect()).toHaveAttribute("id", "metadata-file-delimiter-field");
    expect(getDescriptionColumnSelect()).toHaveAttribute(
      "id",
      "metadata-file-description-column-field"
    );
    expect(getOutputReportFileInput()).toHaveAttribute("id", "output-report-file-field");

    expect(getRunButton()).toBeVisible();
  };

  test("renders as expected when sample file type is FASTQ", async () => {
    renderSut();
    await expectCommonElements();
    expect(getBAMSampleTypeRadio()).not.toBeChecked();
    expect(getFASTQSampleTypeRadio()).toBeChecked();
    expect(getFASTQFolderInput()).toHaveAttribute("id", "fastq-dir-field");
    expect(getOutputBAMFolderInput()).toHaveAttribute("id", "output-bam-dir-field");
    expect(screen.queryByLabelText("BAM location")).toBeNull();
  });

  test("renders as expected when sample file type is BAM", async () => {
    runParameters.sampleFileType = SampleFileType.BAM;
    renderSut();
    await expectCommonElements();
    expect(getBAMSampleTypeRadio()).toBeChecked();
    expect(getFASTQSampleTypeRadio()).not.toBeChecked();
    expect(getBAMLocationInput()).toHaveAttribute("id", "bam-loc-field");
    expect(screen.queryByLabelText("FASTQ folder")).toBeNull();
    expect(screen.queryByLabelText("Output BAM folder")).toBeNull();
  });

  test("sample file type radio buttons update value", async () => {
    renderSut();
    expect(runParameters.sampleFileType).toBe(SampleFileType.FASTQ);
    const bam = getBAMSampleTypeRadio();
    const fastq = getFASTQSampleTypeRadio();

    await user.click(bam);
    expect(runParameters.sampleFileType).toBe(SampleFileType.BAM);
    expect(bam).toBeChecked();
    expect(fastq).not.toBeChecked();

    await user.click(fastq);
    expect(runParameters.sampleFileType).toBe(SampleFileType.FASTQ);
    expect(bam).not.toBeChecked();
    expect(fastq).toBeChecked();
  });

  test("shows expected errors for incomplete FASTQ form", async () => {
    const container = renderSut();
    await user.click(getRunButton());
    expectErrors(container, [
      { field: "fastq-dir-field" },
      { field: "model-field" },
      { field: "output-report-file-field" },
      { field: "output-bam-dir-field" }
    ]);
  });

  test("shows expected errors for incomplete BAM form", async () => {
    const container = renderSut();
    await user.click(getBAMSampleTypeRadio());
    await user.click(getRunButton());
    expectErrors(container, [
      { field: "bam-loc-field" },
      { field: "model-field" },
      { field: "output-report-file-field" }
    ]);
  });

  test("does not validate before Run button pressed, and does not submit Run if form is not valid", async () => {
    const container = renderSut();
    await expectNoErrors(container);

    // Fill in one value - should see no error message for others
    await user.click(getFASTQFolderInput());
    await expectNoErrors(container);

    // Press Run button - should see errors
    await user.click(getRunButton());
    expectErrors(container, [
      { field: "model-field" },
      { field: "output-report-file-field" },
      { field: "output-bam-dir-field" }
    ]);
    expect(mockAPI.runAmpliconTyper).not.toHaveBeenCalled();
  });

  test("submits run if form is validly completed for FASTQ", async () => {
    renderSut();
    await user.click(getFASTQFolderInput());
    await user.click(getModelFileInput());
    await user.click(getOutputBAMFolderInput());
    await user.click(getOutputReportFileInput());
    await user.click(getRunButton());
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledOnce();
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledWith(
      {
        ...defaultRunParameters(),
        sampleFileType: "FASTQ",
        fastqDir: "/test/fastq",
        modelFile: "/test/model.pkl",
        outputBamDir: "/test/outputBAM",
        outputReportFile: "/test/output.html"
      },
      settings
    );
  });

  test("submits run if form is validly completed for BAM", async () => {
    renderSut();
    await user.click(getBAMSampleTypeRadio());
    await user.click(getBAMLocationInput());
    await user.click(getModelFileInput());
    await user.click(getOutputReportFileInput());
    await user.click(getRunButton());
    await expect(mockAPI.runAmpliconTyper).toHaveBeenCalledOnce();
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledWith(
      {
        ...defaultRunParameters(),
        sampleFileType: "BAM",
        bamLoc: "/test/bams",
        modelFile: "/test/model.pkl",
        outputReportFile: "/test/output.html"
      },
      settings
    );
  });

  const metadataFileContent = "TestSample\tTestDescription\nsample1\tdescription1";
  test("validly completes with metadata file", async () => {
    const mockReadTextFile = vi.fn().mockImplementation(async () => metadataFileContent);
    mockAPI.readTextFile = mockReadTextFile;
    renderSut();

    await user.click(getFASTQFolderInput());
    await user.click(getModelFileInput());
    await user.click(getOutputBAMFolderInput());
    await user.click(getOutputReportFileInput());

    const delimiterSelect = getMetadataFileDelimiterSelect();
    const descriptionColSelect = getDescriptionColumnSelect();
    expect(delimiterSelect).toBeDisabled();
    expect(descriptionColSelect).toBeDisabled();

    await user.click(getMetadataFileInput());
    await waitFor(() => {
      expect(delimiterSelect).not.toBeDisabled();
      expect(descriptionColSelect).not.toBeDisabled();
      expect(appState.availableMetadataColumns.length).toBe(2);
    });

    // Metadata file should now be clearable
    const mfileContainer = screen.getByTestId("metadata-file-field-container");
    expect(within(mfileContainer).getByLabelText("Clear value")).toBeVisible();

    // select description column
    await user.click(descriptionColSelect);
    expect(screen.queryByText("TestSample")).not.toBeNull();
    expect(screen.queryByText("TestDescription")).not.toBeNull();
    await user.click(screen.getByText("TestDescription"));
    expect(getDescriptionColumnSelect()).toHaveTextContent("TestDescription");

    // wait for open combobox to close
    await waitFor(() => {
      expect(screen.queryByText("TestSample")).toBeNull();
    });

    await user.click(getRunButton());
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledOnce();
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledWith(
      {
        ...defaultRunParameters(),
        sampleFileType: "FASTQ",
        fastqDir: "/test/fastq",
        modelFile: "/test/model.pkl",
        outputBamDir: "/test/outputBAM",
        outputReportFile: "/test/output.html",
        metadataFile: {
          filePath: "/test/metadata.tsv",
          delimiter: "\t",
          descriptionColumn: "TestDescription"
        }
      },
      settings
    );
  });

  test("validly completes with metadata file and non-default delimiter", async () => {
    const metadataFileCSVContent = "TestSample,TestDescription\nsample1,description1";
    const mockReadTextFile = vi.fn().mockImplementation(async () => metadataFileCSVContent);
    mockAPI.readTextFile = mockReadTextFile;
    renderSut();

    await user.click(getBAMSampleTypeRadio());
    await user.click(getBAMLocationInput());
    await user.click(getModelFileInput());
    await user.click(getOutputReportFileInput());

    const delimiterSelect = getMetadataFileDelimiterSelect();
    const descriptionColSelect = getDescriptionColumnSelect();

    await user.click(getMetadataFileInput());
    await waitFor(() => {
      expect(delimiterSelect).not.toBeDisabled();
    });

    await user.click(delimiterSelect);

    await waitFor(() => {
      expect(screen.getByText("comma").parentElement).toHaveAttribute("data-value", ",");
      expect(screen.getByText("space").parentElement).toHaveAttribute("data-value", " ");
      expect(screen.getByText("semicolon").parentElement).toHaveAttribute("data-value", ";");
    });

    //select comma
    await user.click(screen.getByText("comma"));
    // wait for open combobox to close
    await waitFor(() => {
      expect(screen.queryByText("space")).toBeNull();
    });

    // select description column
    await user.click(descriptionColSelect);
    await user.click(screen.getByText("TestDescription"));

    // wait for open combobox to close
    await waitFor(() => {
      expect(screen.queryByText("TestSample")).toBeNull();
    });

    await user.click(getRunButton());
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledWith(
      {
        ...defaultRunParameters(),
        sampleFileType: "BAM",
        bamLoc: "/test/bams",
        modelFile: "/test/model.pkl",
        outputReportFile: "/test/output.html",
        metadataFile: {
          filePath: "/test/metadata.tsv",
          delimiter: ",",
          descriptionColumn: "TestDescription"
        }
      },
      settings
    );
  });

  test("metadata file validation error displayed before first submit", async () => {
    const metadataFileBadContent = "NOT A VALID FILE";
    const mockReadTextFile = vi.fn().mockImplementation(async () => metadataFileBadContent);
    mockAPI.readTextFile = mockReadTextFile;
    const container = renderSut();
    await user.click(getMetadataFileInput());
    await waitFor(() => {
      expectErrors(container, [{ field: "metadata-file-field", error: "File contains 0 rows" }]);
    });
  });

  test("validation error displayed on submit for missing description column if metadata file selected", async () => {
    const mockReadTextFile = vi.fn().mockImplementation(async () => metadataFileContent);
    mockAPI.readTextFile = mockReadTextFile;
    const container = renderSut();

    await user.click(getFASTQFolderInput());
    await user.click(getModelFileInput());
    await user.click(getOutputBAMFolderInput());
    await user.click(getOutputReportFileInput());

    await user.click(getMetadataFileInput());
    await user.click(getRunButton());
    expectErrors(container, [{ field: "metadata-file-description-column-field" }]);
    expect(mockAPI.runAmpliconTyper).not.toHaveBeenCalled();
  });

  test("gets FASTQ run parameters from store", () => {
    runParameters.sampleFileType = SampleFileType.FASTQ;
    runParameters.fastqDir = "/store/fastq";
    runParameters.modelFile = "/store/model.pkl";
    runParameters.outputReportFile = "/store/output.html";
    runParameters.outputBamDir = "/store/outputBAM";
    renderSut();
    expect(getFASTQSampleTypeRadio()).toBeChecked();
    expect(screen.getByTestId("fastq-dir-field-value")).toHaveTextContent("/store/fastq");
    expect(screen.getByTestId("model-field-value")).toHaveTextContent("/store/model.pkl");
    expect(screen.getByTestId("output-report-file-field-value")).toHaveTextContent(
      "/store/output.html"
    );
    expect(screen.getByTestId("output-bam-dir-field-value")).toHaveTextContent("/store/outputBAM");
  });

  test("gets BAM run parameters from store", () => {
    runParameters.sampleFileType = SampleFileType.BAM;
    runParameters.bamLoc = "/store/bams";
    runParameters.modelFile = "/store/model.pkl";
    runParameters.outputReportFile = "/store/output.html";
    renderSut();
    expect(getBAMSampleTypeRadio()).toBeChecked();
    expect(screen.getByTestId("bam-loc-field-value")).toHaveTextContent("/store/bams");
    expect(screen.getByTestId("model-field-value")).toHaveTextContent("/store/model.pkl");
    expect(screen.getByTestId("output-report-file-field-value")).toHaveTextContent(
      "/store/output.html"
    );
  });

  test("validates on load if initial submit has been done", async () => {
    appState.doneInitialSubmit = true;
    const container = renderSut();
    await waitFor(() => {
      expectErrors(container, [
        { field: "fastq-dir-field" },
        { field: "model-field" },
        { field: "output-report-file-field" },
        { field: "output-bam-dir-field" }
      ]);
    });
  });
});
