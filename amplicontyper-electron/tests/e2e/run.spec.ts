import { test, expect, Locator, Page, type ElectronApplication } from "@playwright/test";
import { initialiseTest, getWindow } from "./utils";
let electronApp: ElectronApplication;

const initialiseFileDialogHandlers = async (): Promise<void> => {
  await electronApp.evaluate(({ app, ipcMain }) => {
    const join = (...args: any[]): string => {
      return args.join("/");
    };
    const currentDir = app.getAppPath();
    const repoRoot = join(...currentDir.split("/").slice(0, -3));
    ipcMain.removeHandler("show-open-file-dialog");
    ipcMain.handle("show-open-file-dialog", async (_event, options) => {
      const testDataDir = join(repoRoot, "test_data");
      if (options.title === "BAM location") {
        return join(testDataDir, "bams");
      }
      if (options.title === "FASTQ folder") {
        return join(testDataDir, "fastqs");
      }
      if (options.title === "Model file") {
        return join(testDataDir, "models", "typhi_v8.pkl");
      }
      if (options.title === "Metadata file") {
        return join(testDataDir, "metadata.tsv");
      }
      if (options.title === "Output BAM folder") {
        return join(testDataDir, "target_bams");
      }
      throw new Error("unknown title");
    });
    ipcMain.removeHandler("show-save-file-dialog");
    ipcMain.handle("show-save-file-dialog", async (_event, options) => {
      if (options.title === "Output report file name") {
        return join(repoRoot, "test_output", "test.html");
      }
      throw new Error("unknown title");
    });
  });
};

test.beforeEach(async () => {
  electronApp = await initialiseTest();
  await initialiseFileDialogHandlers();
});

test.afterEach(async () => {
  if (electronApp) {
    await electronApp.close();
  }
});

const getFieldFromDialogButton = (buttonElement: Locator): Locator => buttonElement.locator("..");

const getBAMRadio = async (win: Page): Promise<Locator> =>
  await win.getByRole("radio", { name: "BAM" });
const getBAMFolderButton = async (win: Page): Promise<Locator> =>
  await win.getByLabel(/BAM location/);
const getFASTQFolderButton = async (win: Page): Promise<Locator> =>
  await win.getByLabel(/FASTQ folder/);
const getModelFileButton = async (win: Page): Promise<Locator> =>
  await win.getByLabel(/Model file/);
const getMetadataFileButton = async (win: Page): Promise<Locator> =>
  await win.getByRole("button", { name: "Metadata file" });
const getMetadataFileDelimiterButton = async (win: Page): Promise<Locator> =>
  await win.locator(
    "div[data-testid='metadata-file-delimiter-field-container'] button[data-slot='select-trigger']"
  );
const getDescriptionColumnButton = async (win: Page): Promise<Locator> =>
  await win.locator(
    "div[data-testid='metadata-file-description-column-field-container'] button[data-slot='select-trigger']"
  );
const getOutputReportFileButton = async (win: Page): Promise<Locator> =>
  await win.getByLabel(/Output report file/);
const getOutputBAMFolderButton = async (win: Page): Promise<Locator> =>
  await win.getByLabel(/Output BAM folder/);
const getRunButton = async (win: Page): Promise<Locator> =>
  await win.getByRole("button", { name: /Start run/ });
const getOpenReportButton = async (win: Page): Promise<Locator> =>
  await win.getByRole("button", { name: /Open report/ });
const getNewRunButton = async (win: Page): Promise<Locator> =>
  await win.getByRole("button", { name: "New Run" });
const getRunProgressSpinner = async (win: Page): Promise<Locator> =>
  await win.getByTestId("run-progress-spinner");

const fillCommonRunParameters = async (win: Page): Promise<void> => {
  const modelFileButton = await getModelFileButton(win);
  await modelFileButton.click();

  const outputReportFileButton = await getOutputReportFileButton(win);
  await outputReportFileButton.click();
};

const expectErrorMessage = async (
  fieldElement: Locator,
  expectError = true,
  expectedErrorMsg = "Required value"
): Promise<void> => {
  // error is in <p> following field
  const errorEl = fieldElement.locator("//following-sibling::p");
  if (expectError) {
    await expect(errorEl).toHaveText(expectedErrorMsg);
  } else {
    await expect(errorEl).not.toBeVisible();
  }
};

