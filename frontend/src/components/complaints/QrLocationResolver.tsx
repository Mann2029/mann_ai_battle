import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Check, MapPin, QrCode, Upload, X } from 'lucide-react';
import type { CampusLocation } from '../../types/api';
import { resolveQrLocation } from '../../services/upgradeService';
import { listCampusLocations } from '../../services/campusService';
import { apiErrorMessage } from '../../utils/errors';
import { Button } from '../ui/Button';
import { useTranslation } from 'react-i18next';

export function QrLocationResolver({
  onResolved,
}: {
  onResolved: (location: CampusLocation) => void;
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'camera' | 'upload' | 'manual'>('camera');
  const [scanning, setScanning] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifiedLoc, setVerifiedLoc] = useState<CampusLocation | null>(null);
  const [locations, setLocations] = useState<CampusLocation[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  function stopCamera() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (mode === 'manual' && locations.length === 0) {
      listCampusLocations(1)
        .then((res) => setLocations(res.items.filter((loc) => loc.verified)))
        .catch(() => {});
    }
    if (mode !== 'camera') stopCamera();
  }, [mode, locations.length]);

  async function verifyToken(rawToken: string) {
    const cleaned = rawToken.trim();
    if (!cleaned) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const loc = await resolveQrLocation(cleaned);
      setVerifiedLoc(loc);
      setStatusMsg(`Verified: ${loc.name} (${loc.building})`);
      onResolved(loc);
      stopCamera();
    } catch (err) {
      setVerifiedLoc(null);
      setErrorMsg(apiErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    setErrorMsg('');
    setStatusMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Camera is unavailable in this browser. Upload a QR image or choose a location manually.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
          tickScan();
        }
      });
    } catch {
      setErrorMsg('Camera permission denied or unavailable. Please upload a QR image or select manually.');
      stopCamera();
    }
  }

  function tickScan() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          void verifyToken(code.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tickScan);
  }

  async function handleQrImage(file: File | undefined) {
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('QR image must be 5 MB or smaller.');
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (!code?.data) {
        setErrorMsg('No valid QR code found in the uploaded image.');
        return;
      }
      await verifyToken(code.data);
    } catch {
      setErrorMsg('Could not decode the uploaded QR image.');
    }
  }

  return (
    <div className="panel">
      <div className="detail-card-head">
        <span><QrCode size={18} /> QR Smart Location Resolver</span>
        <span className="analysis-label">Backend verified</span>
      </div>

      <div className="module-mode-tabs">
        <button type="button" className={mode === 'camera' ? 'is-active' : ''} onClick={() => setMode('camera')}>
          Camera
        </button>
        <button type="button" className={mode === 'upload' ? 'is-active' : ''} onClick={() => setMode('upload')}>
          Upload QR Image
        </button>
        <button type="button" className={mode === 'manual' ? 'is-active' : ''} onClick={() => setMode('manual')}>
          Verified List / Token
        </button>
      </div>

      {mode === 'camera' && (
        <div className="qr-scanner-box">
          {!scanning ? (
            <>
              <Camera size={32} />
              <strong>Scan campus location QR label</strong>
              <span>Camera access is requested only when you click Start Scanner.</span>
              <Button type="button" onClick={() => void startCamera()} disabled={busy}>
                Start scanner
              </Button>
            </>
          ) : (
            <div className="w-full grid gap-3 place-items-center">
              <video ref={videoRef} className="w-full max-w-sm rounded-xl border border-blue-200" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />
              <Button type="button" variant="secondary" onClick={stopCamera}>
                <X size={15} /> Stop camera
              </Button>
            </div>
          )}
        </div>
      )}

      {mode === 'upload' && (
        <label className="qr-upload-box cursor-pointer">
          <Upload size={26} />
          <strong>Upload a QR image</strong>
          <span>PNG, JPG or WEBP · max 5 MB</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleQrImage(e.target.files?.[0])}
          />
        </label>
      )}

      {mode === 'manual' && (
        <div className="form-stack">
          <label className="field">
            <span>Select a verified campus location</span>
            <select
              defaultValue=""
              onChange={(e) => {
                const chosen = locations.find((l) => String(l.id) === e.target.value);
                if (chosen) {
                  setVerifiedLoc(chosen);
                  setStatusMsg(`Selected: ${chosen.name} (${chosen.building})`);
                  onResolved(chosen);
                }
              }}
            >
              <option value="">Choose a verified location…</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} · {loc.building} ({loc.kind})
                </option>
              ))}
            </select>
          </label>
          <div className="inline-actions">
            <input
              type="text"
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Or paste QR token…"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
            />
            <Button type="button" variant="secondary" disabled={busy || !tokenInput.trim()} onClick={() => void verifyToken(tokenInput)}>
              {busy ? 'Verifying…' : 'Verify token'}
            </Button>
          </div>
        </div>
      )}

      {verifiedLoc && (
        <div className="verified-location mt-3">
          <span className="verified-location__icon"><Check size={18} /></span>
          <div>
            <strong>{verifiedLoc.name}</strong>
            <span><MapPin size={13} className="inline mr-1" />{verifiedLoc.building} · {verifiedLoc.kind}</span>
            <small>{statusMsg}</small>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="alert mt-3" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
