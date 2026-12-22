import { describe, expect, test, beforeEach, type Mock } from "vitest";
import type {AmpliconTyperAPI} from "$lib/ampliconTyperAPI.svelte";
import {mockAmpliconTyperAPI} from "../MockAmpliconTyperAPI.svelte";
import {validateMetadataFile, validateMetadataDescriptionColumn} from "$lib/validation";
import {appState} from "$lib/store.svelte";

describe("validateMetadataFile", () => {
    let mockAPI: AmpliconTyperAPI;
    const filePath = "/test/path.tsv";

    beforeEach(() => {
        mockAPI = mockAmpliconTyperAPI({});
        appState.availableMetadataColumns = [];
    });

    const mockReadFileText = (fileText: string): void => {
        (mockAPI.readTextFile as Mock).mockImplementation(async () => fileText);
    };

    const expectEmptyAppStateCols = (): void => {
        expect(appState.availableMetadataColumns).toStrictEqual([]);
    };

    test("validates valid metadata file, and sets available columns in state", async () => {
        mockReadFileText("Sample\tDescription\nsample1\tdescription1");
        const result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({success: true});
        expect(mockAPI.readTextFile).toHaveBeenCalledWith(filePath);
        expect(appState.availableMetadataColumns).toStrictEqual(["Sample", "Description"]);
    });

    test("validates empty path and sets empty available columns", async () => {
        appState.availableMetadataColumns = ["Previous", "Columns"];
        const result = await validateMetadataFile("", ",");
        expect(result).toStrictEqual({success: true});
        expectEmptyAppStateCols();
    });

    test("returns expected error when cannot read file text", async () => {
        (mockAPI.readTextFile as Mock).mockImplementation(async () => {
            throw Error("oh no")
        });
        let result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({success: false, message: "Cannot read file: oh no"});
        expectEmptyAppStateCols();

        // check handler non-Error errors too
        (mockAPI.readTextFile as Mock).mockImplementation(async () => {
            throw "also oh no"
        });
        result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({success: false, message: "Cannot read file: also oh no"});
        expectEmptyAppStateCols();
    });

    test("returns expected error when file text cannot be parsed", async () => {
        mockReadFileText("Sample\tDescription\ntoo\tmany\tvalues");
        const result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({
            success: false,
            message: "Row 1 is invalid. Too many fields: expected 2 fields but parsed 3"
        });
        expectEmptyAppStateCols();
    });

    test("returns expected error when file text  has 0 data rows", async () => {
        mockReadFileText("Sample\tDescription");
        const result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({
            success: false,
            message: "File contains 0 rows"
        });
        expectEmptyAppStateCols();
    });

    test("returns expected error when file text has less than 2 columns", async () => {
        mockReadFileText("Description\ndescription1");
        const result = await validateMetadataFile(filePath, "\t");
        expect(result).toStrictEqual({
            success: false,
            message: "Expected at least two columns"
        });
        expectEmptyAppStateCols();
    });
});

describe("validateMetadataDescriptionColumn", () => {
    beforeAll(() => {
        appState.availableMetadataColumns = ["Sample", "Description"];
    });

    test("validates valid description column", () => {
        const result = validateMetadataDescriptionColumn("Description");
        expect(result).toStrictEqual({success: true});
    });

    test("returns expected error when description column is empty", () => {
        const result = validateMetadataDescriptionColumn("");
        expect(result).toStrictEqual({success: false, message: "Required value"});
    });

    test("returns expected error when description column not in available columns", () => {
        const result = validateMetadataDescriptionColumn("NotAColumn");
        expect(result).toStrictEqual({
            success: false,
            message: "Column \"NotAColumn\" is not present in metadata file."
        });
    });
});