import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

/**
 * Unstyled structural QR canvas renderer.
 * Renders the raw scannable matrix for a member payload string.
 */
export function QrCanvas({ value, size = 180 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(canvas, value, { width: size, margin: 1 }, () => {
      // No-op callback keeps rendering silent on unmounted refs.
    });
  }, [value, size]);

  return <canvas ref={canvasRef} width={size} height={size} aria-label="Member QR Bean Pass" />;
}
