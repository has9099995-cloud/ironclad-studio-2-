export {};

declare global {
  interface Window {
    hollowvaleDesktop?: {
      isElectron: boolean;
      platform: string;
      toggleFullscreen: () => Promise<boolean>;
      getAppInfo: () => Promise<{
        version: string;
        platform: string;
        isPackaged: boolean;
      }>;
    };
  }
}
