/** locked = door shut and latch engaged, open = door is open. */
export type SimulatorState = 'locked' | 'open';

/** Opening is done by the app (an unlock pops the door open); the simulator only closes it. */
export type DoorAction = 'close-door';

export interface SimulatorBooking {
  id: string;
  status: string;
  checkoutRequestedAt: string | null;
}

export interface SimulatorLocker {
  id: string;
  stationId: string;
  stationName: string;
  lockerNumber: string;
  size: string;
  lockerStatus: string;
  state: SimulatorState;
  booking: SimulatorBooking | null;
}

export interface SimulatorData {
  virtualLockerRunning: boolean;
  lockers: SimulatorLocker[];
}
