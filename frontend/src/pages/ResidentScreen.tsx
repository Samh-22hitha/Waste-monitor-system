import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  FileText,
  LocateFixed,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { api } from '../api';
import { CameraCapture } from '../components/CameraCapture';
import type {
  ReportItem,
  ReportPriority,
  ReportStatus,
} from '../types';
import { getLiveLocation } from '../utils/geolocation';

const ISSUE_TYPES = [
  'overflow',
  'missed_pickup',
  'damaged_bin',
  'illegal_dumping',
  'odor_hazard',
  'other',
];

export function ResidentScreen() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Submit form state
  const [issueType, setIssueType] = useState('overflow');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [locating, setLocating] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [priority, setPriority] = useState<ReportPriority>('medium');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filter state
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState<ReportPriority | ''>('');
  const [filterStatus, setFilterStatus] = useState<ReportStatus | ''>('');
  const [filterDate, setFilterDate] = useState('');
  const [filterLocation, setFilterLocation] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listReports({
        page,
        limit: 10,
        priority: filterPriority,
        status: filterStatus,
        date: filterDate,
        location: filterLocation.trim() || undefined,
        search: search.trim() || undefined,
      });
      setReports(res.data);
      setTotal(res.meta.total);
      setTotalPages(Math.max(1, res.meta.totalPages));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load your reports',
      );
    } finally {
      setLoading(false);
    }
  }, [page, filterPriority, filterStatus, filterDate, filterLocation, search]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  async function handleUseLiveLocation() {
    setError(null);
    setLocating(true);
    try {
      const loc = await getLiveLocation();
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      setLocation(loc.label);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to get live location',
      );
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const created = await api.createReport({
        issueType,
        location: location.trim(),
        latitude,
        longitude,
        photoDataUrl: photoDataUrl ?? undefined,
        priority,
        description: description.trim(),
      });
      setLocation('');
      setLatitude(undefined);
      setLongitude(undefined);
      setPhotoDataUrl(null);
      setDescription('');
      setPriority('medium');
      setSuccess(`Report #${created.id} submitted with ${created.priority} priority.`);
      setPage(1);
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <PlusCircle size={18} />
            Submit Waste Issue Report
          </h2>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {success && <div className="success-banner">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="res-issue">Issue Type</label>
            <select
              id="res-issue"
              className="select"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <label htmlFor="res-location">Location / Live GPS</label>
              <button
                type="button"
                className="btn btn-sm"
                disabled={locating}
                onClick={() => void handleUseLiveLocation()}
              >
                <LocateFixed size={14} />
                {locating ? 'Locating...' : 'Use Live Location'}
              </button>
            </div>
            <input
              id="res-location"
              className="input"
              required
              placeholder="Click 'Use Live Location' or enter street/landmark"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            {latitude !== undefined && longitude !== undefined && (
              <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} />
                Live GPS captured: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </div>
            )}
          </div>

          <CameraCapture
            value={photoDataUrl}
            onChange={setPhotoDataUrl}
            label="Photo Evidence (Camera Access)"
          />

          <div className="field">
            <label htmlFor="res-priority">Urgency / Priority</label>
            <select
              id="res-priority"
              className="select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ReportPriority)}
            >
              <option value="low">Low — minor issue, no immediate hazard</option>
              <option value="medium">Medium — needs scheduled attention</option>
              <option value="high">High — urgent overflow or safety hazard</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="res-desc">Description</label>
            <textarea
              id="res-desc"
              className="textarea"
              rows={4}
              required
              placeholder="Describe the issue and any nearby landmarks..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%' }}
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <FileText size={18} />
            My Reports ({total})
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
            <label htmlFor="res-search">Search</label>
            <input
              id="res-search"
              className="input"
              placeholder="Search description, type..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="res-f-priority">Priority</label>
            <select
              id="res-f-priority"
              className="select"
              value={filterPriority}
              onChange={(e) => {
                setFilterPriority(e.target.value as ReportPriority | '');
                setPage(1);
              }}
            >
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="res-f-status">Status</label>
            <select
              id="res-f-status"
              className="select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value as ReportStatus | '');
                setPage(1);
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
            <label htmlFor="res-f-date">Date</label>
            <input
              id="res-f-date"
              type="date"
              className="input"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="res-f-loc">Location</label>
            <input
              id="res-f-loc"
              className="input"
              placeholder="Filter location"
              value={filterLocation}
              onChange={(e) => {
                setFilterLocation(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading your reports...</div>
        ) : reports.length === 0 ? (
          <div className="empty-state">
            <Search size={24} style={{ opacity: 0.5, marginBottom: 6 }} />
            <div>No reports found. Submit a report on the left to track it here.</div>
          </div>
        ) : (
          <div className="alert-list">
            {reports.map((report) => (
              <div key={report.id} className="alert-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <strong>#{report.id}</strong>
                    <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                      {report.issueType.replace(/_/g, ' ')}
                    </span>
                    <span className={`badge badge-${report.priority}`}>
                      {report.priority} priority
                    </span>
                    <span className={`badge badge-${report.status}`}>
                      {report.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                    {report.description}
                  </div>
                  <div className="muted">
                    Location: {report.location}
                    {report.latitude !== null && report.longitude !== null
                      ? ` (${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)})`
                      : ''}{' '}
                    • Submitted {new Date(report.createdAt).toLocaleString()}
                  </div>
                  {report.photoDataUrl && (
                    <img
                      src={report.photoDataUrl}
                      alt={`Report ${report.id} evidence`}
                      style={{
                        marginTop: 8,
                        maxWidth: 220,
                        maxHeight: 140,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pagination">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
