import os from "node:os";
import { exec } from "child_process";
import { promisify } from "util";

export const isWindows = (): boolean => os.platform() === "win32";

const execAsync = promisify(exec);
export const isWSLInstalled = async (): Promise<boolean> => {
  try {
    await execAsync("wsl --version", { shell: "powershell.exe" });
    return true;
  } catch (_) {
    return false;
  }
};

export const windowsPathToWsl = (windowsPath: string): string => {
  // When running on Windows, convert native Windows path to WSL
  // path so AmpliconTyper can use it.
  // Extract drive letter to first match group
  const match = /^([A-Za-z]):[\\]+(.*)$/.exec(windowsPath);
  if (!match) {
    throw new Error(`Invalid Windows path: ${windowsPath}`);
  }
  const drive = match[1].toLowerCase();
  const remainder = match[2].replaceAll("\\", "/");
  return `/mnt/${drive}/${remainder}`;
};

export const convertPath = (path: string): string => (isWindows() ? windowsPathToWsl(path) : path);
