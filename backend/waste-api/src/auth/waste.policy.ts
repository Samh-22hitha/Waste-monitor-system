import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/users.service';

@Policy()
export class WastePolicy {
  readBins(user: AuthUser | null) {
    return Boolean(
      user &&
        (user.roles.includes('admin') || user.roles.includes('collector')),
    );
  }

  manageBins(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }

  submitReport(user: AuthUser | null) {
    return Boolean(user);
  }

  readReports(user: AuthUser | null) {
    return Boolean(user);
  }

  manageReports(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }

  readPickups(user: AuthUser | null) {
    return Boolean(
      user &&
        (user.roles.includes('admin') || user.roles.includes('collector')),
    );
  }

  managePickups(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }

  updatePickup(user: AuthUser | null) {
    return Boolean(
      user &&
        (user.roles.includes('admin') || user.roles.includes('collector')),
    );
  }

  recordHandoff(user: AuthUser | null) {
    return Boolean(
      user &&
        (user.roles.includes('admin') || user.roles.includes('collector')),
    );
  }

  manageUsers(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }

  readDashboard(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }

  readAlerts(user: AuthUser | null) {
    return Boolean(user?.roles.includes('admin'));
  }
}
