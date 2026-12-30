import { describe, expect, test } from "vitest";
import { screen, render, waitFor } from "@testing-library/svelte";
import About from "../../../../src/renderer/src/components/About.svelte";

describe("About", () => {
  test("renders as expected", async () => {
    window.api = {
      ampliconTyperVersions: async () => ({ ampliconTyperGUI: "0.1.0-test" })
    } as any;
    render(About);
    expect(screen.getByText("About AmpliconTyper")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "GitHub repository for AmpliconTyper" })
    ).toHaveAttribute("href", "https://github.com/AntonS-bio/AmpliconTyper");
    expect(
      screen.getByRole("link", { name: "GitHub repository for AmpliconTyperGUI" })
    ).toHaveAttribute("href", "https://github.com/epic-ic/AmpliconTyperGUI");
    await waitFor(() => {
      expect(screen.getByText("AmpliconTyperGUI v0.1.0-test")).toBeVisible();
    });
  });
});
