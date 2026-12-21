import { vi } from "vitest";
import { type AmpliconTyperVersions } from "../../../src/shared/types";
import {
  AmpliconTyperAPI,
  ampliconTyperAPI,
  type AmpliconTyperError
} from "../../../src/renderer/src/lib/ampliconTyperAPI.svelte.js";

export interface APIMock {
  running: boolean;
  error: AmpliconTyperError | null;
  success: boolean;
  log: string[];
  versions: AmpliconTyperVersions;
}

const defaultAPIMock: APIMock = {
  running: false,
  error: null,
  success: false,
  log: [],
  versions: {
    ampliconTyperGUI: "0.1.0-test"
  }
};

type APIPropertyName = {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  [K in keyof AmpliconTyperAPI]: AmpliconTyperAPI[K] extends Function ? never : K;
}[keyof AmpliconTyperAPI];

type APIMethodName = {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  [K in keyof AmpliconTyperAPI]: AmpliconTyperAPI[K] extends Function ? K : never;
}[keyof AmpliconTyperAPI];

let running = $state(false);
let error = $state<AmpliconTyperError | null>(null);
let success = $state(false);
let log = $state<string[]>([]);

export const mockAmpliconTyperAPI = (values: Partial<APIMock>): AmpliconTyperAPI => {
  running = values.running || defaultAPIMock.running;
  error = values.error || defaultAPIMock.error;
  success = values.success || defaultAPIMock.success;
  log = values.log || defaultAPIMock.log;
  const versions = values.versions || defaultAPIMock.versions;

  const spyOnAPIProp = (propName: APIPropertyName, value: any): void => {
    vi.spyOn(ampliconTyperAPI, propName, "get").mockImplementation(() => value);
  };
  const spyOnAPIMethod = (
    methodName: APIMethodName,
    implementation?: (...args: any[]) => any
  ): void => {
    if (!implementation) {
      implementation = () => {};
    }

    vi.spyOn(ampliconTyperAPI, methodName).mockImplementation(implementation);
  };
  spyOnAPIProp("running", running);
  spyOnAPIProp("error", error);
  spyOnAPIProp("success", success);
  spyOnAPIProp("log", log);

  spyOnAPIMethod("runAmpliconTyper");
  spyOnAPIMethod("clearRun");
  spyOnAPIMethod("openRunReport");
  spyOnAPIMethod("readTextFile");
  spyOnAPIMethod("ampliconTyperVersions", () => versions);

  return ampliconTyperAPI;
};