const waitForRunToBeComplete = async (win: Page): Promise<void> => {
  // See expected start run text in log
  const log = await win.getByTestId("logs");
  await expect(log).toHaveText(/Processing data/, { timeout: 15_000 });
  await expect(log).toHaveText(/Done/, { timeout: 30_000 });
  await expect(log).toHaveText(/AmpliconTyper Run Finished/, { timeout: 30_000 });

  // Check that AmpliconTyper is no longer trying to do anything with conda!
  await expect(log).not.toHaveText(/conda/);

  await expect(await getOpenReportButton(win)).toBeEnabled();
  await expect(await getNewRunButton(win)).toBeEnabled();
  await expect(await win.getByTestId("run-progress-check")).toBeVisible();

  const newRunButton = await getNewRunButton(win);
  await newRunButton.click();
  await expect(await getBAMRadio(win)).toBeVisible();
};

test("can fill in run parameters form and run AmpliconTyper for BAM sample type", async () => {
  const win = await getWindow(electronApp);

  const bamRadio = await getBAMRadio(win);
  await bamRadio.click();

  const bamFolderButton = await getBAMFolderButton(win);
  await bamFolderButton.click();

  await fillCommonRunParameters(win);

  // Check can see tooltip text
  const tooltipTrigger = await win.locator("button[data-slot='tooltip-trigger']").nth(0);
  await tooltipTrigger.hover();
  await expect(await win.locator("div[data-bits-floating-content-wrapper]")).toHaveText(
    /Select whether your input files are in FASTQ or BAM format/
  );

  // A wait seems to necessary here to allow updates before submitting run
  await win.waitForTimeout(2000);
  const runButton = await getRunButton(win);
  await runButton.click();

  // See progress spinner
  await expect(await getRunProgressSpinner(win)).toBeVisible();

  // Open output buttons are not visible yet
  await expect(await getOpenReportButton(win)).toHaveCount(0);
  const newRunButton = await getNewRunButton(win);
  await expect(newRunButton).toHaveCount(0);

  // Can no longer see parameters form control
  await expect(await getBAMRadio(win)).toHaveCount(0);

  await waitForRunToBeComplete(win);
});

test("can fill in run parameters form and run AmpliconTyper for FASTQ sample type", async () => {
  const win = await getWindow(electronApp);

  const fastqFolderButton = await getFASTQFolderButton(win);
  await fastqFolderButton.click();

  const outputBAMFolderButton = await getOutputBAMFolderButton(win);
  await outputBAMFolderButton.click();

  await fillCommonRunParameters(win);

  // A wait seems to necessary here to allow updates before submitting run
  await win.waitForTimeout(2000);
  const runButton = await getRunButton(win);
  await runButton.click();

  // See progress spinner
  await expect(await getRunProgressSpinner(win)).toBeVisible();

  await waitForRunToBeComplete(win);
});

test("can see validation errors when submit run with missing values for BAM sample type", async () => {
  const win = await getWindow(electronApp);

  const bamRadio = await getBAMRadio(win);
  await bamRadio.click();

  const bamBtn = await getBAMFolderButton(win);
  const bamField = await getFieldFromDialogButton(bamBtn);
  const modelFileBtn = await getModelFileButton(win);
  const modelFileField = await getFieldFromDialogButton(modelFileBtn);
  const outputFileBtn = await getOutputReportFileButton(win);
  const outputFileField = await getFieldFromDialogButton(outputFileBtn);

  const runBtn = await getRunButton(win);

  // Initially no errors on any field, until click Run
  await expectErrorMessage(bamField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, false);

  // Errors appear when first submit run, and are removed when fields are filled
  await runBtn.click();
  await expectErrorMessage(bamField, true);
  await expectErrorMessage(modelFileField, true);
  await expectErrorMessage(outputFileField, true);

  // fill in bam
  await bamBtn.click();
  await expectErrorMessage(bamField, false);
  await expectErrorMessage(modelFileField, true);
  await expectErrorMessage(outputFileField, true);

  // fill in model
  await modelFileBtn.click();
  await expectErrorMessage(bamField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, true);

  // fill in output
  await outputFileBtn.click();
  await expectErrorMessage(bamField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, false);

  // errors all cleared, can run and see progress
  await runBtn.click();
  await expect(await getRunProgressSpinner(win)).toBeVisible();
});

