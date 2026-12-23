"use client";

import type { CSSProperties } from "react";

interface SnowParticle {
  id: number;
  left: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  blur: number;
  swayA: number;
  swayB: number;
  swayC: number;
  swayD: number;
}

// Deterministic PRNG so SSR and client render identical flakes (zero hydration mismatch)
function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildParticles(count: number, seed: number): SnowParticle[] {
  const rand = createSeededRandom(seed);
  const particles: SnowParticle[] = [];

  for (let i = 0; i < count; i++) {
    const roll = rand();
    // 3 parallax depth tiers matching MacIndex hero snowfall
    let size: number;
    let opacity: number;
    let duration: number;
    let blur: number;
    let swayAmp: number;

    if (roll < 0.2) {
      // Foreground bokeh flakes (20%)
      size = 8 + rand() * 5;
      opacity = 0.45 + rand() * 0.35;
      duration = 7 + rand() * 3.5;
      blur = 1.2;
      swayAmp = 24;
    } else if (roll < 0.6) {
      // Midground crisp flakes (40%)
      size = 4 + rand() * 3.2;
      opacity = 0.5 + rand() * 0.38;
      duration = 10.5 + rand() * 4.5;
      blur = 0.3;
      swayAmp = 17;
    } else {
      // Background soft flakes (40%)
      size = 2.2 + rand() * 2;
      opacity = 0.3 + rand() * 0.35;
      duration = 15 + rand() * 7;
      blur = 0;
      swayAmp = 11;
    }

    particles.push({
      id: i,
      left: rand() * 100,
      size,
      opacity,
      duration,
      delay: -rand() * duration,
      blur,
      swayA: (rand() * 2 - 1) * swayAmp,
      swayB: (rand() * 2 - 1) * swayAmp,
      swayC: (rand() * 2 - 1) * swayAmp,
      swayD: (rand() * 2 - 1) * swayAmp,
    });
  }

  return particles;
}

const SNOW_PARTICLES = buildParticles(64, 20261225);

export function HeroSnowfall() {
  return (
    <div
      aria-hidden="true"
      className="hero-snow-container pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {SNOW_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="hero-snow-flake absolute top-0 rounded-full"
          style={
            {
              left: `${p.left.toFixed(2)}%`,
              width: `${p.size.toFixed(1)}px`,
              height: `${p.size.toFixed(1)}px`,
              opacity: p.opacity.toFixed(2),
              filter: p.blur > 0 ? `blur(${p.blur}px)` : undefined,
              animationDuration: `${p.duration.toFixed(2)}s`,
              animationDelay: `${p.delay.toFixed(2)}s`,
              "--sway-a": `${p.swayA.toFixed(1)}px`,
              "--sway-b": `${p.swayB.toFixed(1)}px`,
              "--sway-c": `${p.swayC.toFixed(1)}px`,
              "--sway-d": `${p.swayD.toFixed(1)}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
