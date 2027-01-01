import { EventEmitter, once } from "node:events";
import path from "node:path";
import { PassThrough } from "node:stream";
import { describe, expect, test, vi, beforeEach } from "vitest";
import { AmpliconTyperRunner } from "../../../src/main/ampliconTyperRunner";
import {
  AmpliconTyperRunParameters,
  AmpliconTyperSettings,
  SampleFileType
} from "../../../src/shared/types";

const { spawn } = vi.hoisted(() => ({ spawn: vi.fn() }));
vi.mock("child_process", () => ({ spawn }));

describe("AmpliconTyperRunner", () => {
  const exePath = "/exe";
  const binPath = "/bin";

  const expectedEnv = {
    env: {
      ...process.env,
      PATH: `${process.env.PATH}${path.delimiter}${binPath}`
    }
  };

  const settings: AmpliconTyperSettings = {
    cpus: 1,
    maxSoftClip: 10_000,
    maxReadLengthDifference: 20
  };

  const sut = new AmpliconTyperRunner(exePath, binPath);
  let proc: any;

  const commonArgs = [
    "--skip_update_check",
    "-m",
    "/model.pkl",
    "-o",
    "/output/report/html",
    "--cpus",
    "1",
    "--max_soft_clip",
    "10000",
    "--max_read_len_diff",
    "20"
  ];

  beforeEach(() => {
    proc = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      stderr: new PassThrough()
    });
    spawn.mockReturnValue(proc);
  });

  const mockCompleteRun = async (runPromise: Promise<void>, output: PassThrough): Promise<void> => {
    proc.stdout.end("stdout\n");
    await once(proc.stdout, "end");
    proc.stderr.end("");
    await once(proc.stderr, "end");

    const finished = once(output, "finish");
    proc.emit("close", 0);
    await Promise.all([runPromise, finished]);
  };

  test("calls spawn with expected args for BAM sample type", async () => {
    const parameters: AmpliconTyperRunParameters = {
      sampleFileType: SampleFileType.BAM,
      bamLoc: "/bams",
      modelFile: "/model.pkl",
      outputReportFile: "/output/report/html"
    };

    const output = new PassThrough();
    const run = sut.runAmpliconTyper({ parameters, settings }, output);
    await mockCompleteRun(run, output);

    const expectedArgs = [...commonArgs, "-b", "/bams"];
    expect(spawn).toHaveBeenCalledWith(exePath, expectedArgs, expectedEnv);
  });

  test("calls spawn with expected args for FASTQ sample type", async () => {
    const parameters: AmpliconTyperRunParameters = {
      sampleFileType: SampleFileType.FASTQ,
      fastqDir: "/fastq",
      outputBamDir: "/output/bams",
      modelFile: "/model.pkl",
      outputReportFile: "/output/report/html"
    };

    const output = new PassThrough();
    const run = sut.runAmpliconTyper({ parameters, settings }, output);
    await mockCompleteRun(run, output);

    const expectedArgs = [...commonArgs, "-f", "/fastq", "-b", "/output/bams"];
    expect(spawn).toHaveBeenCalledWith(exePath, expectedArgs, expectedEnv);
  });

  test("calls spawn with expected args when metadata file is defined", async () => {
    const parameters: AmpliconTyperRunParameters = {
      sampleFileType: SampleFileType.FASTQ,
      fastqDir: "/fastq",
      outputBamDir: "/output/bams",
      modelFile: "/model.pkl",
      outputReportFile: "/output/report/html",
      metadataFile: {
        filePath: "/metadata.tsv",
        delimiter: "\t",
        descriptionColumn: "Description"
      }
    };

    const output = new PassThrough();
    const run = sut.runAmpliconTyper({ parameters, settings }, output);
    await mockCompleteRun(run, output);

    const expectedArgs = [
      ...commonArgs,
      "-d",
      "/metadata.tsv",
      "--column_separator",
      "\t",
      "--description_column",
      "Description",
      "-f",
      "/fastq",
      "-b",
      "/output/bams"
    ];
    expect(spawn).toHaveBeenCalledWith(exePath, expectedArgs, expectedEnv);
  });

  test("keeps output stream open for late stderr (i.e. even after stdout ends) until the child process closes", async () => {
    const output = new PassThrough();
    const run = sut.runAmpliconTyper(
      {
        parameters: {
          sampleFileType: SampleFileType.BAM,
          bamLoc: "/bams",
          modelFile: "/model.pkl",
          outputReportFile: "/report.html"
        },
        settings
      },
      output
    );

    proc.stdout.end("stdout\n");
    await once(proc.stdout, "end");
    expect(output.writableEnded).toBe(false);
    proc.stderr.end("late stderr\n");
    await once(proc.stderr, "end");
    expect(output.writableEnded).toBe(false);

    const finished = once(output, "finish");
    proc.emit("close", 0);
    await Promise.all([run, finished]);
    expect(output.read(output.readableLength).toString()).toBe("stdout\nlate stderr\n");
  });
});
