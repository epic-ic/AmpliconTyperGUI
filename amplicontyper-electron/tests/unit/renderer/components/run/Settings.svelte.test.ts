import { beforeEach, describe, expect, test } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/svelte";
import RunRelatedComponentInTestContext from "./RunRelatedComponentInTestContext.svelte";
import {
    defaultSettings,
    settings
} from "../../../../../src/renderer/src/lib/store.svelte";
import {expectErrors, expectNoErrors} from "../utils";

describe("Settings", () => {
    const user = userEvent.setup();

    beforeEach(() => {
        // reset settings in store
        const defaultValues = defaultSettings();
        Object.entries(defaultValues).forEach(([key, value]) => {
            (settings as any)[key] = value;
        });
    });

    const renderSut = (): HTMLElement => {
        render(RunRelatedComponentInTestContext, {
            props: { componentName: "Settings" }
        });
    };

    const openDialog = async (): Promise<void> => {
        const trigger = screen.getByRole("button", {name: "More settings..."});
        await user.click(trigger);
    };

    const getCPUsInput = (): HTMLElement => screen.getByLabelText("CPUs");
    const getMaxSoftClipInput = (): HTMLElement => screen.getByLabelText("Max soft clip");
    const getMaxReadLengthDifferenceInput = (): HTMLElement => screen.getByLabelText("Max read length difference");
    const getOKButton = (): HTMLElement => screen.getByRole("button", {name: "OK"});
    const getCancelButton = (): HTMLElement => screen.getByRole("button", {name: "Cancel"});

    const expectDefaultSettings = (): void => {
        expect(settings.cpus).toBe(1);
        expect(settings.maxSoftClip).toBe(10000);
        expect(settings.maxReadLengthDifference).toBe(20);
    };

    const setInputValue = async (input: HTMLElement, value: number): Promise<void> => {
        await user.clear(input)
        // Add tab to blur the input
        await user.type(input, `${value}[Tab]`);
    };

    const expectDialogIsClosed = (): void => {
        expect(screen.queryByLabelText("CPUs")).toBeNull();
        expect(screen.queryByRole("button", {name: "OK"})).toBeNull();
    };

    test("Can click trigger button to open dialog", async () => {
        renderSut();
        expectDialogIsClosed();
        await openDialog();
        expect(getCPUsInput()).toBeEnabled();
        expect(getMaxSoftClipInput()).toBeEnabled();
        expect(getMaxReadLengthDifferenceInput()).toBeEnabled();
        expect(getOKButton()).toBeEnabled();
        expect(getCancelButton()).toBeEnabled();
    });

    test("Can update to valid values, and click OK to update settings", async () => {
        renderSut();
        await openDialog();
        // Check expected default values before update
        expectDefaultSettings();
        await setInputValue(getCPUsInput(), 2);
        await setInputValue(getMaxSoftClipInput(), 20000);
        await setInputValue(getMaxReadLengthDifferenceInput(), 22);

        // Check that settings values are not updated immediately...
        expectDefaultSettings();

        //...but are updated after OK clicked
        await user.click(getOKButton());
        expect(settings.cpus).toBe(2);
        expect(settings.maxSoftClip).toBe(20000);
        expect(settings.maxReadLengthDifference).toBe(22);

        await waitFor(() => {
            expectDialogIsClosed();
        });
    });

    test("Can cancel to close dialog with Cancel button", async () => {
        renderSut();
        await openDialog();
        await setInputValue(getCPUsInput(), 2);
        await setInputValue(getMaxSoftClipInput(), 20000);
        await setInputValue(getMaxReadLengthDifferenceInput(), 22);
        await user.click(getCancelButton());
        await waitFor(() => {
            expectDialogIsClosed();
        });
        expectDefaultSettings();
    });

    test("Can cancel to close dialog with X button", async () => {
        renderSut();
        await openDialog();
        await setInputValue(getCPUsInput(), 2);
        const xButton = screen.getByRole("button", {name: "Close"})
        expect(xButton).toBeEnabled();
        await user.click(xButton);
        await waitFor(() => {
            expectDialogIsClosed();
        });
        expectDefaultSettings();
    });

    test("Errors are displayed when invalid values are entered", async () => {
        renderSut();
        await openDialog();
        const container = screen.getByRole("dialog");
        expectNoErrors(container);

        await setInputValue(getCPUsInput(), -1);
        await setInputValue(getMaxSoftClipInput(), 0);
        await setInputValue(getMaxReadLengthDifferenceInput(), -2);

        expectErrors(container, [
            {field: "cpus-field", error: "Value must be between 1 and 4"},
            {field: "max-soft-clip-field", error: "Value must be at least 1"},
            {field: "max-read-length-diff-field", error: "Value must be at least 1"}
        ]);

        await user.clear(getCPUsInput());
        await user.clear(getMaxSoftClipInput());
        await user.clear(getMaxReadLengthDifferenceInput());
        await user.type(getMaxReadLengthDifferenceInput(), "[Tab]");

        expectErrors(container, [
            {field: "cpus-field", error: "Value must be an integer"},
            {field: "max-soft-clip-field", error: "Value must be an integer"},
            {field: "max-read-length-diff-field", error: "Value must be an integer"}
        ]);

        await setInputValue(getCPUsInput(), 5);
        await setInputValue(getMaxSoftClipInput(), 10000.1);
        await setInputValue(getMaxReadLengthDifferenceInput(), 20.2);

        expectErrors(container, [
            {field: "cpus-field", error: "Value must be between 1 and 4"},
            {field: "max-soft-clip-field", error: "Value must be an integer"},
            {field: "max-read-length-diff-field", error: "Value must be an integer"}
        ]);

        // Errors should be removed when errors are corrected
        await setInputValue(getCPUsInput(), 4);
        await setInputValue(getMaxSoftClipInput(), 9999);
        await setInputValue(getMaxReadLengthDifferenceInput(), 1);

        expectNoErrors(container);
    });

    test("Clicking OK when there are errors does not close form or update settings", async () => {
        renderSut();
        await openDialog();
        const container = screen.getByRole("dialog");

        await setInputValue(getCPUsInput(), 0);

        expectErrors(container, [
            {field: "cpus-field", error: "Value must be between 1 and 4"},
        ]);

        await user.click(getOKButton());
        expect(getCPUsInput()).toBeEnabled();
        expectDefaultSettings()

        // Can subsequently correct error and click OK to update settings
        await setInputValue(getCPUsInput(), 3);
        expectNoErrors(container);
        await user.click(getOKButton());
        await waitFor(() => {
            expectDialogIsClosed();
        });
        expect(settings.cpus).toBe(3);
        expect(settings.maxSoftClip).toBe(10000);
        expect(settings.maxReadLengthDifference).toBe(20);
    });
});