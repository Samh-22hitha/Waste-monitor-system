import { useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardCheck, X } from 'lucide-react';
import { api } from '../api';
import type { PickupItem } from '../types';
import { CameraCapture } from './CameraCapture';

interface HandoffModalProps {
  pickup: PickupItem;
  onClose: () => void;
  onSaved: (updated: PickupItem) => void;
}

const MATERIAL_OPTIONS = [
  'mixed_recyclables',
  'general_waste',
  'organic',
  'plastic',
  'paper',
  'metal',
  'glass',
  'ewaste',
  'hazardous',
];

function toLocalDateTimeInput(iso?: string | null) {
  const date = iso ? new Date(iso) : new Date();
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function HandoffModal({ pickup, onClose, onSaved }: HandoffModalProps) {
  const existing = pickup.handoff;
  const [receivingFacility, setReceivingFacility] = useState(
    existing?.receivingFacility ?? '',
  );
  const [materialType, setMaterialType] = useState(
    existing?.materialType ?? 'mixed_recyclables',
  );
  const [quantity, setQuantity] = useState(
    existing ? String(existing.quantity) : '',
  );
  const [unit, setUnit] = useState<'kg' | 'tons' | 'liters'>(
    existing?.unit ?? 'kg',
  );
  const [handoffAt, setHandoffAt] = useState(
    toLocalDateTimeInput(existing?.handoffAt),
  );
  const [confirmed, setConfirmed] = useState(existing?.confirmed ?? true);
  const [confirmationReference, setConfirmationReference] = useState(
    existing?.confirmationReference ?? '',
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(
    existing?.photoDataUrl ?? null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedQuantity = Number(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError('Quantity must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await api.recordHandoff(pickup.id, {
        receivingFacility: receivingFacility.trim(),
        materialType: materialType.trim(),
        quantity: parsedQuantity,
        unit,
        handoffAt: new Date(handoffAt).toISOString(),
        confirmed,
        confirmationReference: confirmationReference.trim() || undefined,
        notes: notes.trim() || undefined,
        photoDataUrl: photoDataUrl ?? undefined,
      });
      onSaved(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save waste handoff',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="card-header">
          <h3 className="card-title">
            <ClipboardCheck size={18} />
            Verified Waste Handoff — Pickup #{pickup.id}
          </h3>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          Bin: <strong>{pickup.binName}</strong> ({pickup.binAddress})
        </p>

        {existing && (
          <div
            className={existing.confirmed ? 'success-banner' : 'error-banner'}
            style={{
              background: existing.confirmed ? undefined : 'var(--warning-soft)',
              color: existing.confirmed ? undefined : 'var(--warning)',
              borderColor: existing.confirmed ? undefined : '#fde68a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={16} />
              <strong>
                {existing.confirmed
                  ? 'Handoff Verified'
                  : 'Handoff Recorded (Pending Confirmation)'}
              </strong>
            </div>
            {existing.recordedByEmail && (
              <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                Recorded by {existing.recordedByEmail}
                {existing.confirmedByEmail && existing.confirmedAt
                  ? ` • Confirmed by ${existing.confirmedByEmail} at ${new Date(existing.confirmedAt).toLocaleString()}`
                  : ''}
              </div>
            )}
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="handoff-facility">Receiving Facility</label>
            <input
              id="handoff-facility"
              className="input"
              required
              placeholder="e.g. GreenCycle Material Recovery Facility"
              value={receivingFacility}
              onChange={(e) => setReceivingFacility(e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="handoff-material">Material Type</label>
              <select
                id="handoff-material"
                className="select"
                value={
                  MATERIAL_OPTIONS.includes(materialType)
                    ? materialType
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setMaterialType(e.target.value);
                  }
                }}
              >
                {MATERIAL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="handoff-time">Handoff Time</label>
              <input
                id="handoff-time"
                type="datetime-local"
                className="input"
                required
                value={handoffAt}
                onChange={(e) => setHandoffAt(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="handoff-qty">Quantity</label>
              <input
                id="handoff-qty"
                type="number"
                step="0.01"
                min="0.01"
                className="input"
                required
                placeholder="e.g. 180.5"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="handoff-unit">Unit</label>
              <select
                id="handoff-unit"
                className="select"
                value={unit}
                onChange={(e) =>
                  setUnit(e.target.value as 'kg' | 'tons' | 'liters')
                }
              >
                <option value="kg">kg</option>
                <option value="tons">tons</option>
                <option value="liters">liters</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="handoff-ref">
              Facility Confirmation Reference / Manifest ID
            </label>
            <input
              id="handoff-ref"
              className="input"
              placeholder="e.g. MRF-2026-0412"
              value={confirmationReference}
              onChange={(e) => setConfirmationReference(e.target.value)}
            />
          </div>

          <div className="field">
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                color: 'var(--text)',
              }}
            >
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              Receiving facility confirmed &amp; verified this handoff
            </label>
          </div>

          <div className="field">
            <label htmlFor="handoff-notes">Notes (optional)</label>
            <textarea
              id="handoff-notes"
              className="textarea"
              rows={2}
              placeholder="Weighbridge ticket details, contamination checks, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <CameraCapture
            value={photoDataUrl}
            onChange={setPhotoDataUrl}
            label="Handoff / Weighbridge Photo (Camera)"
          />

          <div
            className="row-actions"
            style={{ justifyContent: 'flex-end', marginTop: 16 }}
          >
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : 'Save Waste Handoff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
