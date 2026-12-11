export type UserRole = 'admin' | 'collector' | 'resident';

export interface AuthUser {
  id: string;
  email: string;
  roles: UserRole[];
}

export interface UserAccount {
  id: number;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface DashboardSummary {
  generatedAt: string;
  totalBins: number;
  binsNeedingPickup: number;
  pickupsDue: number;
  reportsByStatus: Record<string, number>;
  reportsByPriority: Record<string, number>;
}

export interface AlertItem {
  id: string;
  type: 'bin_needs_pickup' | 'pickup_overdue';
  severity: 'high' | 'warning';
  message: string;
  binId?: number;
  binName?: string;
  address?: string;
  fillLevelPercent?: number;
  pickupId?: number;
  collectorId?: number | null;
  collectorEmail?: string | null;
  status?: string;
  scheduledAt?: string;
  createdAt: string;
}

export interface AlertsResponse {
  generatedAt: string;
  total: number;
  alerts: AlertItem[];
}

export interface BinItem {
  id: number;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  capacityLiters: number;
  fillLevelPercent: number;
  status: 'active' | 'full' | 'maintenance';
  needsPickup: boolean;
  estimatedRemainingLiters: number;
  createdAt: string;
  updatedAt: string;
}

export type ReportPriority = 'low' | 'medium' | 'high';
export type ReportStatus = 'new' | 'in_progress' | 'resolved' | 'rejected';

export interface ReportItem {
  id: number;
  issueType: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  photoDataUrl: string | null;
  status: ReportStatus;
  priority: ReportPriority;
  reporterId: number | null;
  reporterEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PickupStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'missed'
  | 'cancelled';

export interface WasteHandoffItem {
  id: number;
  receivingFacility: string;
  materialType: string;
  quantity: number;
  unit: 'kg' | 'tons' | 'liters';
  handoffAt: string;
  confirmed: boolean;
  confirmationReference: string | null;
  confirmedAt: string | null;
  notes: string | null;
  photoDataUrl: string | null;
  recordedById: number | null;
  recordedByEmail: string | null;
  confirmedById: number | null;
  confirmedByEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PickupItem {
  id: number;
  binId: number;
  binName: string;
  binAddress: string;
  binFillLevelPercent: number;
  collectorId: number | null;
  collectorEmail: string | null;
  scheduledAt: string;
  status: PickupStatus;
  completedAt: string | null;
  notes: string | null;
  handoff: WasteHandoffItem | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
