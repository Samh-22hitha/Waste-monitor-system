import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  RefreshCw,
  Trash2,
  Truck,
} from 'lucide-react';
import { api } from '../api';
import { HandoffModal } from '../components/HandoffModal';
import type {
  BinItem,
  PickupItem,
  PickupStatus,
  ReportItem,
  ReportPriority,
  ReportStatus,
} from '../types';

type CollectorTab = 'pickups' | 'bins' | 'reports';

export function CollectorScreen() {
  const [tab, setTab] = useState<CollectorTab>('pickups');
  const [pickups, setPickups] = useState<PickupItem[]>([]);
  const [pickupTotal, setPickupTotal] = useState(0);
  const [pickupPage, setPickupPage] = useState(1);
  const [pickupTotalPages, setPickupTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<PickupStatus | ''>('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const [bins, setBins] = useState<BinItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportPriority, setReportPriority] = useState<ReportPriority | ''>('');
  const [reportStatus, setReportStatus] = useState<ReportStatus | ''>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [handoffPickup, setHandoffPickup] = useState<PickupItem | null>(null);

  const loadPickups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listPickups({
        page: pickupPage,
        limit: 10,
        status: statusFilter,
        date: dateFilter,
        search: searchFilter.trim() || undefined,
      });
      setPickups(res.data);
      setPickupTotal(res.meta.total);
      setPickupTotalPages(Math.max(1, res.meta.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pickups');
    } finally {
      setLoading(false);
    }
  }, [pickupPage, statusFilter, dateFilter, searchFilter]);

  const loadBins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBins(await api.listBins());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bins');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listReports({
        limit: 25,
        priority: reportPriority,
        status: reportStatus,
        search: reportSearch.trim() || undefined,
        sort: 'priority',
      });
      setReports(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [reportPriority, reportStatus, reportSearch]);

  useEffect(() => {
    if (tab === 'pickups') void loadPickups();
    if (tab === 'bins') void loadBins();
    if (tab === 'reports') void loadReports();
  }, [tab, loadPickups, loadBins, loadReports]);

  async function updatePickupStatus(
    id: number,
    status: 'in_progress' | 'completed' | 'missed',
  ) {
    setError(null);
    try {
      const updated = await api.updatePickup(id, { status });
      setPickups((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update pickup status',
      );
    }
  }

  return (
    <div>
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'pickups' ? 'active' : ''}`}
          onClick={() => setTab('pickups')}
        >
          <Truck size={16} />
          My Assigned Pickups
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'bins' ? 'active' : ''}`}
          onClick={() => setTab('bins')}
        >
          <Trash2 size={16} />
          Bins Status
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <FileText size={16} />
          Field Reports
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {tab === 'pickups' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Truck size={18} />
              Assigned Pickups ({pickupTotal})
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
              <label htmlFor="col-search">Search</label>
              <input
                id="col-search"
                className="input"
                placeholder="Bin name, address, facility..."
                value={searchFilter}
                onChange={(e) => {
                  setSearchFilter(e.target.value);
                  setPickupPage(1);
                }}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="col-status">Status</label>
              <select
                id="col-status"
                className="select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as PickupStatus | '');
                  setPickupPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="missed">Missed</option>
              </select>
            </div>

            <div className="filter-field">
              <label htmlFor="col-date">Scheduled Date</label>
              <input
                id="col-date"
                type="date"
                className="input"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPickupPage(1);
                }}
              />
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading your pickups...</div>
          ) : pickups.length === 0 ? (
            <div className="empty-state">No assigned pickups match the current filters.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Pickup &amp; Bin</th>
                    <th>Scheduled</th>
                    <th>Status</th>
                    <th>Waste Handoff</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pickups.map((pickup) => (
                    <tr key={pickup.id}>
                      <td>
                        <div>
                          <strong>
                            #{pickup.id} — {pickup.binName}
                          </strong>
                        </div>
                        <div className="muted">{pickup.binAddress}</div>
                        <div className="muted">
                          Fill: {pickup.binFillLevelPercent}%
                          {pickup.notes ? ` • ${pickup.notes}` : ''}
                        </div>
                      </td>
                      <td>
                        <div>{new Date(pickup.scheduledAt).toLocaleString()}</div>
                        {pickup.completedAt && (
                          <div className="muted">
                            Done: {new Date(pickup.completedAt).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge badge-${pickup.status}`}>
                          {pickup.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td>
                        {pickup.handoff ? (
                          <div>
                            <span
                              className={`badge ${pickup.handoff.confirmed ? 'badge-success' : 'badge-warning'}`}
                            >
                              <CheckCircle2 size={12} />
                              {pickup.handoff.confirmed
                                ? 'Confirmed'
                                : 'Pending'}
                            </span>
                            <div className="muted" style={{ marginTop: 4 }}>
                              {pickup.handoff.receivingFacility} •{' '}
                              {pickup.handoff.quantity} {pickup.handoff.unit}{' '}
                              ({pickup.handoff.materialType.replace(/_/g, ' ')})
                            </div>
                          </div>
                        ) : (
                          <span className="badge badge-neutral">
                            Not recorded
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {pickup.status === 'scheduled' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                void updatePickupStatus(pickup.id, 'in_progress')
                              }
                            >
                              Start
                            </button>
                          )}
                          {(pickup.status === 'scheduled' ||
                            pickup.status === 'in_progress') && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() =>
                                  void updatePickupStatus(pickup.id, 'completed')
                                }
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                onClick={() =>
                                  void updatePickupStatus(pickup.id, 'missed')
                                }
                              >
                                Missed
                              </button>
                            </>
                          )}
                          {pickup.status !== 'missed' &&
                            pickup.status !== 'cancelled' && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setHandoffPickup(pickup)}
                              >
                                <ClipboardCheck size={14} />
                                {pickup.handoff ? 'Edit Handoff' : 'Record Handoff'}
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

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
      )}

      {tab === 'bins' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Trash2 size={18} />
              Bins Overview ({bins.length})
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
                  <th>Capacity</th>
                </tr>
              </thead>
              <tbody>
                {bins.map((bin) => (
                  <tr key={bin.id}>
                    <td>
                      <strong>{bin.name}</strong>
                      <div className="muted">{bin.address}</div>
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div>{bin.fillLevelPercent}%</div>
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
                        <span
                          className="badge badge-warning"
                          style={{ marginLeft: 6 }}
                        >
                          Pickup needed
                        </span>
                      )}
                    </td>
                    <td>
                      {bin.capacityLiters} L ({bin.estimatedRemainingLiters} L free)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FileText size={18} />
              Field Reports
            </h2>
          </div>
          <div className="filter-bar">
            <div className="filter-field">
              <label htmlFor="col-rep-search">Search</label>
              <input
                id="col-rep-search"
                className="input"
                placeholder="Search reports..."
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="col-rep-pri">Priority</label>
              <select
                id="col-rep-pri"
                className="select"
                value={reportPriority}
                onChange={(e) =>
                  setReportPriority(e.target.value as ReportPriority | '')
                }
              >
                <option value="">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="filter-field">
              <label htmlFor="col-rep-st">Status</label>
              <select
                id="col-rep-st"
                className="select"
                value={reportStatus}
                onChange={(e) =>
                  setReportStatus(e.target.value as ReportStatus | '')
                }
              >
                <option value="">All statuses</option>
                <option value="new">New</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="alert-list">
            {reports.map((report) => (
              <div key={report.id} className="alert-row">
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <strong>#{report.id}</strong>
                    <span style={{ fontWeight: 600 }}>
                      {report.issueType.replace(/_/g, ' ')}
                    </span>
                    <span className={`badge badge-${report.priority}`}>
                      {report.priority}
                    </span>
                    <span className={`badge badge-${report.status}`}>
                      {report.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div style={{ marginTop: 4 }}>{report.description}</div>
                  <div className="muted">
                    {report.location} • {new Date(report.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
            {reports.length === 0 && (
              <div className="empty-state">No reports match your filters.</div>
            )}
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
          }}
        />
      )}
    </div>
  );
}
