import { useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';

const PARTICLE_PALETTES = {
  snow: ['#FFFFFF', '#E0F2FE', '#FDE68A', '#FFFFFF'],
  confetti: ['#F5C451', '#38BDF8', '#F472B6', '#FFFFFF', '#A78BFA'],
  embers: ['#F59E0B', '#FDE047', '#FB923C', '#FEF3C7'],
  colors: ['#EC4899', '#22D3EE', '#A855F7', '#FACC15', '#FB7185'],
  kites: ['#38BDF8', '#FDE047', '#34D399', '#FB923C'],
  tricolor: ['#FF9933', '#FFFFFF', '#138808'],
  petals: ['#F472B6', '#FBBF24', '#C084FC', '#FDE68A'],
};

function createParticle(width, height, mode, randomY = false) {
  const rising = mode === 'embers' || mode === 'kites';
  const palette = PARTICLE_PALETTES[mode] || PARTICLE_PALETTES.snow;
  const color = palette[Math.floor(Math.random() * palette.length)];
  const isSnow = mode === 'snow';
  const size = isSnow
    ? 2.2 + Math.random() * 4.2
    : mode === 'confetti' || mode === 'tricolor'
      ? 4 + Math.random() * 5
      : 3 + Math.random() * 5;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : rising ? height + 12 : -12,
    size,
    speedY: rising
      ? -(0.4 + Math.random() * 0.9)
      : isSnow
        ? 0.6 + Math.random() * 1.15
        : 0.7 + Math.random() * 1.2,
    driftX: (Math.random() - 0.5) * 0.55,
    swayAmp: 0.35 + Math.random() * 0.75,
    swayPhase: Math.random() * Math.PI * 2,
    opacity: isSnow ? 0.38 + Math.random() * 0.44 : 0.25 + Math.random() * 0.35,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.035,
    color,
    isStar: isSnow && Math.random() > 0.72,
  };
}

function drawSnowflake(ctx, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * size * 1.35, Math.sin(angle) * size * 1.35);
  }
  ctx.stroke();
}

export function FestivalAmbience() {
  const { activeFestival, ambienceEnabled } = useStore();
  const canvasRef = useRef(null);
  const mode = activeFestival.ambience;

  useEffect(() => {
    if (!ambienceEnabled || !mode || mode === 'none') return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    const count = width < 640 ? 18 : 38;
    const particles = Array.from({ length: count }, () =>
      createParticle(width, height, mode, true)
    );

    const rising = mode === 'embers' || mode === 'kites';
    let tick = 0;

    function render() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        tick += 0.015;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y += p.speedY;
          p.x += p.driftX + Math.sin(tick + p.swayPhase) * p.swayAmp;
          p.rotation += p.spin;

          if ((!rising && p.y > height + 16) || (rising && p.y < -16)) {
            particles[i] = createParticle(width, height, mode, false);
            continue;
          }
          if (p.x > width + 16) p.x = -12;
          if (p.x < -16) p.x = width + 12;

          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);

          if (mode === 'snow') {
            if (p.isStar) {
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 1.2;
              drawSnowflake(ctx, p.size);
            } else {
              ctx.fillStyle = p.color;
              ctx.shadowColor = 'rgba(148, 163, 184, 0.45)';
              ctx.shadowBlur = 4;
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (mode === 'confetti' || mode === 'tricolor') {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.48);
          } else if (mode === 'kites') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.85, 0);
            ctx.lineTo(0, p.size);
            ctx.lineTo(-p.size * 0.85, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }
      rafId = window.requestAnimationFrame(render);
    }

    rafId = window.requestAnimationFrame(render);
    window.addEventListener('resize', resize);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [ambienceEnabled, mode]);

  if (!ambienceEnabled || !mode || mode === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-ambience={mode}
      className="fixed inset-0 z-30 pointer-events-none"
    />
  );
}
