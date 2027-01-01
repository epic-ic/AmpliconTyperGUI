import {describe, test, expect} from "vitest";
import {windowsPathToWsl} from "../../../src/main/utils";

describe("windowsPathToWsl", () => {
    test("returns expected WSL path", () => {
        expect(windowsPathToWsl("C:\\AmpliconTyper\\files\\test.txt")).toBe(
            "/mnt/c/AmpliconTyper/files/test.txt"
        );
    });

    test("throws error if not valid windows path", () => {
        const badPath = "C:/bad/path.txt"
        expect(() => windowsPathToWsl(badPath)).toThrow(`Invalid Windows path: ${badPath}`);
    });
});