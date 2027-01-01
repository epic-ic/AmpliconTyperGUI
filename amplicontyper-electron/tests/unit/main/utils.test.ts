import { describe, test, expect, vi, afterEach } from "vitest";
import { convertPath, windowsPathToWsl } from "../../../src/main/utils";
import os from "node:os";

describe("windowsPathToWsl", () => {
  test("returns expected WSL path", () => {
    expect(windowsPathToWsl("C:\\AmpliconTyper\\files\\test.txt")).toBe(
      "/mnt/c/AmpliconTyper/files/test.txt"
    );
  });

  test("throws error if not valid windows path", () => {
    const badPath = "C:/bad/path.txt";
    expect(() => windowsPathToWsl(badPath)).toThrow(`Invalid Windows path: ${badPath}`);
  });
});

const mockPlatform = vi.spyOn(os, "platform");
describe("convertPath", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("converts path to wsl on Windows", () => {
    mockPlatform.mockImplementation(() => "win32");
    expect(convertPath("c:\\home\\dir\\file.txt")).toBe("/mnt/c/home/dir/file.txt");
  });

  test("returns path unchanged on Linux", () => {
    mockPlatform.mockImplementation(() => "linux");
    expect(convertPath("/home/dir/file.txt")).toBe("/home/dir/file.txt");
  });
});
