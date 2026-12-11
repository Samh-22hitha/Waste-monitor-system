import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Trash2, Upload, VideoOff } from 'lucide-react';

interface CameraCaptureProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  label?: string;
}

function compressImageToDataUrl(
  source: HTMLVideoElement | HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
): string {
  const maxWidth = 720;
  const scale = srcWidth > maxWidth ? maxWidth / srcWidth : 1;
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.75);
}

export function CameraCapture({
  value,
  onChange,
  label = 'Photo Evidence (Camera)',
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  async function handleOpenCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera API is unavailable in this browser. Use Upload Photo instead.',
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera access denied or unavailable: ${err.message}`
          : 'Camera access denied or unavailable.',
      );
    }
  }

  function handleSnapPhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera stream is not ready yet.');
      return;
    }

    try {
      const dataUrl = compressImageToDataUrl(
        video,
        video.videoWidth,
        video.videoHeight,
      );
      onChange(dataUrl);
      stopStream();
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Failed to capture photo.',
      );
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setCameraError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          onChange(compressImageToDataUrl(img, img.width, img.height));
          stopStream();
        } catch (err) {
          setCameraError(
            err instanceof Error ? err.message : 'Failed to process image.',
          );
        }
      };
      img.onerror = () => setCameraError('Invalid image file selected.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  return (
    <div className="field">
      <label>{label}</label>

      <div className="row-actions" style={{ marginBottom: 8 }}>
        {!cameraOpen ? (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void handleOpenCamera()}
          >
            <Camera size={14} />
            {value ? 'Retake with Camera' : 'Open Camera'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleSnapPhoto}
            >
              <Camera size={14} />
              Capture Photo
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={stopStream}
            >
              <VideoOff size={14} />
              Close Camera
            </button>
          </>
        )}

        <label
          className="btn btn-sm"
          style={{ cursor: 'pointer', margin: 0, color: 'var(--text)' }}
        >
          <Upload size={14} />
          Upload / Device Camera
          <input
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </label>

        {value && (
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => onChange(null)}
          >
            <Trash2 size={14} />
            Remove
          </button>
        )}
      </div>

      {cameraError && (
        <div className="error-banner" style={{ marginBottom: 8 }}>
          {cameraError}
        </div>
      )}

      {cameraOpen && (
        <div
          style={{
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            background: '#000',
            marginBottom: 8,
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: '100%', maxHeight: 260, display: 'block', objectFit: 'cover' }}
          />
        </div>
      )}

      {value && !cameraOpen && (
        <div
          style={{
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            background: 'var(--surface-subtle)',
          }}
        >
          <img
            src={value}
            alt="Captured waste issue preview"
            style={{
              width: '100%',
              maxHeight: 220,
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      )}
    </div>
  );
}
