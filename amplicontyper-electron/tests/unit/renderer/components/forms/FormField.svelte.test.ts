import { describe, expect, test } from "vitest";
import { screen, render } from "@testing-library/svelte";
import TestFormField from "./TestFormField.svelte";

describe("FormField", () => {
  test("renders as expected without error", () => {
    render(TestFormField, {
      props: {
        labelFor: "test-input"
      } as any
    });
    const input = screen.getByLabelText("Test Label");
    expect(input).toHaveAttribute("id", "test-input");
    expect(screen.queryByTestId("field-error")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull(); // no tooltip trigger if don't specify help
  });

  test("renders as expected with error", () => {
    render(TestFormField, {
      props: {
        labelFor: "test-input",
        error: ["a test error"]
      } as any
    });
    const input = screen.getByLabelText("Test Label");
    expect(input).toHaveAttribute("id", "test-input");
    expect(screen.queryByTestId("test-input-error")).toHaveTextContent("a test error");
  });

  test("renders with class", () => {
    const { container } = render(TestFormField, {
      props: { labelFor: "test-input", class: "test-class" } as any
    });
    const divElement = container.querySelector("div");
    expect(divElement).toHaveClass("test-class");
  });

  test("renders help", () => {
    const { container } = render(TestFormField, {
      props: { labelFor: "test-input", help: "test help" } as any
    });
    expect(screen.queryByRole("button")).not.toBeNull();
    expect(container.querySelector("svg")).toBeVisible();
  });

  test("renders label text, but not as label, if labelFor is falsy", () => {
    render(TestFormField, {
      props: {
        labelFor: ""
      } as any
    });
    // Label text and input are still rendered but not linked as label
    expect(screen.queryByLabelText("Test Label")).toBeNull();
    expect(screen.getByText("Test Label")).toBeVisible();
    expect(screen.getByRole("textbox")).toBeVisible();
  });
});
