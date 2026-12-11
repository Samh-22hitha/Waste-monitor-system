import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { api } from '../api';
import { HandoffModal } from '../components/HandoffModal';
import type {
  AlertsResponse,
  BinItem,
  DashboardSummary,
  PickupItem,
  PickupStatus,
  ReportItem,
  ReportPriority,
  ReportStatus,
  UserAccount,
  UserRole,
} from '../types';

type AdminTab = 'overview' | 'bins' | 'reports' | 'pickups' | 'users';

function defaultScheduleInput() {
  const d = new Date(Date.now() + 3600_000);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Summary & Alerts
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [alerts, setAlerts] = useState<AlertsResponse | null>(null);

  // Bins
  const [bins, setBins] = useState<BinItem[]>([]);
  const [binName, setBinName] = useState('');
  const [binAddress, setBinAddress] = useState('');
  const [binCapacity, setBinCapacity] = useState('500');
  const [binFill, setBinFill] = useState('0');
  const [binStatus, setBinStatus] = useState<'active' | 'maintenance'>('active');

  // Reports + Filters
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [repTotal, setRepTotal] = useState(0);
  const [repPage, setRepPage] = useState(1);
  const [repTotalPages, setRepTotalPages] = useState(1);
  const [repSearch, setRepSearch] = useState('');
  const [repPriority, setRepPriority] = useState<ReportPriority | ''>('');
  const [repStatus, setRepStatus] = useState<ReportStatus | ''>('');
  const [repDate, setRepDate] = useState('');
  const [repLocation, setRepLocation] = useState('');
  const [repSort, setRepSort] = useState<'priority' | 'newest'>('priority');

  // Pickups + Filters + Handoffs
  const [pickups, setPickups] = useState<PickupItem[]>([]);
  const [pickupTotal, setPickupTotal] = useState(0);
  const [pickupPage, setPickupPage] = useState(1);
  const [pickupTotalPages, setPickupTotalPages] = useState(1);
  const [pickupStatusFilter, setPickupStatusFilter] = useState<PickupStatus | ''>('');
  const [pickupDateFilter, setPickupDateFilter] = useState('');
  const [pickupCollectorFilter, setPickupCollectorFilter] = useState('');
  const [pickupSearchFilter, setPickupSearchFilter] = useState('');
  const [collectors, setCollectors] = useState<UserAccount[]>([]);
  const [newPickupBinId, setNewPickupBinId] = useState('');
  const [newPickupCollectorId, setNewPickupCollectorId] = useState('');
  const [newPickupScheduledAt, setNewPickupScheduledAt] = useState(
    defaultScheduleInput(),
  );
  const [newPickupNotes, setNewPickupNotes] = useState('');
  const [handoffPickup, setHandoffPickup] = useState<PickupItem | null>(null);

  // Users
  const [users, setUsers] = useState<UserAccount[]>([]);

  const loadOverview = useCallback(async () => {
    setError(null);
    try {
      const [sumData, alertsData] = await Promise.all([
        api.getDashboardSummary(),
        api.getAlerts(),
      ]);
      setSummary(sumData);
      setAlerts(alertsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load dashboard overview',
      );
    }
  }, []);

  const loadBins = useCallback(async () => {
    setError(null);
    try {
      const data = await api.listBins();
      setBins(data);
      if (!newPickupBinId && data.length > 0) {
        setNewPickupBinId(String(data[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bins');
    }
  }, [newPickupBinId]);

  const loadReports = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listReports({
        page: repPage,
        limit: 10,
        priority: repPriority,
        status: repStatus,
        date: repDate,
        location: repLocation.trim() || undefined,
        search: repSearch.trim() || undefined,
        sort: repSort,
      });
      setReports(res.data);
      setRepTotal(res.meta.total);
      setRepTotalPages(Math.max(1, res.meta.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    }
  }, [repPage, repPriority, repStatus, repDate, repLocation, repSearch, repSort]);

  const loadCollectors = useCallback(async () => {
    try {
      const res = await api.listUsers('collector');
      setCollectors(res.data);
    } catch {
      // handled in main actions
    }
  }, []);

  const loadPickups = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listPickups({
        page: pickupPage,
        limit: 10,
        status: pickupStatusFilter,
        date: pickupDateFilter,
        collectorId: pickupCollectorFilter || undefined,
        search: pickupSearchFilter.trim() || undefined,
      });
      setPickups(res.data);
      setPickupTotal(res.meta.total);
      setPickupTotalPages(Math.max(1, res.meta.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pickups');
    }
  }, [
    pickupPage,
    pickupStatusFilter,
    pickupDateFilter,
    pickupCollectorFilter,
    pickupSearchFilter,
  ]);

  const loadUsers = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listUsers();
      setUsers(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'overview') void loadOverview();
    if (tab === 'bins') void loadBins();
    if (tab === 'reports') void loadReports();
    if (tab === 'pickups') {
      void loadPickups();
      void loadBins();
      void loadCollectors();
    }
    if (tab === 'users') void loadUsers();
  }, [tab, loadOverview, loadBins, loadReports, loadPickups, loadCollectors, loadUsers]);

  async function handleCreateBin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await api.createBin({
        name: binName.trim(),
        address: binAddress.trim(),
        capacityLiters: Number(binCapacity),
        fillLevelPercent: Number(binFill),
        status: binStatus,
      });
      setBinName('');
      setBinAddress('');
      setBinFill('0');
      setNotice('Bin added.');
      await Promise.all([loadBins(), loadOverview()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create bin');
    }
  }

  async function handleUpdateBinFill(bin: BinItem, fillLevelPercent: number) {
    setError(null);
    try {
      const updated = await api.updateBin(bin.id, { fillLevelPercent });
      setBins((prev) => prev.map((b) => (b.id === bin.id ? updated : b)));
      void loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bin');
    }
  }

  async function handleUpdateBinStatus(
    bin: BinItem,
    status: 'active' | 'maintenance',
  ) {
    setError(null);
    try {
      const updated = await api.updateBin(bin.id, { status });
      setBins((prev) => prev.map((b) => (b.id === bin.id ? updated : b)));
      void loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bin');
    }
  }

  async function handleDeleteBin(id: number) {
    setError(null);
    try {
      await api.deleteBin(id);
      setBins((prev) => prev.filter((b) => b.id !== id));
      void loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete bin');
    }
  }

  async function handleUpdateReport(
    id: number,
    patch: { status?: ReportStatus; priority?: ReportPriority },
  ) {
    setError(null);
    try {
      const updated = await api.updateReport(id, patch);
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      void loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update report');
    }
  }

  async function handleDeleteReport(id: number) {
    setError(null);
    try {
      await api.deleteReport(id);
      await Promise.all([loadReports(), loadOverview()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete report');
    }
  }

  async function handleCreatePickup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await api.createPickup({
        binId: Number(newPickupBinId),
        collectorId: newPickupCollectorId
          ? Number(newPickupCollectorId)
          : undefined,
        scheduledAt: new Date(newPickupScheduledAt).toISOString(),
        notes: newPickupNotes.trim() || undefined,
      });
      setNewPickupNotes('');
      setNotice('Pickup scheduled.');
      await Promise.all([loadPickups(), loadOverview()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule pickup');
    }
  }

  async function handleUpdatePickupStatus(id: number, status: PickupStatus) {
    setError(null);
    try {
      const updated = await api.updatePickup(id, { status });
      setPickups((prev) => prev.map((p) => (p.id === id ? updated : p)));
      void loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update pickup');
    }
  }

  async function handleConfirmHandoff(pickup: PickupItem) {
    setError(null);
    try {
      const updated = await api.confirmHandoff(pickup.id, {
        confirmationReference:
          pickup.handoff?.confirmationReference ?? `ADMIN-CONF-${pickup.id}`,
      });
      setPickups((prev) => prev.map((p) => (p.id === pickup.id ? updated : p)));
      setNotice(`Waste handoff for pickup #${pickup.id} confirmed.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to confirm handoff',
      );
    }
  }

  async function handleDeletePickup(id: number) {
    setError(null);
    try {
      await api.deletePickup(id);
      await Promise.all([loadPickups(), loadOverview()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete pickup');
    }
  }

  async function handleUpdateUserRole(userId: number, role: UserRole) {
    setError(null);
    try {
      const updated = await api.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      void loadCollectors();
      setNotice(`Updated ${updated.email} role to ${updated.role}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update user role',
      );
    }
  }

  function scheduleForAlertBin(binId: number) {
    setNewPickupBinId(String(binId));
    setTab('pickups');
  }

  const totalReports = summary
    ? Object.values(summary.reportsByStatus).reduce((a, b) => a + b, 0)
    : 0;

  return (
    <div>
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          <BarChart3 size={16} />
          Overview &amp; Alerts
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'bins' ? 'active' : ''}`}
          onClick={() => setTab('bins')}
        >
          <Trash2 size={16} />
          Bins
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <FileText size={16} />
          Reports
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'pickups' ? 'active' : ''}`}
          onClick={() => setTab('pickups')}
        >
          <Truck size={16} />
          Pickups &amp; Handoffs
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          <Users size={16} />
          Users &amp; Roles
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {notice && <div className="success-banner">{notice}</div>}

      {tab === 'overview' && (
        <>
          <div className="grid-kpi">
            <div className="kpi-card">
              <div className="kpi-label">
                <span>Total Bins</span>
                <Trash2 size={16} />
              </div>
              <div className="kpi-value">{summary?.totalBins ?? '—'}</div>
              <div className="kpi-sub">Registered monitoring points</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Bins Needing Pickup</span>
                <AlertTriangle size={16} color="var(--warning)" />
              </div>
              <div
                className="kpi-value"
                style={{
                  color:
                    (summary?.binsNeedingPickup ?? 0) > 0
                      ? 'var(--warning)'
                      : undefined,
                }}
              >
                {summary?.binsNeedingPickup ?? '—'}
              </div>
              <div className="kpi-sub">Fill level ≥ 80%</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Pickups Due</span>
                <Truck size={16} color="var(--danger)" />
              </div>
              <div
                className="kpi-value"
                style={{
                  color:
                    (summary?.pickupsDue ?? 0) > 0
                      ? 'var(--danger)'
                      : undefined,
                }}
              >
                {summary?.pickupsDue ?? '—'}
              </div>
              <div className="kpi-sub">Scheduled or in-progress due now</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Total Reports</span>
                <FileText size={16} color="var(--primary)" />
              </div>
              <div className="kpi-value">{totalReports}</div>
              <div className="kpi-sub">
                {summary?.reportsByPriority?.high ?? 0} high priority
              </div>
            </div>
          </div>

          <div className="two-col">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <AlertTriangle size={18} color="var(--danger)" />
                  Live Operational Alerts ({alerts?.total ?? 0})
                </h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void loadOverview()}
                >
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>

              {!alerts || alerts.alerts.length === 0 ? (
                <div className="empty-state">
                  All clear — no nearly full bins or overdue pickups right now.
                </div>
              ) : (
                <div className="alert-list">
                  {alerts.alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`alert-row ${alert.severity}`}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 3,
                          }}
                        >
                          <span className={`badge badge-${alert.severity}`}>
                            {alert.severity}
                          </span>
                          <span className="badge badge-neutral">
                            {alert.type === 'bin_needs_pickup'
                              ? 'Nearly full bin'
                              : 'Overdue pickup'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 500 }}>{alert.message}</div>
                        <div className="muted">
                          {alert.address ? `${alert.address} • ` : ''}
                          {alert.scheduledAt
                            ? `Scheduled: ${new Date(alert.scheduledAt).toLocaleString()}`
                            : `Updated: ${new Date(alert.createdAt).toLocaleString()}`}
                        </div>
                      </div>

                      {alert.type === 'bin_needs_pickup' && alert.binId && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => scheduleForAlertBin(alert.binId!)}
                        >
                          Schedule Pickup
                        </button>
                      )}
                      {alert.type === 'pickup_overdue' && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setTab('pickups')}
                        >
                          View Pickups
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <BarChart3 size={18} />
                  Reports Breakdown
                </h2>
              </div>

              <h4 style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>
                By Status
              </h4>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 10,
                  marginBottom: 18,
                }}
              >
                {(['new', 'in_progress', 'resolved', 'rejected'] as const).map(
                  (st) => (
                    <div
                      key={st}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--surface-subtle)',
                      }}
                    >
                      <span className={`badge badge-${st}`}>
                        {st.replace(/_/g, ' ')}
                      </span>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 6 }}>
                        {summary?.reportsByStatus?.[st] ?? 0}
                      </div>
                    </div>
                  ),
                )}
              </div>

              <h4 style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>
                By Priority
              </h4>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 10,
                }}
              >
                {(['high', 'medium', 'low'] as const).map((pri) => (
                  <div
                    key={pri}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-subtle)',
                    }}
                  >
                    <span className={`badge badge-${pri}`}>{pri}</span>
                    <div style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 6 }}>
                      {summary?.reportsByPriority?.[pri] ?? 0}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {tab === 'bins' && (
        <div className="two-col">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Plus size={18} />
                Add Waste Bin
              </h2>
            </div>
            <form onSubmit={handleCreateBin}>
              <div className="field">
                <label htmlFor="bin-name">Bin Name</label>
                <input
                  id="bin-name"
                  className="input"
                  required
                  placeholder="e.g. North Plaza Bin A"
                  value={binName}
                  onChange={(e) => setBinName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="bin-addr">Address</label>
                <input
                  id="bin-addr"
                  className="input"
                  required
                  placeholder="e.g. 120 North Plaza"
                  value={binAddress}
                  onChange={(e) => setBinAddress(e.target.value)}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="bin-cap">Capacity (Liters)</label>
                  <input
                    id="bin-cap"
                    type="number"
                    min="1"
                    className="input"
                    required
                    value={binCapacity}
                    onChange={(e) => setBinCapacity(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="bin-fill">Initial Fill (%)</label>
                  <input
                    id="bin-fill"
                    type="number"
                    min="0"
                    max="100"
                    className="input"
                    value={binFill}
                    onChange={(e) => setBinFill(e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="bin-st">Operational Status</label>
                <select
                  id="bin-st"
                  className="select"
                  value={binStatus}
                  onChange={(e) =>
                    setBinStatus(e.target.value as 'active' | 'maintenance')
                  }
                >
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Create Bin
              </button>
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Trash2 size={18} />
                All Bins ({bins.length})
              </h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void loadBins()}
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bin</th>
                    <th>Fill Level</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bins.map((bin) => (
                    <tr key={bin.id}>
                      <td>
                        <strong>{bin.name}</strong>
                        <div className="muted">{bin.address}</div>
                        <div className="muted">
                          {bin.capacityLiters} L • {bin.estimatedRemainingLiters} L remaining
                        </div>
                      </td>
                      <td style={{ minWidth: 165 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={bin.fillLevelPercent}
                            onChange={(e) =>
                              void handleUpdateBinFill(bin, Number(e.target.value))
                            }
                            aria-label={`Fill level for ${bin.name}`}
                          />
                          <strong>{bin.fillLevelPercent}%</strong>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${bin.fillLevelPercent}%`,
                              background:
                                bin.fillLevelPercent >= 90
                                  ? 'var(--danger)'
                                  : bin.fillLevelPercent >= 80
                                    ? 'var(--warning)'
                                    : 'var(--primary)',
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${bin.status}`}>
                          {bin.status}
                        </span>
                        {bin.needsPickup && (
                          <div style={{ marginTop: 4 }}>
                            <span className="badge badge-warning">
                              Needs pickup
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() =>
                              void handleUpdateBinStatus(
                                bin,
                                bin.status === 'maintenance'
                                  ? 'active'
                                  : 'maintenance',
                              )
                            }
                          >
                            {bin.status === 'maintenance'
                              ? 'Set Active'
                              : 'Maintenance'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => void handleDeleteBin(bin.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bins.length === 0 && (
                    <tr>
                      <td colSpan={4} className="empty-state">
                        No bins registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FileText size={18} />
              Reports &amp; Urgency Triage ({repTotal})
            </h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadReports()}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          <div className="filter-bar">
            <div className="filter-field">
              <label htmlFor="adm-rep-search">Search</label>
              <input
                id="adm-rep-search"
                className="input"
                placeholder="Keyword in issue, description..."
                value={repSearch}
                onChange={(e) => {
                  setRepSearch(e.target.value);
                  setRepPage(1);
                }}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="adm-rep-pri">Priority</label>
              <select
                id="adm-rep-pri"
                className="select"
                value={repPriority}
                onChange={(e) => {
                  setRepPriority(e.target.value as ReportPriority | '');
                  setRepPage(1);
                }}
              >
                <option value="">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="filter-field">
              <label htmlFor="adm-rep-st">Status</label>
              <select
                id="adm-rep-st"
                className="select"
                value={repStatus}
                onChange={(e) => {
                  setRepStatus(e.target.value as ReportStatus | '');
                  setRepPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="new">New</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="filter-field">
              <label htmlFor="adm-rep-date">Date</label>
              <input
                id="adm-rep-date"
                type="date"
                className="input"
                value={repDate}
                onChange={(e) => {
                  setRepDate(e.target.value);
                  setRepPage(1);
                }}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="adm-rep-loc">Location</label>
              <input
                id="adm-rep-loc"
                className="input"
                placeholder="Filter by location"
                value={repLocation}
                onChange={(e) => {
                  setRepLocation(e.target.value);
                  setRepPage(1);
                }}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="adm-rep-sort">Sort Order</label>
              <select
                id="adm-rep-sort"
                className="select"
                value={repSort}
                onChange={(e) =>
                  setRepSort(e.target.value as 'priority' | 'newest')
                }
              >
                <option value="priority">Urgent (High priority first)</option>
                <option value="newest">Newest first</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Location &amp; Reporter</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <strong>
                        #{report.id} — {report.issueType.replace(/_/g, ' ')}
                      </strong>
                      <div style={{ marginTop: 4 }}>{report.description}</div>
                      <div className="muted">
                        {new Date(report.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div>{report.location}</div>
                      {report.reporterEmail && (
                        <div className="muted">By: {report.reporterEmail}</div>
                      )}
                    </td>
                    <td>
                      <select
                        className="select"
                        value={report.priority}
                        aria-label={`Priority for report ${report.id}`}
                        onChange={(e) =>
                          void handleUpdateReport(report.id, {
                            priority: e.target.value as ReportPriority,
                          })
                        }
                      >
                        <option value="high">high</option>
                        <option value="medium">medium</option>
                        <option value="low">low</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="select"
                        value={report.status}
                        aria-label={`Status for report ${report.id}`}
                        onChange={(e) =>
                          void handleUpdateReport(report.id, {
                            status: e.target.value as ReportStatus,
                          })
                        }
                      >
                        <option value="new">new</option>
                        <option value="in_progress">in_progress</option>
                        <option value="resolved">resolved</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => void handleDeleteReport(report.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      No reports match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>
              Page {repPage} of {repTotalPages}
            </span>
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-sm"
                disabled={repPage <= 1}
                onClick={() => setRepPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={repPage >= repTotalPages}
                onClick={() => setRepPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'pickups' && (
        <div className="two-col" style={{ gridTemplateColumns: '0.9fr 1.6fr' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Plus size={18} />
                Schedule Pickup
              </h2>
            </div>
            <form onSubmit={handleCreatePickup}>
              <div className="field">
                <label htmlFor="pk-bin">Bin</label>
                <select
                  id="pk-bin"
                  className="select"
                  required
                  value={newPickupBinId}
                  onChange={(e) => setNewPickupBinId(e.target.value)}
                >
                  <option value="">Select bin...</option>
                  {bins.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.fillLevelPercent}% full)
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="pk-collector">Assign Collector</label>
                <select
                  id="pk-collector"
                  className="select"
                  value={newPickupCollectorId}
                  onChange={(e) => setNewPickupCollectorId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {collectors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.email}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="pk-time">Scheduled Date &amp; Time</label>
                <input
                  id="pk-time"
                  type="datetime-local"
                  className="input"
                  required
                  value={newPickupScheduledAt}
                  onChange={(e) => setNewPickupScheduledAt(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="pk-notes">Notes (optional)</label>
                <textarea
                  id="pk-notes"
                  className="textarea"
                  rows={2}
                  value={newPickupNotes}
                  onChange={(e) => setNewPickupNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                Schedule Pickup
              </button>
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Truck size={18} />
                Pickups &amp; Verified Waste Handoffs ({pickupTotal})
              </h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void loadPickups()}
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            <div className="filter-bar">
              <div className="filter-field">
                <label htmlFor="adm-pk-search">Search</label>
                <input
                  id="adm-pk-search"
                  className="input"
                  placeholder="Bin, address, facility..."
                  value={pickupSearchFilter}
                  onChange={(e) => {
                    setPickupSearchFilter(e.target.value);
                    setPickupPage(1);
                  }}
                />
              </div>
              <div className="filter-field">
                <label htmlFor="adm-pk-st">Status</label>
                <select
                  id="adm-pk-st"
                  className="select"
                  value={pickupStatusFilter}
                  onChange={(e) => {
                    setPickupStatusFilter(e.target.value as PickupStatus | '');
                    setPickupPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="missed">Missed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="filter-field">
                <label htmlFor="adm-pk-date">Date</label>
                <input
                  id="adm-pk-date"
                  type="date"
                  className="input"
                  value={pickupDateFilter}
                  onChange={(e) => {
                    setPickupDateFilter(e.target.value);
                    setPickupPage(1);
                  }}
                />
              </div>
              <div className="filter-field">
                <label htmlFor="adm-pk-col">Collector</label>
                <select
                  id="adm-pk-col"
                  className="select"
                  value={pickupCollectorFilter}
                  onChange={(e) => {
                    setPickupCollectorFilter(e.target.value);
                    setPickupPage(1);
                  }}
                >
                  <option value="">All collectors</option>
                  <option value="unassigned">Unassigned</option>
                  {collectors.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bin &amp; Collector</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Waste Handoff</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pickups.map((pickup) => (
                    <tr key={pickup.id}>
                      <td>
                        <strong>
                          #{pickup.id} — {pickup.binName}
                        </strong>
                        <div className="muted">
                          Collector: {pickup.collectorEmail ?? 'Unassigned'}
                        </div>
                        {pickup.notes && (
                          <div className="muted">{pickup.notes}</div>
                        )}
                      </td>
                      <td>
                        <div>
                          {new Date(pickup.scheduledAt).toLocaleString()}
                        </div>
                      </td>
                      <td>
                        <select
                          className="select"
                          value={pickup.status}
                          aria-label={`Status for pickup ${pickup.id}`}
                          onChange={(e) =>
                            void handleUpdatePickupStatus(
                              pickup.id,
                              e.target.value as PickupStatus,
                            )
                          }
                        >
                          <option value="scheduled">scheduled</option>
                          <option value="in_progress">in_progress</option>
                          <option value="completed">completed</option>
                          <option value="missed">missed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td>
                        {pickup.handoff ? (
                          <div>
                            <span
                              className={`badge ${pickup.handoff.confirmed ? 'badge-success' : 'badge-warning'}`}
                            >
                              <CheckCircle2 size={12} />
                              {pickup.handoff.confirmed
                                ? 'Verified'
                                : 'Pending'}
                            </span>
                            <div className="muted" style={{ marginTop: 4 }}>
                              {pickup.handoff.receivingFacility} •{' '}
                              {pickup.handoff.quantity} {pickup.handoff.unit}{' '}
                              ({pickup.handoff.materialType.replace(/_/g, ' ')})
                            </div>
                            {pickup.handoff.confirmationReference && (
                              <div className="muted">
                                Ref: {pickup.handoff.confirmationReference}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="badge badge-neutral">
                            Not recorded
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {pickup.status !== 'missed' &&
                            pickup.status !== 'cancelled' && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setHandoffPickup(pickup)}
                              >
                                <ClipboardCheck size={14} />
                                {pickup.handoff ? 'Edit' : 'Record'} Handoff
                              </button>
                            )}
                          {pickup.handoff && !pickup.handoff.confirmed && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => void handleConfirmHandoff(pickup)}
                            >
                              Confirm
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => void handleDeletePickup(pickup.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pickups.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty-state">
                        No pickups match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Page {pickupPage} of {pickupTotalPages}
              </span>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={pickupPage <= 1}
                  onClick={() => setPickupPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={pickupPage >= pickupTotalPages}
                  onClick={() => setPickupPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Users size={18} />
              Users &amp; Role Assignments ({users.length})
            </h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadUsers()}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="select"
                        style={{ maxWidth: 160 }}
                        value={u.role}
                        aria-label={`Role for ${u.email}`}
                        onChange={(e) =>
                          void handleUpdateUserRole(
                            u.id,
                            e.target.value as UserRole,
                          )
                        }
                      >
                        <option value="resident">resident</option>
                        <option value="collector">collector</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="muted">
                      {new Date(u.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {handoffPickup && (
        <HandoffModal
          pickup={handoffPickup}
          onClose={() => setHandoffPickup(null)}
          onSaved={(updated) => {
            setPickups((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p)),
            );
            setHandoffPickup(null);
            setNotice(`Waste handoff saved for pickup #${updated.id}.`);
          }}
        />
      )}
    </div>
  );
}
