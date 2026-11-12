// The idle screen styles a kiosk can show (same names the server uses).
export type KioskIdleMode = 'animation' | 'logo' | 'messages' | 'video';

// What every kiosk reads from the server. An empty support number means each kiosk uses the number it was built with,
// and an empty app QR address means each kiosk uses the address it was built with.
// Each group of screens has its own idle time: Home, the mobile number and PIN screens (with notices that have no
// booking behind them), and the Help screen.
export interface KioskSettings {
  supportPhone: string;
  idleStartSeconds: number;
  quietIdleSeconds: number;
  helpIdleSeconds: number;
  idleMode: KioskIdleMode;
  idleMessages: string[];
  appQrUrl: string;
  // With the 'video' style: true shows the video on the whole screen, with no QR code or touch message over it.
  idleVideoFullScreen: boolean;
  // Whether the idle screen draws the app QR code, whichever style is chosen.
  idleShowQr: boolean;
}

// The video of the 'video' idle style, as the server describes it. Kiosks download it from `url` and check their copy
// against `sha256`. Sizes are in pixels and bytes; uploadedAt is an ISO date and time.
export interface KioskIdleVideo {
  url: string;
  bytes: number;
  width: number;
  height: number;
  sha256: string;
  uploadedAt: string;
}

// Whether a kiosk screen has restarted since the last Restart request (the server works this out; revoked kiosks have none).
export type KioskRestartState = 'restarted' | 'waiting' | 'not_reporting';

// One kiosk as the Restart card shows it. lastSeenAt is an ISO date and time, or null when the kiosk was never seen.
export interface KioskDeviceStatus {
  id: string;
  name: string;
  stationName: string;
  status: 'active' | 'revoked';
  lastSeenAt: string | null;
  restartState: KioskRestartState | null;
  // The version of the kiosk software it last reported, or null when it never reported one.
  appVersion: string | null;
}

export interface KioskRestartSummary {
  total: number;
  restarted: number;
  waiting: number;
  notReporting: number;
}

// 'no-access' means the admin may use the Kiosk page but may not see the device list, which is not a failure.
export type KioskDevicesResult =
  | { kind: 'ok'; devices: KioskDeviceStatus[]; restartNumber: number; summary: KioskRestartSummary }
  | { kind: 'no-access' }
  | { kind: 'failed'; message: string };
