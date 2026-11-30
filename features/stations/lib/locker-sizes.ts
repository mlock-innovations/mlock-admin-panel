export type LockerSize = 'small' | 'medium' | 'large' | 'phone';

export const LOCKER_SIZE_OPTIONS: ReadonlyArray<{ value: LockerSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'phone', label: 'Phone Locker' },
];
