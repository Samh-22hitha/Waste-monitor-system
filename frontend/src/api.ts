import type {
  AlertsResponse,
  AuthUser,
  BinItem,
  DashboardSummary,
  PaginatedResponse,
  PickupItem,
  PickupStatus,
  ReportItem,
  ReportPriority,
  ReportStatus,
  UserAccount,
  UserRole,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'waste_monitor_token';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = (await res.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(payload.message)) {
        message = payload.message.join(', ');
      } else if (payload.message) {
        message = payload.message;
      }
    } catch {
      // keep generic error message
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

function toQueryString(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  signIn(email: string, password: string) {
    return request<{ user: AuthUser; accessToken: string }>('/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  signUp(email: string, password: string) {
    return request<{ user: AuthUser; accessToken: string }>('/auth/sign-up', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  me() {
    return request<AuthUser>('/users/me');
  },

  listUsers(role?: UserRole) {
    return request<{ data: UserAccount[] }>(
      `/users${toQueryString({ role })}`,
    );
  },

  updateUserRole(id: number, role: UserRole) {
    return request<UserAccount>(`/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  getDashboardSummary() {
    return request<DashboardSummary>('/dashboard/summary');
  },

  getAlerts() {
    return request<AlertsResponse>('/alerts');
  },

  listBins() {
    return request<BinItem[]>('/bins');
  },

  createBin(payload: {
    name: string;
    address: string;
    latitude?: number;
    longitude?: number;
    capacityLiters: number;
    fillLevelPercent?: number;
    status?: 'active' | 'maintenance';
  }) {
    return request<BinItem>('/bins', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateBin(
    id: number,
    payload: Partial<{
      name: string;
      address: string;
      capacityLiters: number;
      fillLevelPercent: number;
      status: 'active' | 'maintenance';
    }>,
  ) {
    return request<BinItem>(`/bins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteBin(id: number) {
    return request<{ message: string }>(`/bins/${id}`, {
      method: 'DELETE',
    });
  },

  listReports(params: {
    page?: number;
    limit?: number;
    priority?: ReportPriority | '';
    status?: ReportStatus | '';
    date?: string;
    location?: string;
    search?: string;
    sort?: 'newest' | 'priority';
  }) {
    return request<PaginatedResponse<ReportItem>>(
      `/reports${toQueryString(params)}`,
    );
  },

  createReport(payload: {
    issueType: string;
    description: string;
    location: string;
    latitude?: number;
    longitude?: number;
    photoDataUrl?: string;
    priority: ReportPriority;
  }) {
    return request<ReportItem>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateReport(
    id: number,
    payload: Partial<{
      issueType: string;
      description: string;
      location: string;
      priority: ReportPriority;
      status: ReportStatus;
    }>,
  ) {
    return request<ReportItem>(`/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteReport(id: number) {
    return request<{ message: string }>(`/reports/${id}`, {
      method: 'DELETE',
    });
  },

  listPickups(params: {
    page?: number;
    limit?: number;
    status?: PickupStatus | '';
    date?: string;
    collectorId?: string;
    search?: string;
  }) {
    return request<PaginatedResponse<PickupItem>>(
      `/pickups${toQueryString(params)}`,
    );
  },

  createPickup(payload: {
    binId: number;
    collectorId?: number;
    scheduledAt: string;
    notes?: string;
  }) {
    return request<PickupItem>('/pickups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePickup(
    id: number,
    payload: Partial<{
      binId: number;
      collectorId: number;
      scheduledAt: string;
      status: PickupStatus;
      notes: string;
    }>,
  ) {
    return request<PickupItem>(`/pickups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deletePickup(id: number) {
    return request<{ message: string }>(`/pickups/${id}`, {
      method: 'DELETE',
    });
  },

  recordHandoff(
    pickupId: number,
    payload: {
      receivingFacility: string;
      materialType: string;
      quantity: number;
      unit: 'kg' | 'tons' | 'liters';
      handoffAt: string;
      confirmed: boolean;
      confirmationReference?: string;
      notes?: string;
      photoDataUrl?: string;
    },
  ) {
    return request<PickupItem>(`/pickups/${pickupId}/handoff`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  confirmHandoff(
    pickupId: number,
    payload: { confirmationReference?: string; notes?: string },
  ) {
    return request<PickupItem>(`/pickups/${pickupId}/handoff/confirm`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
