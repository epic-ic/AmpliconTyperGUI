import type { AmpliconTyperWindowAPI } from "../shared/types";

declare global {
  interface Window {
    api: AmpliconTyperWindowAPI;
  }
}

export {};
