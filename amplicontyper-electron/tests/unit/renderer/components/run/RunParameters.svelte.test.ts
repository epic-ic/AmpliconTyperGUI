import {beforeAll, beforeEach, describe, expect, test, vi} from "vitest";
import userEvent from "@testing-library/user-event";
import {render, screen, waitFor} from "@testing-library/svelte";
import RunRelatedComponentInTestContext from "./RunRelatedComponentInTestContext.svelte";
import {SampleFileType} from "../../../../../src/shared/types";
import { type AmpliconTyperAPI } from "$lib/ampliconTyperAPI.svelte";
import { mockAmpliconTyperAPI } from "../../MockAmpliconTyperAPI.svelte";
import { screen } from "@testing-library/svelte";
import {
  defaultRunParameters,
  runParameters,
  appState
} from "../../../../../src/renderer/src/lib/store.svelte";


describe("RunParameters", () => {
  const user = userEvent.setup();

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
        return "/test/fastq";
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

  const getBAMSampleTypeRadio = () => screen.getByRole("radio", {name: "BAM"});
  const getFASTQSampleTypeRadio = () => screen.getByRole("radio", {name: "FASTQ"});

  const expectNoErrors = (): void => expect(screen.queryByText(/Required value/)).toBeNull();

  const expectCommonElements = async () => {
    expect(screen.getByRole("radiogroup")).toHaveTextContent(/BAM/);
    expect(screen.getByRole("radiogroup")).toHaveTextContent(/FASTQ/);
    expect(screen.getByLabelText("Model file")).toHaveAttribute("id", "model-field");
    expect(screen.getByLabelText("Metadata file")).toHaveAttribute("id", "metadata-file-field");
    expect(screen.getByLabelText("Metadata file delimiter")).toHaveAttribute(
        "id", "metadata-file-delimiter-field");
    expect(screen.getByLabelText("Description column")).toHaveAttribute(
        "id", "metadata-file-description-column-field");
    expect(screen.getByLabelText("Output report file name")).toHaveAttribute(
        "id",
        "output-report-file-field"
    );

    expect(screen.getByRole("button", { name: "Start run" })).toBeVisible();
  };

  test("renders as expected when sample file type is BAM", async () => {
    runParameters.sampleFileType = SampleFileType.BAM;
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    await expectCommonElements();
    expect(getBAMSampleTypeRadio()).toBeChecked();
    expect(getFASTQSampleTypeRadio()).not.toBeChecked();
    expect(screen.getByLabelText("BAM location")).toHaveAttribute("id", "bam-loc-field");
  });

  test("does not validate before Run button pressed, and does not submit Run if form is not valid", async () => {
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    await expectNoErrors();

    // Fill in one value - should see no error message for others
    await user.click(screen.getByLabelText("FASTQ folder"));
    await expectNoErrors();

    // Press Run button - should see errors
    await user.click(screen.getByTestId("run"));
    expect(screen.getAllByText(/Required value/).length).toBe(3);
    expect(mockAPI.runAmpliconTyper).not.toHaveBeenCalled();
  });

  test("submits run if form is validly completed for BAM without metadata file", async () => {
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    await user.click(getBAMSampleTypeRadio());
    // TODO: be more dry about getting these elements
    await user.click(screen.getByLabelText("BAM location"));
    await user.click(screen.getByLabelText("Model file"));
    await user.click(screen.getByLabelText("Output report file name"));
    await user.click(screen.getByTestId("run"));
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledOnce();
    expect(mockAPI.runAmpliconTyper).toHaveBeenCalledWith({
      ...defaultRunParameters(),
      sampleFileType: "BAM",
      bamLoc: "/test/bams",
      modelFile: "/test/model.pkl",
      outputReportFile: "/test/output.html"
    });
  });

  test("gets run parameters from store", () => {
    runParameters.sampleFileType = SampleFileType.BAM;
    runParameters.bamLoc = "/store/bams";
    runParameters.modelFile = "/store/model.pkl";
    runParameters.outputReportFile = "/store/output.html";
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    expect(screen.getByTestId("bam-loc-field-value")).toHaveTextContent("/store/bams");
    expect(screen.getByTestId("model-field-value")).toHaveTextContent("/store/model.pkl");
    expect(screen.getByTestId("output-report-file-field-value")).toHaveTextContent(
      "/store/output.html"
    );
  });

  test("validates on load if initial submit has been done", async () => {
    appState.doneInitialSubmit = true;
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" }
    });
    await waitFor(() => expect(screen.getAllByText(/Required value/).length).toBe(4));
  });
});
