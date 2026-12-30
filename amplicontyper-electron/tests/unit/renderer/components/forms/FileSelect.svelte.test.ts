import { describe, expect, test, beforeEach, vi } from "vitest";
import { screen, render } from "@testing-library/svelte";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import FileSelect from "../../../../../src/renderer/src/components/forms/FileSelect.svelte";
import TestFileSelect from "./TestFileSelect.svelte";

const expectChooseFolder = async (): Promise<void> => {
  expect(screen.getByText("Choose folder")).toBeVisible();
};

const expectChooseFile = async (): Promise<void> => {
  expect(screen.getByText("Choose file")).toBeVisible();
};

const mockOnChange = vi.fn();

describe("FileSelect", () => {
  let user: UserEvent;
  beforeEach(() => {
    user = userEvent.setup();
  });

  test("renders as expected for folder select", async () => {
    render(FileSelect, {
      props: {
        selectFolder: true,
        save: false,
        filters: [],
        value: "/default"
      }
    } as any);
    await expectChooseFolder();
    expect(screen.getByText("/default")).toBeVisible();
    // No clear button if allowClear not set
    expect(screen.queryByLabelText("Clear value")).toBeNull();
  });

  test("renders as expected for file select", async () => {
    render(FileSelect, {
      props: {
        selectFolder: false,
        save: false,
        filters: [],
        value: "/default/report.html"
      }
    } as any);
    await expectChooseFile();
    expect(screen.getByText("/default/report.html")).toBeVisible();
  });

  test("shows open file dialog, updates values and calls onchange", async () => {
    const mockShowOpenFileDialog = vi.fn().mockImplementation(() => "/selected/report.html");
    window.api = {
      showOpenFileDialog: mockShowOpenFileDialog
    } as any;
    render(FileSelect, {
      props: {
        id: "test",
        title: "Test Title",
        selectFolder: false,
        save: false,
        filters: [{ name: "html", extensions: ["html"] }],
        onchange: mockOnChange,
        value: "/default/report.html"
      }
    });

    const button = screen.getByRole("button");
    await user.click(button);
    expect(mockShowOpenFileDialog).toHaveBeenCalledWith({
      title: "Test Title",
      selectFolder: false,
      filters: [{ name: "html", extensions: ["html"] }],
      defaultPath: "/default/report.html"
    });

    expect(mockOnChange).toHaveBeenCalledOnce();
    expect(screen.getByText("/selected/report.html")).toBeVisible();
  });

  test("shows save file dialog, updates values and calls onchange", async () => {
    const mockShowSaveFileDialog = vi.fn().mockImplementation(() => "/selected/newReport.html");
    window.api = {
      showSaveFileDialog: mockShowSaveFileDialog
    } as any;
    render(FileSelect, {
      props: {
        id: "test",
        title: "Test Title",
        selectFolder: false,
        save: true,
        filters: [{ name: "html", extensions: ["html"] }],
        onchange: mockOnChange,
        value: "/default/report.html"
      }
    });

    const button = screen.getByRole("button");
    await user.click(button);
    expect(mockShowSaveFileDialog).toHaveBeenCalledWith({
      title: "Test Title",
      filters: [{ name: "html", extensions: ["html"] }],
      defaultPath: "/default/report.html"
    });

    expect(mockOnChange).toHaveBeenCalledOnce();
    expect(screen.getByText("/selected/newReport.html")).toBeVisible();
  });

  test("does no update if dialog is cancelled", async () => {
    const mockShowOpenFileDialog = vi.fn().mockImplementation(() => null);
    window.api = {
      showOpenFileDialog: mockShowOpenFileDialog
    } as any;
    render(FileSelect, {
      props: {
        id: "test",
        title: "Test Title",
        selectFolder: false,
        save: false,
        filters: [{ name: "html", extensions: ["html"] }],
        onchange: mockOnChange,
        value: "/default/report.html"
      }
    });

    const button = screen.getByRole("button");
    await user.click(button);

    expect(mockOnChange).not.toHaveBeenCalled();
    expect(screen.getByText("/default/report.html")).toBeVisible();
  });

  test("clear button clears value", async () => {
    render(TestFileSelect, {
      props: {
        selectFolder: true,
        save: false,
        filters: [],
        value: "/default",
        allowClear: true,
        onchange: mockOnChange
      }
    } as any);
    await expectChooseFolder();
    expect(screen.getByText("/default")).toBeVisible();
    const clearBtn = screen.getByLabelText("Clear value");
    await user.click(clearBtn);
    expect(mockOnChange).toHaveBeenCalled();
    expect(screen.queryByText("/default")).toBeNull();
    // Clear button is hidden when value is empty
    expect(screen.queryByLabelText("Clear value")).toBeNull();
  });
});
