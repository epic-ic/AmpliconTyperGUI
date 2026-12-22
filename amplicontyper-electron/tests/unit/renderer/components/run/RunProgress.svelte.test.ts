import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import RunProgress from "../../../../../src/renderer/src/components/run/RunProgress.svelte";
import { runParameters } from "$lib/store.svelte";
import { mockAmpliconTyperAPI } from "../../MockAmpliconTyperAPI.svelte";
import { SampleFileType } from "../../../../../src/shared/types";

describe("RunProgress", () => {
  const user = userEvent.setup();
  const log = ["log entry 1 ", "log entry 2"];

  beforeAll(async () => {
    runParameters.modelFile = "/test/model.pkl";
    runParameters.outputReportFile = "/test/output.html";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const expectCommonRunningElements = (): void => {
    expect(screen.getByTestId("run-progress")).toHaveTextContent("Run Progress");
    expect(screen.getByTestId("running-for")).toHaveTextContent("Running classify for:");

    const modelDiv = screen.getByText(/Model:/);
    expect(within(modelDiv).getByText(/\/test\/model.pkl/)).toBeVisible();

    const outputReportDiv = screen.getByText(/Output report file:/);
    expect(within(outputReportDiv).getByText(/\/test\/output.html/)).toBeVisible();

    expect(screen.getByTestId("logs")).toHaveTextContent(/log entry 1 log entry 2/);

    expect(screen.getByTestId("run-progress-spinner")).toBeVisible();
    expect(screen.queryByTestId("run-progress-x")).toBeNull();
    expect(screen.queryByTestId("run-progress-check")).toBeNull();
    expect(screen.queryByTestId("run-error")).toBeNull();
    expect(screen.queryByTestId("run-complete")).toBeNull();

    expect(screen.queryByTestId("open-report")).toBeNull();
    expect(screen.queryByTestId("new-run")).toBeNull();
  };

  test("renders as expected when running for BAM sample type", async () => {
    runParameters.sampleFileType = SampleFileType.BAM;
    runParameters.bamLoc = "/test/bams";
    mockAmpliconTyperAPI({
      log,
      running: true
    });
    render(RunProgress);

    const bamDirDiv = screen.getByText(/BAM location:/);
    expect(within(bamDirDiv).getByText(/\/test\/bams/)).toBeVisible();

    expectCommonRunningElements();
  });

  test("renders as expected when running for FASTQ sample type", async () => {
    runParameters.sampleFileType = SampleFileType.FASTQ;
    runParameters.fastqDir = "/test/fastq";
    mockAmpliconTyperAPI({
      log,
      running: true
    });
    render(RunProgress);

    const bamDirDiv = screen.getByText(/FASTQ folder:/);
    expect(within(bamDirDiv).getByText(/\/test\/fastq/)).toBeVisible();

    expectCommonRunningElements();
  });

  test("overridden log message is hidden", async () => {
    mockAmpliconTyperAPI({
      log: ["log entry 1 ", "log entry 2 v1 ", "\rlog entry 2 v2 ", "log entry 3"],
      running: true
    });
    render(RunProgress);
    expect(screen.getByTestId("logs")).toHaveTextContent(/log entry 1 log entry 2 v2 log entry 3/);
  });

  test("see Check and Open Report and New Run buttons when running is complete with no error", async () => {
    mockAmpliconTyperAPI({
      log,
      running: false,
      success: true
    });
    render(RunProgress);
    expect(screen.getByTestId("run-progress-check")).toBeVisible();
    expect(screen.queryByTestId("run-progress-x")).toBeNull();
    expect(screen.queryByTestId("run-progress-spinner")).toBeNull();
    expect(screen.getByTestId("run-complete")).toHaveTextContent("Run complete");
    expect(screen.queryByTestId("run-error")).toBeNull();
    expect(screen.queryByTestId("running-for")).toBeNull();
    expect(screen.getByTestId("open-report")).toHaveTextContent("Open report");
    expect(screen.getByTestId("new-run")).toHaveTextContent("New Run");
  });

  test("Open report button calls expected method on piranha API", async () => {
    const mockAPI = mockAmpliconTyperAPI({
      running: false,
      success: true
    });
    render(RunProgress);

    const button = screen.getByTestId("open-report");
    await user.click(button);
    expect(mockAPI.openRunReport).toHaveBeenCalledWith("/test/output.html");
  });

  test("see x and error message when running is complete with error", async () => {
    mockAmpliconTyperAPI({
      log,
      running: false,
      success: false,
      error: { message: "AmpliconTyper failed", detail: "oh no" }
    });
    render(RunProgress);
    expect(screen.getByTestId("run-progress-x")).toBeVisible();
    expect(screen.getByTestId("run-error")).toHaveTextContent(
      "Run error. AmpliconTyper failed: oh no"
    );
    expect(screen.queryByTestId("run-progress-check")).toBeNull();
    expect(screen.queryByTestId("run-progress-spinner")).toBeNull();
    expect(screen.queryByTestId("running-for")).toBeNull();
    expect(screen.queryByTestId("run-complete")).toBeNull();
    expect(screen.queryByTestId("open-report")).toBeNull();
    expect(screen.getByTestId("new-run")).toHaveTextContent("New Run");
  });

  test("new run clears log", async () => {
    const api = mockAmpliconTyperAPI({
      success: true,
      log,
      running: false
    });

    render(RunProgress);
    const button = screen.getByTestId("new-run");
    await user.click(button);
    expect(api.clearRun).toHaveBeenCalled();
  });

  test("updating log triggers scroll to end", async () => {
    // Use fake timers only in this test where we need them, as otherwise they cause userEvent to hang
    vi.useFakeTimers();

    const api = mockAmpliconTyperAPI({
      success: true,
      log,
      running: false
    });

    const { container } = render(RunProgress);
    const logEl = container.querySelector("code[data-testid='logs']");
    const mockGetter = (): number => 500;
    const scrollHeightSpy = vi
      .spyOn(logEl!, "scrollHeight", "get")
      .mockImplementation(mockGetter as any);
    let scrollTopToUpdate = 0;
    const mockSetter = (value: number): void => {
      scrollTopToUpdate = value;
    };
    vi.spyOn(logEl!, "scrollTop", "set").mockImplementation(mockSetter as any);

    api.log.push("more", "log", "content");

    // Wait for debounce to trigger update
    await vi.advanceTimersByTimeAsync(300);
    expect(scrollHeightSpy).toHaveBeenCalled();
    expect(scrollTopToUpdate).toBe(500);
  });
});
