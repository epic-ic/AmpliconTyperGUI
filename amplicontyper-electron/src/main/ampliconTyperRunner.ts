import { isWindows } from "./utils";
import { spawn } from "child_process";
import path from "node:path";
import { AmpliconTyperRunOptions } from "../shared/types";

const pathDelimiter = path.delimiter;

const windowsPathToWsl = (windowsPath: string): string => {
  // When running on Windows, convert native Windows path to WSL
  // path so AmpliconTyper can use it.
  // Extract drive letter to first match group
  const match = /^([A-Za-z]):[\/](.)$/.exec(windowsPath);
  if (!match) {
    throw new Error(`Invalid Windows path: ${windowsPath}`);
  }
  const drive = match[1].toLowerCase();
  const remainder = match[2].replaceAll("\\", "/");
  return `/mnt/${drive}/${remainder}`;
}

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
    const { parameters } = options;
    const args = [
      // stop AmpliconTyper from attempting to use conda to check for updates - this will fail for our
      // pyinstaller-built installation which is not running in a conda env
      "--skip_update_check",
      "-b",
      parameters.bamDir,
      "-m",
      parameters.modelFile,
      "-o",
      parameters.outputReportFile
    ];

    return new Promise((resolve, reject) => {
      // We need to add the installer's internal bin folder to the subprocess path so that AT's classify
      // script can find minimap2
      const env = {
        ...process.env,
        PATH: `${process.env.PATH}${pathDelimiter}${this.internalBinPath}`
      };

      let proc;
      if (isWindows()) {
        // On Windows we need to run with WSL
        // TODO: remove this debug
        // TODO: don't run every time!
        const wslPath = windowsPathToWsl(this.exePath);
        outputStream.write(`Wsl path is ${wslPath}`)
        proc = spawn("wsl.exe", [wslPath, ...args], { env });
      } else {
        proc = spawn(this.exePath, args, { env });
      }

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
