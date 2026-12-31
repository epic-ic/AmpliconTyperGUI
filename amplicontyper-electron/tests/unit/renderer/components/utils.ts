import {expect} from "vitest";
import { screen, within } from "@testing-library/svelte";

export const expectNoErrors = (container: HTMLElement): void =>
    expect(container.querySelectorAll(".field-error")).toHaveLength(0);

export const expectErrors = (
    container: HTMLElement,
    errorFields: { field: string; error?: string }[]
): void => {
    errorFields.forEach(({ field, error }) => {
        const fieldContainer = screen.getByTestId(`${field}-container`);
        const errorEl = within(fieldContainer).getByTestId(`${field}-error`);
        const expectedError = error || /Required value/;
        expect(errorEl).toHaveTextContent(expectedError);
        expect(errorEl).toHaveClass("field-error");
    });
    expect(container.querySelectorAll(".field-error")).toHaveLength(errorFields.length);
};