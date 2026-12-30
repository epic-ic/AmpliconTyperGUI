import { spawn } from "child_process";
import path from "node:path";
import { SampleFileType, AmpliconTyperRunOptions } from "../shared/types";

const pathDelimiter = path.delimiter;

export class AmpliconTyperRunner {
  private readonly exePath: string;
  private readonly internalBinPath: string;
  constructor(exePath: string, internalBinPath: string) {
    this.exePath = exePath;
    this.internalBinPath = internalBinPath;
  }

  public async runAmpliconTyper(
    options: AmpliconTyperRunOptions,
    outputStream: NodeJS.WritableStream = process.stdout
  ): Promise<void> {
    const { parameters, settings } = options;

    // common args
    const args = [
      // stop AmpliconTyper from attempting to use conda to check for updates - this will fail for our
      // pyinstaller-built installation which is not running in a conda env
      "--skip_update_check",
      "-m",
      parameters.modelFile,
      "-o",
      parameters.outputReportFile,
      "--cpus",
      settings.cpus.toString(),
      "--max_soft_clip",
      settings.maxSoftClip.toString(),
      "--max_read_len_diff",
      settings.maxReadLengthDifference.toString()
    ];

    if (parameters.metadataFile?.filePath) {
      args.push(
        "-d",
        parameters.metadataFile.filePath,
        "--column_separator",
        parameters.metadataFile.delimiter,
        "--description_column",
        parameters.metadataFile.descriptionColumn
      );
    }

    if (parameters.sampleFileType === SampleFileType.BAM) {
      args.push("-b", parameters.bamLoc);
    }

    if (parameters.sampleFileType === SampleFileType.FASTQ) {
      args.push("-f", parameters.fastqDir, "-b", parameters.outputBamDir);
    }

    return new Promise((resolve, reject) => {
      // We need to add the installer's internal bin folder to the subprocess path so that AT's classify
      // script can find minimap2
      const env = {
        ...process.env,
        PATH: `${process.env.PATH}${pathDelimiter}${this.internalBinPath}`
      };

      const proc = spawn(this.exePath, args, { env });

      // Pipe both stdout and stderr to the output stream
      proc.stdout.pipe(outputStream, { end: false });
      proc.stderr.pipe(outputStream, { end: false });

      proc.on("close", (code) => {
        outputStream.end();
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Process exited with code ${code}`));
        }
      });

      proc.on("error", (err) => {
        reject(err);
      });
    });
  }
}
