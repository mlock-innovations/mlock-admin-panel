/** 45 -> "45 seconds", 60 -> "1 minute", 90 -> "1 min 30 s". */
export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds);
  if (whole < 60) return whole + ' ' + (whole === 1 ? 'second' : 'seconds');
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  if (rest === 0) return minutes + ' ' + (minutes === 1 ? 'minute' : 'minutes');
  return minutes + ' min ' + rest + ' s';
}

export type TimelineRowId = 'home' | 'quiet' | 'help';

export interface TimelineRow {
  id: TimelineRowId;
  label: string;
  seconds: number;
  /** 0 to 100. The longest row is drawn full width. */
  widthPercent: number;
}

export interface IdleTimes {
  homeSeconds: number;
  quietSeconds: number;
  helpSeconds: number;
}

/** The three waits the admin controls, as bars that can be drawn side by side. */
export function timelineRows(times: IdleTimes): TimelineRow[] {
  const longest = Math.max(times.homeSeconds, times.quietSeconds, times.helpSeconds);
  const width = (seconds: number): number => (longest > 0 ? (seconds / longest) * 100 : 0);
  return [
    { id: 'home', label: 'Home screen', seconds: times.homeSeconds, widthPercent: width(times.homeSeconds) },
    { id: 'quiet', label: 'Mobile number, PIN and no-booking notices', seconds: times.quietSeconds, widthPercent: width(times.quietSeconds) },
    { id: 'help', label: 'Help screen', seconds: times.helpSeconds, widthPercent: width(times.helpSeconds) },
  ];
}

/** Screens that end themselves with their own countdown, so the idle time never applies to them. */
export const SELF_TIMED_SCREENS: readonly string[] = ['Booking bill', 'Payment screen', 'Locker open', 'Notices that follow a correct PIN'];