test("can see validation errors when submit run with missing values for FASTQ sample type", async () => {
  const win = await getWindow(electronApp);

  const fastqBtn = await getFASTQFolderButton(win);
  const fastqField = await getFieldFromDialogButton(fastqBtn);
  const modelFileBtn = await getModelFileButton(win);
  const modelFileField = await getFieldFromDialogButton(modelFileBtn);
  const outputFileBtn = await getOutputReportFileButton(win);
  const outputFileField = await getFieldFromDialogButton(outputFileBtn);
  const outputBAMFolderBtn = await getOutputBAMFolderButton(win);
  const outputBAMFolderField = await getFieldFromDialogButton(outputBAMFolderBtn);

  const runBtn = await getRunButton(win);

  // Initially no errors on any field, until click Run
  await expectErrorMessage(fastqField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, false);
  await expectErrorMessage(outputBAMFolderField, false);

  // Errors appear when first submit run, and are removed when fields are filled
  await runBtn.click();
  await expectErrorMessage(fastqField, true);
  await expectErrorMessage(modelFileField, true);
  await expectErrorMessage(outputFileField, true);
  await expectErrorMessage(outputBAMFolderField, true);

  // fill in fastq
  await fastqBtn.click();
  await expectErrorMessage(fastqField, false);
  await expectErrorMessage(modelFileField, true);
  await expectErrorMessage(outputFileField, true);
  await expectErrorMessage(outputBAMFolderField, true);

  // fill in model
  await modelFileBtn.click();
  await expectErrorMessage(fastqField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, true);
  await expectErrorMessage(outputBAMFolderField, true);

  // fill in output report
  await outputFileBtn.click();
  await expectErrorMessage(fastqField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, false);
  await expectErrorMessage(outputBAMFolderField, true);

  // fill in output BAM
  await outputBAMFolderBtn.click();
  await expectErrorMessage(fastqField, false);
  await expectErrorMessage(modelFileField, false);
  await expectErrorMessage(outputFileField, false);
  await expectErrorMessage(outputBAMFolderField, false);

  // errors all cleared, can run and see progress
  await runBtn.click();
  await expect(await getRunProgressSpinner(win)).toBeVisible();
});

const selectDescriptionColumn = async (win: Page): Promise<void> => {
  const descriptionColumnButton = await getDescriptionColumnButton(win);
  await expect(descriptionColumnButton).toBeEnabled();
  await descriptionColumnButton.click();
  const descriptionItem = await win.locator(
    "div[data-slot='select-content'] div[data-value='Description']"
  );
  await expect(descriptionItem).toBeVisible();
  await descriptionItem.click();
};

test("can set metadata file values for BAM sample type, and run successfully", async () => {
  // fill in BAM required values
  const win = await getWindow(electronApp);

  const bamRadio = await getBAMRadio(win);
  await bamRadio.click();

  const bamFolderButton = await getBAMFolderButton(win);
  await bamFolderButton.click();

  await fillCommonRunParameters(win);

  // select metadata file
  const metadataFileButton = await getMetadataFileButton(win);
  await metadataFileButton.click();

  const descriptionColumnButton = await getDescriptionColumnButton(win);

  // cannot run before selecting description column
  const runButton = await getRunButton(win);
  await runButton.click();
  await expectErrorMessage(descriptionColumnButton, true);

  // select description column from drop down
  await selectDescriptionColumn(win);

  // run to completion
  await win.waitForTimeout(2000);
  await runButton.click();
  await expect(await getRunProgressSpinner(win)).toBeVisible();
  await waitForRunToBeComplete(win);
});

