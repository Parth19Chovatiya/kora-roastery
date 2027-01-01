import { useEffect, useRef } from 'react';

interface Petal {
  x: number;
  y: number;
  s: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  ph: number;
  f: number;
}

export function PetalsCanvas({
  countDesktop,
  countMobile,
  className = '',
}: {
  countDesktop: number;
  countMobile: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let active = true;
    let rafId = 0;
    let lastTime = performance.now();
    let petals: Petal[] = [];

    const spawn = (randomY: boolean): Petal => ({
      x: Math.random() * width * 1.2 - width * 0.1,
      y: randomY ? Math.random() * height : -20 - Math.random() * height * 0.3,
      s: 6 + Math.random() * 7,
      vx: 14 + Math.random() * 22,
      vy: 26 + Math.random() * 30,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 2.2,
      ph: Math.random() * Math.PI * 2,
      f: 0.6 + Math.random() * 0.9,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = window.innerWidth < 760 ? countMobile : countDesktop;
      petals = Array.from({ length: count }, () => spawn(true));
    };

    resize();
    window.addEventListener('resize', resize);

    const observer = new IntersectionObserver(
      (entries) => {
        active = entries.some((entry) => entry.isIntersecting);
        if (active) {
          lastTime = performance.now();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (active) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < petals.length; i += 1) {
          const p = petals[i]!;
          p.ph += dt * p.f * 2;
          p.x += (p.vx + Math.sin(p.ph) * 18) * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;

          if (p.y > height + 20 || p.x > width + 30) {
            petals[i] = spawn(false);
            continue;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.ph)));
          const s = p.s;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.quadraticCurveTo(-0.2 * s, -0.75 * s, s, -0.12 * s);
          ctx.lineTo(0.72 * s, 0);
          ctx.lineTo(s, 0.12 * s);
          ctx.quadraticCurveTo(-0.2 * s, 0.75 * s, -s, 0);
          ctx.closePath();

          const grad = ctx.createLinearGradient(-s, -s * 0.5, s, s * 0.5);
          grad.addColorStop(0, 'rgba(247, 232, 198, 0.90)'); // warm mogra ivory
          grad.addColorStop(1, 'rgba(218, 174, 92, 0.82)');  // roasted antique gold
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [countDesktop, countMobile]);

  return <canvas ref={ref} className={`k-petals ${className}`.trim()} aria-hidden="true" />;
}
