import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ActionId } from '@/lib/action-access';

// Each screen that offers a data-changing button must ask whether the admin may use it.
// This does not show how the screen looks; it makes sure the check is not deleted by accident.
const WIRED: Record<string, ActionId[]> = {
  'features/users/components/UserDetailSheet.tsx': ['users.change', 'wallet.adjust'],
  'features/wallet/components/WalletActionsTab.tsx': ['wallet.adjust'],
  'features/wallet/components/OutstandingChargesCard.tsx': ['wallet.adjust'],
  'features/bookings/components/BookingDetailSheet.tsx': ['bookings.override'],
  'features/stations/components/StationsView.tsx': ['stations.change'],
  'features/stations/components/detail/StationDetailSheet.tsx': ['stations.change'],
  'features/stations/components/detail/LockersTab.tsx': ['lockers.change'],
  'features/lockers/components/LockerDetailSheet.tsx': ['lockers.change'],
  'features/coupons/components/CouponsView.tsx': ['coupons.create', 'coupons.deactivate'],
  'features/stations/components/DeletedStations.tsx': ['stations.change'],
  'features/pricing/components/PricingView.tsx': ['pricing.change'],
  'features/pricing/components/BillingTimingCard.tsx': ['pricing.change'],
  'features/stations/components/detail/StationPhotosCard.tsx': ['stations.change'],
  'features/app-content/components/FaqSection.tsx': ['app-content.change'],
  'features/app-content/components/SettingsForm.tsx': ['app-content.change'],
  'features/app-content/components/VersionControlCard.tsx': ['app-content.change'],
  'features/support/components/TicketDetailPanel.tsx': ['support.update'],
  'features/simulator/components/SimulatorView.tsx': ['simulator.use'],
  'features/notifications/components/TemplatesPanel.tsx': ['templates.change', 'broadcast.send'],
  'features/notifications/components/NotificationsView.tsx': ['broadcast.send'],
  'features/roles/components/RoleDetailPanel.tsx': ['roles.change'],
  'features/roles/components/AdminDetailPanel.tsx': ['roles.change'],
  'features/kiosk/components/KioskRestartPanel.tsx': ['app-content.change'],
};

describe('screens ask before offering a data-changing button', () => {
  for (const [file, ids] of Object.entries(WIRED)) {
    it(file + ' checks ' + ids.join(' and '), () => {
      const source = readFileSync(join(process.cwd(), file), 'utf8');
      for (const id of ids) expect(source, id).toContain("useCan('" + id + "')");
    });
  }
});
