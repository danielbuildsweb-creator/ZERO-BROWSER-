import React, { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  depth: number;
  colorKind: 'gold' | 'soft-gold' | 'white';
  glow: boolean;
}

/**
 * Lightweight, iPhone-optimized cosmic stardust canvas rendered behind all UI.
 * Pauses automatically when the tab/app is hidden and respects prefers-reduced-motion.
 */
export const StardustCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pre-render tiny glow sprites once so per-frame drawing has zero shadowBlur cost
    const createGlowSprite = (r: number, g: number, b: number) => {
      const sprite = document.createElement('canvas');
      sprite.width = 24;
      sprite.height = 24;
      const sctx = sprite.getContext('2d');
      if (sctx) {
        const grad = sctx.createRadialGradient(12, 12, 0.5, 12, 12, 12);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`);
        grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.35)`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 24, 24);
      }
      return sprite;
    };

    const goldGlowSprite = createGlowSprite(214, 168, 92);
    const whiteGlowSprite = createGlowSprite(245, 245, 245);

    const computeParticleCount = (w: number, h: number) => {
      const area = w * h;
      // ~170 on compact iPhone, up to ~280 on desktop without hurting battery
      return Math.max(150, Math.min(280, Math.round(area / 4500)));
    };

    let particles: Particle[] = [];

    const seedParticles = () => {
      const count = computeParticleCount(width, height);
      particles = Array.from({ length: count }, () => {
        const depthRoll = Math.random();
        const depth = depthRoll < 0.5 ? 0.45 : depthRoll < 0.85 ? 0.8 : 1.2;
        const colorRoll = Math.random();
        const colorKind: Particle['colorKind'] =
          colorRoll < 0.34 ? 'gold' : colorRoll < 0.52 ? 'soft-gold' : 'white';
        const glow = Math.random() < 0.085;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.14 * depth,
          vy: (-0.06 - Math.random() * 0.14) * depth,
          radius: (0.55 + Math.random() * 1.15) * (depth > 1 ? 1.15 : 0.9),
          alpha: 0.18 + Math.random() * 0.52,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.006 + Math.random() * 0.014,
          depth,
          colorKind,
          glow,
        };
      });
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    };

    let parallaxX = 0;
    let parallaxY = 0;
    let targetParallaxX = 0;
    let targetParallaxY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetParallaxX = ((e.clientX / Math.max(1, width)) - 0.5) * 14;
      targetParallaxY = ((e.clientY / Math.max(1, height)) - 0.5) * 10;
    };

    const handleScroll = () => {
      targetParallaxY = (window.scrollY || 0) * -0.04;
    };

    const drawFrame = (stepMotion: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (stepMotion) {
        parallaxX += (targetParallaxX - parallaxX) * 0.04;
        parallaxY += (targetParallaxY - parallaxY) * 0.04;
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (stepMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.twinklePhase += p.twinkleSpeed;

          if (p.y < -8) {
            p.y = height + 8;
            p.x = Math.random() * width;
          } else if (p.y > height + 8) {
            p.y = -8;
          }
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
        }

        const px = p.x + parallaxX * p.depth;
        const py = p.y + parallaxY * p.depth;
        const twinkle = 0.72 + Math.sin(p.twinklePhase) * 0.28;
        const opacity = Math.max(0.08, Math.min(0.9, p.alpha * twinkle));

        if (p.glow) {
          const sprite = p.colorKind === 'white' ? whiteGlowSprite : goldGlowSprite;
          const drawSize = p.radius * 8.5;
          ctx.globalAlpha = opacity * 0.75;
          ctx.drawImage(sprite, px - drawSize / 2, py - drawSize / 2, drawSize, drawSize);
          ctx.globalAlpha = 1;
        }

        if (p.colorKind === 'gold') {
          ctx.fillStyle = `rgba(214, 168, 92, ${opacity})`;
        } else if (p.colorKind === 'soft-gold') {
          ctx.fillStyle = `rgba(240, 213, 160, ${opacity})`;
        } else {
          ctx.fillStyle = `rgba(245, 245, 245, ${opacity * 0.85})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();

    let rafId = 0;
    let lastTime = 0;
    const frameInterval = 1000 / 45; // Smooth 45fps cap preserves iPhone battery

    const tick = (now: number) => {
      if (document.hidden || reducedMotion) {
        rafId = 0;
        return;
      }
      if (now - lastTime >= frameInterval) {
        lastTime = now;
        drawFrame(true);
      }
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion) {
        drawFrame(false);
        setIsPaused(true);
        return;
      }
      if (!document.hidden && !rafId) {
        setIsPaused(false);
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setIsPaused(true);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopLoop();
        drawFrame(false);
      } else {
        startLoop();
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery.addEventListener('change', handleMotionChange);

    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="stardust-canvas"
      data-paused={isPaused ? 'true' : 'false'}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
};