test("can set metadtata file values with non-default delimiter for FASTQ sample type, and run successfully", async () => {
  // fill in fastq values
  const win = await getWindow(electronApp);
  const fastqFolderButton = await getFASTQFolderButton(win);
  await fastqFolderButton.click();

  const outputBAMFolderButton = await getOutputBAMFolderButton(win);
  await outputBAMFolderButton.click();

  await fillCommonRunParameters(win);

  // override our standard metadata file
  await electronApp.evaluate(({ app, ipcMain }) => {
    const join = (...args: any[]): string => {
      return args.join("/");
    };
    const currentDir = app.getAppPath();
    const repoRoot = join(...currentDir.split("/").slice(0, -3));
    ipcMain.removeHandler("show-open-file-dialog");
    ipcMain.handle("show-open-file-dialog", async (_event, options) => {
      const testDataDir = join(repoRoot, "test_data");
      if (options.title === "Metadata file") {
        return join(testDataDir, "metadata.csv");
      }
      throw new Error("unknown title");
    });
  });

  // select metadata file
  const metadataFileButton = await getMetadataFileButton(win);
  await metadataFileButton.click();

  // should see error on metadata file field
  const metadataFileField = await getFieldFromDialogButton(metadataFileButton);
  await expectErrorMessage(metadataFileField, true, "Expected at least two columns");

  // select comma delimiter
  const delimiterButton = await getMetadataFileDelimiterButton(win);
  await delimiterButton.click();
  const commaItem = await win.locator("div[data-slot='select-content'] div[data-value=',']");
  await expect(commaItem).toBeVisible();
  await commaItem.click();

  // metadata file field error should be removed
  await expectErrorMessage(metadataFileField, false);

  // select description column from drop down
  await selectDescriptionColumn(win);

  // run to completion
  await win.waitForTimeout(2000);
  const runButton = await getRunButton(win);
  await runButton.click();
  await expect(await getRunProgressSpinner(win)).toBeVisible();
  await waitForRunToBeComplete(win);
});

test("can open settings dialog, edit values, see validation error and update settings", async () => {
  const win = await getWindow(electronApp);

  // Open dialog
  const settingsButton = await win.getByRole("button", { name: /More settings/ });
  await settingsButton.click();

  // See expected values
  const cpusInput = await win.getByLabel(/CPUs/);
  await expect(cpusInput).toHaveValue("1");
  const maxSoftClipInput = await win.getByLabel(/Max soft clip/);
  await expect(maxSoftClipInput).toHaveValue("10000");
  const maxReadLengthDiffInput = await win.getByLabel(/Max read length difference/);
  await expect(maxReadLengthDiffInput).toHaveValue("20");

  // Set to invalid values and see errors
  await cpusInput.fill("5");
  await cpusInput.blur();
  await expectErrorMessage(cpusInput, true, "Value must be between 1 and 4");
  await maxSoftClipInput.fill("10000.9");
  await maxSoftClipInput.blur();
  await expectErrorMessage(maxSoftClipInput, true, "Value must be an integer");
  await maxReadLengthDiffInput.fill("0");
  await maxReadLengthDiffInput.blur();
  await expectErrorMessage(maxReadLengthDiffInput, true, "Value must be at least 1");

  // Attempt OK - dialog should remain open
  const okButton = await win.getByRole("button", { name: /OK/ });
  await okButton.click();
  await win.waitForTimeout(500);
  await expect(okButton).toBeVisible();

  // Correct values and click OK to close
  await cpusInput.fill("2");
  await cpusInput.blur();
  await expectErrorMessage(cpusInput, false);
  await maxSoftClipInput.fill("12000");
  await maxSoftClipInput.blur();
  await expectErrorMessage(maxSoftClipInput, false);
  await maxReadLengthDiffInput.fill("22");
  await maxReadLengthDiffInput.blur();
  await expectErrorMessage(maxReadLengthDiffInput, false);
  await okButton.click();
  await expect(okButton).not.toBeVisible();

  // Reopen dialog - values should have been updated
  await settingsButton.click();
  await expect(cpusInput).toHaveValue("2");
  await expect(maxSoftClipInput).toHaveValue("12000");
  await expect(maxReadLengthDiffInput).toHaveValue("22");

  // Cancel button should close dialog
  const cancelButton = await win.getByRole("button", { name: /Cancel/ });
  await cancelButton.click();
  await win.waitForTimeout(500);
  await expect(okButton).not.toBeVisible();
});
