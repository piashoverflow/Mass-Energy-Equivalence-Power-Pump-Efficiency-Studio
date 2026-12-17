import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Zap, RotateCw } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ProgressiveSlider } from './ProgressiveSlider';
import {
  formatCompactCount,
  formatEnergyAuto,
  formatNumber,
  formatSciParts,
} from '../utils/formatters';

interface Module1Props {
  t: Translations;
  resetSignal: number;
}

type MassUnit = 'mg' | 'g';
type FissionPhase = 'idle' | 'approach' | 'compound' | 'fission';

const C_LIGHT = 3.0e8; // m/s
const C_SQ = 9.0e16; // m^2/s^2
const COAL_J_PER_KG = 3.0e7; // 30 MJ/kg bituminous coal
const HOUSEHOLD_KWH_MONTH = 300; // 300 kWh / month
const J_PER_KWH = 3.6e6;

interface NucleonOffset {
  dx: number;
  dy: number;
  isProton: boolean;
  seed: number;
}

function buildCluster(count: number, maxR: number, seedOffset: number): NucleonOffset[] {
  const pts: NucleonOffset[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const r = maxR * Math.sqrt((i + 0.5) / count);
    const theta = i * goldenAngle + seedOffset;
    pts.push({
      dx: Math.cos(theta) * r,
      dy: Math.sin(theta) * r,
      isProton: i % 5 === 0 || i % 5 === 2,
      seed: (i * 1.37 + seedOffset) % (Math.PI * 2),
    });
  }
  return pts;
}

const U235_CLUSTER = buildCluster(42, 24, 0.2);
const BA141_CLUSTER = buildCluster(24, 17, 1.1);
const KR92_CLUSTER = buildCluster(16, 13.5, 2.4);

const FAST_NEUTRON_ANGLES = [-0.62, 0.06, 0.68];

export const Module1MassEnergy: React.FC<Module1Props> = ({ t, resetSignal }) => {
  const [unit, setUnit] = useState<MassUnit>('mg');
  const [massValue, setMassValue] = useState<number>(1.0); // 1.0 mg default
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoRepeat, setAutoRepeat] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [phase, setPhase] = useState<FissionPhase>('approach');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Simulation mutable state for smooth 60 FPS loop
  const simRef = useRef({
    time: 0.15, // starts in approach so stage is immediately alive
    duration: 5.2,
    pulseCount: 1,
    energyGlow: 0,
    phase: 'approach' as FissionPhase,
  });

  // Reset when global reset button is pressed
  useEffect(() => {
    if (resetSignal > 0) {
      setUnit('mg');
      setMassValue(1.0);
      setIsPlaying(true);
      setAutoRepeat(true);
      setSimSpeed(1.0);
      simRef.current.time = 0.05;
      simRef.current.phase = 'approach';
      setPhase('approach');
    }
  }, [resetSignal]);

  // Physics calculations
  const massKg = unit === 'mg' ? massValue * 1e-6 : massValue * 1e-3;
  const energyJ = massKg * C_SQ;
  const energyKwh = energyJ / J_PER_KWH;
  const coalKg = energyJ / COAL_J_PER_KG;
  const coalTons = coalKg / 1000;
  const households = energyKwh / HOUSEHOLD_KWH_MONTH;

  const sciMass = formatSciParts(massKg, 2);
  const sciEnergy = formatSciParts(energyJ, 2);
  const autoEnergy = formatEnergyAuto(energyJ);

  const handleUnitChange = (nextUnit: MassUnit) => {
    if (nextUnit === unit) return;
    if (nextUnit === 'g') {
      const converted = Math.min(10, Math.max(0.01, Number((massValue / 1000).toFixed(2))));
      setMassValue(converted < 0.01 ? 0.1 : converted);
    } else {
      const converted = Math.min(100, Math.max(0.1, Number((massValue * 1000).toFixed(1))));
      setMassValue(converted > 100 ? 10 : converted);
    }
    setUnit(nextUnit);
  };

  const triggerPulse = useCallback(() => {
    simRef.current.time = 0.01;
    simRef.current.phase = 'approach';
    simRef.current.pulseCount += 1;
    setPhase('approach');
    setIsPlaying(true);
  }, []);

  const applyPreset = (presetUnit: MassUnit, val: number) => {
    setUnit(presetUnit);
    setMassValue(val);
    triggerPulse();
  };

  // Store latest dynamic params in a ref for canvas animation loop
  const paramsRef = useRef({
    massKg,
    massValue,
    unit,
    energyJ,
    energyKwh,
    coalTons,
    households,
    isPlaying,
    autoRepeat,
    simSpeed,
    t,
  });

  useEffect(() => {
    paramsRef.current = {
      massKg,
      massValue,
      unit,
      energyJ,
      energyKwh,
      coalTons,
      households,
      isPlaying,
      autoRepeat,
      simSpeed,
      t,
    };
  }, [massKg, massValue, unit, energyJ, energyKwh, coalTons, households, isPlaying, autoRepeat, simSpeed, t]);

  // 60 FPS Retina Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = Math.max(320, container.clientWidth);
      height = Math.max(520, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let ambientTime = 0;

    const drawNucleonCluster = (
      cx: number,
      cy: number,
      cluster: NucleonOffset[],
      stretchX: number,
      wobbleAmp: number,
      timeSec: number,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      for (const n of cluster) {
        const jx = Math.sin(timeSec * 14 + n.seed) * wobbleAmp;
        const jy = Math.cos(timeSec * 12 + n.seed * 1.4) * wobbleAmp;
        const x = cx + n.dx * stretchX + jx;
        const y = cy + n.dy / Math.sqrt(Math.max(0.7, stretchX)) + jy;

        ctx.beginPath();
        ctx.arc(x, y, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = n.isProton ? '#0f172a' : '#0284c7';
        ctx.fill();
        ctx.strokeStyle = n.isProton ? '#334155' : '#bae6fd';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Crisp specular highlight
        ctx.beginPath();
        ctx.arc(x - 1.3, y - 1.3, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fill();
      }
      ctx.restore();
    };

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      ambientTime += dt;

      const p = paramsRef.current;
      const sim = simRef.current;

      // Advance fission timeline:
      // 0.0 -> 1.35s: slow neutron approaches U-235
      // 1.35 -> 2.05s: compound U-236 oscillation & necking
      // 2.05 -> 5.2s: fission split, Ba/Kr recoil, 3 fast neutrons, emerald/sky shockwave
      if (p.isPlaying && sim.time > 0) {
        sim.time += dt * p.simSpeed;
        if (sim.time >= sim.duration) {
          if (p.autoRepeat) {
            sim.time = 0.01;
          } else {
            sim.time = 0;
          }
        }
      }

      let nextPhase: FissionPhase = 'idle';
      if (sim.time > 0 && sim.time < 1.35) nextPhase = 'approach';
      else if (sim.time >= 1.35 && sim.time < 2.05) nextPhase = 'compound';
      else if (sim.time >= 2.05) nextPhase = 'fission';

      if (nextPhase !== sim.phase) {
        sim.phase = nextPhase;
        setPhase(nextPhase);
      }

      // Compute shockwave energy intensity (0..1)
      const massIntensity = Math.min(1, Math.max(0.25, (Math.log10(p.massKg) + 7.2) / 5.2));
      if (nextPhase === 'fission') {
        const ft = (sim.time - 2.05) / (sim.duration - 2.05);
        sim.energyGlow = Math.sin(Math.min(1, ft * 2.2) * Math.PI * 0.5) * Math.max(0.2, 1 - ft * 0.6);
      } else {
        sim.energyGlow = Math.max(0, sim.energyGlow - dt * 1.8);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear background with soft sky studio surface
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      const splitY = Math.floor(height * 0.57);

      // ============================================================
      // TOP HALF: INTERACTIVE NUCLEAR FISSION CHAMBER
      // ============================================================
      const topGrad = ctx.createRadialGradient(
        width * 0.48,
        splitY * 0.52,
        10,
        width * 0.48,
        splitY * 0.52,
        Math.max(width, splitY) * 0.72
      );
      topGrad.addColorStop(0, '#f0f9ff');
      topGrad.addColorStop(0.65, '#f8fafc');
      topGrad.addColorStop(1, '#eef6fc');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, width, splitY);

      // Precision blueprint coordinate grid
      ctx.save();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.11)';
      ctx.lineWidth = 1;
      const gridStep = 32;
      for (let gx = 0; gx < width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, splitY);
        ctx.stroke();
      }
      for (let gy = 0; gy < splitY; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Target nucleus center
      const nucX = width * 0.44;
      const nucY = splitY * 0.54;

      // Calibrated concentric containment rings
      for (const r of [48, 92, 138, 185]) {
        if (r < Math.min(width, splitY) * 0.46) {
          ctx.beginPath();
          ctx.arc(nucX, nucY, r, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(2, 132, 199, 0.14)';
          ctx.setLineDash([4, 6]);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();

      // Top chamber header & reaction equation
      ctx.save();
      ctx.font = '700 13px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m1.chamberTitle, 18, 26);

      ctx.font = '600 11.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0369a1';
      ctx.fillText('²³⁵U + ¹n  →  ¹⁴¹Ba + ⁹²Kr + 3 ¹n + E (Δmc²)', 18, 45);

      // Current Phase Label (Top Right)
      const phaseText =
        nextPhase === 'approach'
          ? p.t.m1.phaseApproach
          : nextPhase === 'compound'
          ? p.t.m1.phaseCompound
          : nextPhase === 'fission'
          ? p.t.m1.phaseFission
          : p.t.m1.phaseIdle;

      ctx.font = '600 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = nextPhase === 'fission' ? '#047857' : '#0369a1';
      ctx.fillText(phaseText, width - 18, 26);
      ctx.restore();

      // Draw Fission Physics Animation
      if (nextPhase === 'idle') {
        // Standby U-235
        drawNucleonCluster(nucX, nucY, U235_CLUSTER, 1, 0.8, ambientTime);
        ctx.font = '600 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.uranium, nucX, nucY + 46);
      } else if (nextPhase === 'approach') {
        const u = Math.min(1, sim.time / 1.35);
        const startX = Math.max(36, width * 0.08);
        const neutronX = startX + (nucX - 24 - startX) * u;

        // Neutron trajectory guide
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(startX, nucY);
        ctx.lineTo(neutronX, nucY);
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Velocity arrow ahead of neutron
        ctx.beginPath();
        ctx.moveTo(neutronX + 10, nucY);
        ctx.lineTo(neutronX + 24, nucY);
        ctx.lineTo(neutronX + 19, nucY - 4);
        ctx.moveTo(neutronX + 24, nucY);
        ctx.lineTo(neutronX + 19, nucY + 4);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Slow neutron particle
        const nGrad = ctx.createRadialGradient(neutronX - 2, nucY - 2, 1, neutronX, nucY, 8);
        nGrad.addColorStop(0, '#ffffff');
        nGrad.addColorStop(0.45, '#38bdf8');
        nGrad.addColorStop(1, '#0369a1');
        ctx.beginPath();
        ctx.arc(neutronX, nucY, 7, 0, Math.PI * 2);
        ctx.fillStyle = nGrad;
        ctx.fill();
        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = '600 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0369a1';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.slowNeutron, neutronX, nucY - 16);
        ctx.restore();

        // U-235 target
        drawNucleonCluster(nucX, nucY, U235_CLUSTER, 1, 1.0, ambientTime);
        ctx.font = '600 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.uranium, nucX, nucY + 44);
      } else if (nextPhase === 'compound') {
        const u = Math.min(1, (sim.time - 1.35) / 0.7);
        const stretch = 1 + u * 0.55 + Math.sin(u * Math.PI * 6) * 0.08;
        const wobble = 1.6 + u * 3.4;

        // Instability energy halo
        const haloR = 34 + u * 26;
        const halo = ctx.createRadialGradient(nucX, nucY, 8, nucX, nucY, haloR);
        halo.addColorStop(0, 'rgba(5, 150, 105, 0.35)');
        halo.addColorStop(0.65, 'rgba(14, 165, 233, 0.2)');
        halo.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.beginPath();
        ctx.arc(nucX, nucY, haloR, 0, Math.PI * 2);
        ctx.fillStyle = halo;
        ctx.fill();

        drawNucleonCluster(nucX, nucY, U235_CLUSTER, stretch, wobble, ambientTime * 2.2);

        ctx.font = '700 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#047857';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.compound, nucX, nucY + 48);
      } else if (nextPhase === 'fission') {
        const ft = Math.min(1, (sim.time - 2.05) / (sim.duration - 2.05));
        const easeOut = 1 - Math.pow(1 - ft, 2.6);

        // 1. Expanding Emerald & Sky-Blue Energy Shockwaves (representing Δm -> E = Δmc²)
        const maxWaveR = Math.min(width * 0.52, splitY * 0.92) * (0.78 + massIntensity * 0.28);
        const ringCount = massIntensity > 0.65 ? 4 : 3;

        for (let i = 0; i < ringCount; i++) {
          const delay = i * 0.09;
          const wt = Math.max(0, Math.min(1, (ft - delay) / (1 - delay)));
          if (wt <= 0) continue;
          const r = 18 + Math.pow(wt, 0.72) * maxWaveR;
          const alpha = Math.max(0, (1 - wt) * (i % 2 === 0 ? 0.85 : 0.65));

          ctx.save();
          ctx.beginPath();
          ctx.arc(nucX, nucY, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(5, 150, 105, ${alpha})`
              : `rgba(2, 132, 199, ${alpha})`;
          ctx.lineWidth = (i === 0 ? 4.5 : 2.5) * (1 - wt * 0.55);
          ctx.stroke();

          if (i === 0) {
            const flashGrad = ctx.createRadialGradient(nucX, nucY, 0, nucX, nucY, r);
            flashGrad.addColorStop(0, `rgba(16, 185, 129, ${Math.max(0, (1 - wt * 1.4) * 0.42)})`);
            flashGrad.addColorStop(0.55, `rgba(14, 165, 233, ${Math.max(0, (1 - wt * 1.2) * 0.16)})`);
            flashGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
            ctx.fillStyle = flashGrad;
            ctx.fill();
          }
          ctx.restore();
        }

        // 2. Gamma Photon Wave Packets radiating out at 4 diagonal directions
        const photonAngles = [-2.45, -1.05, 1.15, 2.35];
        for (const ang of photonAngles) {
          const pDist = 28 + easeOut * maxWaveR * 0.88;
          const pAlpha = Math.max(0, 1 - ft * 1.1);
          if (pAlpha <= 0.03) continue;

          ctx.save();
          ctx.translate(nucX, nucY);
          ctx.rotate(ang);
          ctx.beginPath();
          const waveStart = Math.max(12, pDist - 36);
          for (let x = waveStart; x <= pDist; x += 2) {
            const wy = Math.sin((x - waveStart) * 0.42) * 4.5;
            if (x === waveStart) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.strokeStyle = `rgba(5, 150, 105, ${pAlpha})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }

        // 3. Barium-141 & Krypton-92 Daughter Fragments recoiling apart
        const recoilDistX = Math.min(width * 0.24, 155);
        const recoilDistY = Math.min(splitY * 0.24, 64);
        const baX = nucX + 18 + easeOut * recoilDistX * 0.85;
        const baY = nucY - 12 - easeOut * recoilDistY * 0.92;
        const krX = nucX + 24 + easeOut * recoilDistX * 1.05;
        const krY = nucY + 14 + easeOut * recoilDistY * 0.96;

        // Recoil vector trails
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(nucX, nucY);
        ctx.lineTo(baX, baY);
        ctx.moveTo(nucX, nucY);
        ctx.lineTo(krX, krY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        drawNucleonCluster(baX, baY, BA141_CLUSTER, 1, 0.9, ambientTime);
        drawNucleonCluster(krX, krY, KR92_CLUSTER, 1, 1.0, ambientTime);

        ctx.save();
        ctx.font = '700 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.barium, baX, baY - 24);
        ctx.fillText(p.t.m1.canvas.krypton, krX, krY + 28);
        ctx.restore();

        // 4. Three Fast Neutrons with luminous velocity trails
        const nReach = Math.min(width * 0.45, 290);
        for (let i = 0; i < FAST_NEUTRON_ANGLES.length; i++) {
          const ang = FAST_NEUTRON_ANGLES[i];
          const nd = 22 + Math.min(1, ft * 1.25) * nReach;
          const fx = nucX + Math.cos(ang) * nd;
          const fy = nucY + Math.sin(ang) * nd;
          const tailDist = Math.max(14, nd - 42);
          const tx = nucX + Math.cos(ang) * tailDist;
          const ty = nucY + Math.sin(ang) * tailDist;

          const trailGrad = ctx.createLinearGradient(tx, ty, fx, fy);
          trailGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
          trailGrad.addColorStop(1, 'rgba(2, 132, 199, 0.85)');

          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(fx, fy);
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(fx, fy, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = '#0ea5e9';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Central Δm -> E callout label
        ctx.save();
        const badgeAlpha = Math.min(1, ft * 3.5);
        ctx.globalAlpha = badgeAlpha;
        ctx.font = '700 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#047857';
        ctx.textAlign = 'center';
        ctx.fillText(p.t.m1.canvas.massDefectBurst, nucX, splitY - 16);
        ctx.restore();
      }

      // ============================================================
      // HORIZONTAL DIVIDER
      // ============================================================
      ctx.beginPath();
      ctx.moveTo(0, splitY);
      ctx.lineTo(width, splitY);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // ============================================================
      // BOTTOM HALF: REAL-WORLD ENERGY EQUIVALENCE COMPARATOR
      // ============================================================
      const botH = height - splitY;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, splitY + 1, width, botH - 1);

      ctx.save();
      ctx.font = '700 13px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m1.comparatorTitle, 18, splitY + 26);

      // Show mass converted summary on right
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#047857';
      ctx.textAlign = 'right';
      ctx.fillText(
        `Δm = ${p.massValue} ${p.unit}  ⇒  E = ${formatSciParts(p.energyJ, 2).mantissa}×10^${
          formatSciParts(p.energyJ, 2).exp
        } J`,
        width - 18,
        splitY + 26
      );
      ctx.restore();

      // 3-Column Macroscopic Comparator Cards inside Bottom Half
      const padX = 16;
      const gapX = 12;
      const cardTop = splitY + 38;
      const cardH = Math.max(120, botH - 52);
      const colW = (width - padX * 2 - gapX * 2) / 3;

      // Pulse lift factor for visual emphasis on fission wave arrival
      const pulseBoost = 0.72 + sim.energyGlow * 0.28;

      // --- Card 1: Coal Combustion Equivalent ---
      const c1x = padX;
      ctx.save();
      drawRoundedRect(c1x, cardTop, colW, cardH, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '600 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m1.canvas.coalCarsLabel, c1x + 12, cardTop + 20);

      // Draw animated coal hopper cars / coal pile
      const coalBaseY = cardTop + cardH - 42;
      const coalLogFill = Math.min(1, Math.max(0.15, (Math.log10(Math.max(1, p.coalTons)) + 0.3) / 5.5));
      const pileW = (colW - 28) * coalLogFill;
      const pileH = Math.min(46, Math.max(18, cardH * 0.32 * coalLogFill));
      const pileCx = c1x + colW * 0.5;

      // Mound silhouette
      ctx.beginPath();
      ctx.moveTo(pileCx - pileW * 0.52, coalBaseY);
      ctx.quadraticCurveTo(pileCx, coalBaseY - pileH * 1.45, pileCx + pileW * 0.52, coalBaseY);
      ctx.closePath();
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      // Subtle glowing ember highlights inside coal pile
      for (let i = 0; i < 6; i++) {
        const ex = pileCx + (i - 2.5) * (pileW * 0.14);
        const ey = coalBaseY - 6 - (i % 3) * (pileH * 0.22);
        ctx.beginPath();
        ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 158, 11, ${0.4 + 0.5 * pulseBoost})`;
        ctx.fill();
      }

      // Ground baseline
      ctx.beginPath();
      ctx.moveTo(c1x + 12, coalBaseY);
      ctx.lineTo(c1x + colW - 12, coalBaseY);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Coal numeric readout
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      const coalDisplay =
        p.coalTons >= 1000
          ? `${formatCompactCount(p.coalTons)} t`
          : `${formatNumber(p.coalTons, 1)} t`;
      ctx.fillText(coalDisplay, c1x + 12, cardTop + cardH - 14);
      ctx.restore();

      // --- Card 2: Illuminated Neighborhood Grid (Households Powered) ---
      const c2x = padX + colW + gapX;
      ctx.save();
      drawRoundedRect(c2x, cardTop, colW, cardH, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '600 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m1.canvas.homesLabel, c2x + 12, cardTop + 20);

      // Draw row of architectural homes lighting up
      const homeCount = 5;
      const litHomes = Math.min(
        homeCount,
        Math.max(1, Math.ceil((Math.log10(Math.max(10, p.households)) - 1) / 1.15))
      );
      const houseZoneW = colW - 24;
      const houseStep = houseZoneW / homeCount;
      const houseBaseY = cardTop + cardH - 42;

      for (let i = 0; i < homeCount; i++) {
        const hx = c2x + 12 + i * houseStep + houseStep * 0.12;
        const hw = Math.min(26, houseStep * 0.76);
        const hh = 22 + (i % 2) * 6;
        const isLit = i < litHomes;

        // Body
        ctx.fillStyle = isLit ? '#0f172a' : '#cbd5e1';
        ctx.fillRect(hx, houseBaseY - hh, hw, hh);
        // Roof
        ctx.beginPath();
        ctx.moveTo(hx - 2, houseBaseY - hh);
        ctx.lineTo(hx + hw / 2, houseBaseY - hh - 9);
        ctx.lineTo(hx + hw + 2, houseBaseY - hh);
        ctx.closePath();
        ctx.fillStyle = isLit ? '#0284c7' : '#94a3b8';
        ctx.fill();

        // Lit Windows
        const winColor = isLit
          ? `rgba(16, 185, 129, ${0.7 + 0.3 * pulseBoost})`
          : '#e2e8f0';
        ctx.fillStyle = winColor;
        const wx1 = hx + hw * 0.2;
        const wx2 = hx + hw * 0.56;
        ctx.fillRect(wx1, houseBaseY - hh + 5, hw * 0.24, 5);
        ctx.fillRect(wx2, houseBaseY - hh + 5, hw * 0.24, 5);
        ctx.fillRect(wx1, houseBaseY - hh + 13, hw * 0.24, 5);
      }

      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#047857';
      ctx.textAlign = 'left';
      ctx.fillText(formatCompactCount(p.households), c2x + 12, cardTop + cardH - 14);
      ctx.restore();

      // --- Card 3: Nuclear vs Coal Specific Energy Log Scale ---
      const c3x = padX + (colW + gapX) * 2;
      ctx.save();
      drawRoundedRect(c3x, cardTop, colW, cardH, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '600 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m1.nuclearVsCoal, c3x + 12, cardTop + 20);

      const barX = c3x + 12;
      const barMaxW = colW - 24;
      const bar1Y = cardTop + 36;
      const bar2Y = cardTop + 72;

      // Nuclear bar (log10(9e16) ~ 16.95)
      ctx.font = '600 10.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#047857';
      ctx.fillText(`${p.t.m1.canvas.nuclearDensity} · 9×10¹⁶ J/kg`, barX, bar1Y);

      drawRoundedRect(barX, bar1Y + 5, barMaxW, 10, 5);
      ctx.fillStyle = '#d1fae5';
      ctx.fill();
      drawRoundedRect(barX, bar1Y + 5, barMaxW * (0.94 + 0.06 * pulseBoost), 10, 5);
      ctx.fillStyle = '#059669';
      ctx.fill();

      // Coal bar (log10(3e7) ~ 7.47)
      ctx.fillStyle = '#334155';
      ctx.fillText(`${p.t.m1.canvas.coalDensity} · 3×10⁷ J/kg`, barX, bar2Y);

      drawRoundedRect(barX, bar2Y + 5, barMaxW, 10, 5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      drawRoundedRect(barX, bar2Y + 5, barMaxW * 0.44, 10, 5);
      ctx.fillStyle = '#0284c7';
      ctx.fill();

      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0369a1';
      ctx.fillText(p.t.m1.canvas.energyRatio, barX, cardTop + cardH - 14);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    if (relY < 0.6) {
      triggerPulse();
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 items-stretch min-h-[640px] lg:h-[calc(100vh-88px)]">
      {/* LEFT SIDEBAR: CONTROL DOCK (Fixed 340px on XL) */}
      <aside className="w-full lg:w-[310px] xl:w-[340px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-5 overflow-y-auto studio-scroll">
        <div>
          <h2 className="text-[15px] font-bold text-slate-950">{t.sections.controls}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.m1.subtitle}</p>
        </div>

        {/* Unit Selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">{t.m1.massDefectLabel}</div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-sky-50 border border-sky-200 rounded-xl">
            <button
              type="button"
              onClick={() => handleUnitChange('mg')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                unit === 'mg'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.m1.unitMg}
            </button>
            <button
              type="button"
              onClick={() => handleUnitChange('g')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                unit === 'g'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.m1.unitG}
            </button>
          </div>
        </div>

        {/* Progressive Deep-Green Mass Defect Slider */}
        <ProgressiveSlider
          label={t.m1.massDefectLabel}
          value={massValue}
          min={unit === 'mg' ? 0.1 : 0.01}
          max={unit === 'mg' ? 100 : 10}
          step={unit === 'mg' ? 0.1 : 0.01}
          unit={unit}
          displayValue={unit === 'mg' ? massValue.toFixed(1) : massValue.toFixed(2)}
          minLabel={unit === 'mg' ? '0.1 mg' : '0.01 g'}
          maxLabel={unit === 'mg' ? '100 mg' : '10 g'}
          onChange={(val) => setMassValue(val)}
        />

        {/* Primary Action: Trigger Fission Pulse */}
        <div className="space-y-2.5 pt-1 border-t border-sky-100">
          <button
            type="button"
            onClick={triggerPulse}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm shadow-sm transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>{t.m1.triggerFission}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-slate-900 font-semibold text-xs transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? t.pause : t.play}</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRepeat((v) => !v)}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border font-semibold text-xs transition-colors cursor-pointer ${
                autoRepeat
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-sky-200 bg-white text-slate-600 hover:bg-sky-50'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="truncate">{t.m1.autoRepeat}</span>
            </button>
          </div>

          <ProgressiveSlider
            label={t.m1.simSpeed}
            value={simSpeed}
            min={0.5}
            max={2.0}
            step={0.1}
            unit="×"
            displayValue={simSpeed.toFixed(1)}
            onChange={setSimSpeed}
          />
        </div>

        {/* Quick Mass Presets */}
        <div className="space-y-2 pt-2 border-t border-sky-100">
          <div className="text-xs font-bold text-slate-700">{t.sections.presets}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => applyPreset('mg', 1.0)}
              className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {t.m1.presets.sand}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('mg', 10.0)}
              className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {t.m1.presets.pinhead}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('g', 1.0)}
              className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {t.m1.presets.paperclip}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('g', 5.0)}
              className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {t.m1.presets.coin}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">{t.m1.clickHint}</p>
        </div>
      </aside>

      {/* CENTER CANVAS STAGE */}
      <section className="flex-1 min-w-0 bg-white border border-sky-200 shadow-sm rounded-2xl overflow-hidden flex flex-col">
        <div
          ref={containerRef}
          className="relative flex-1 w-full min-h-[540px] cursor-pointer"
          title={t.m1.clickHint}
        >
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="block w-full h-full"
          />
          <span className="sr-only">{phase}</span>
        </div>
      </section>

      {/* RIGHT TELEMETRY PANEL (Fixed 330px on XL) */}
      <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <h2 className="text-[15px] font-bold text-slate-950">{t.sections.telemetry}</h2>

        {/* Primary Energy Readout */}
        <div className="p-4 rounded-xl bg-sky-50/80 border border-sky-200 space-y-2">
          <div className="text-xs font-semibold text-slate-600">{t.m1.energyReleased}</div>
          <div className="font-mono-tabular text-2xl font-bold text-emerald-700 tracking-tight">
            {sciEnergy.mantissa} × 10<sup>{sciEnergy.exp}</sup> J
          </div>
          <div className="flex items-center justify-between text-xs text-slate-700 pt-1 border-t border-sky-200/70">
            <span>{t.m1.inMegajoules}</span>
            <span className="font-mono-tabular font-bold text-slate-950">
              {autoEnergy.value} {autoEnergy.unit}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-700">
            <span>{t.m1.inKwh}</span>
            <span className="font-mono-tabular font-bold text-sky-800">
              {formatNumber(energyKwh, energyKwh < 100 ? 1 : 0)} kWh
            </span>
          </div>
        </div>

        {/* Real-World Macroscopic Metrics */}
        <div className="space-y-3 pt-1">
          <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-sky-100">
            <div>
              <div className="text-xs font-semibold text-slate-800">{t.m1.coalEquivalent}</div>
              <div className="text-[11px] text-slate-500">
                {formatNumber(coalKg, 0)} {t.m1.coalKg}
              </div>
            </div>
            <div className="font-mono-tabular text-base font-bold text-slate-950 text-right">
              {formatNumber(coalTons, coalTons < 100 ? 2 : 0)} t
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-sky-100">
            <div>
              <div className="text-xs font-semibold text-slate-800">{t.m1.householdsPowered}</div>
              <div className="text-[11px] text-slate-500">{t.m1.householdsNote}</div>
            </div>
            <div className="font-mono-tabular text-base font-bold text-emerald-700 text-right">
              {formatNumber(households, households < 100 ? 1 : 0)}
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-slate-800">{t.m1.nuclearVsCoal}</div>
              <div className="text-[11px] text-slate-500">{t.m1.ratioNote}</div>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-sky-700 text-right">
              3 × 10⁹×
            </div>
          </div>
        </div>

        {/* Step-by-Step Equation Substitution Card */}
        <div className="mt-auto p-4 rounded-xl bg-slate-50 border border-sky-200 space-y-2.5">
          <div className="text-xs font-bold text-slate-900">{t.sections.equationCard}</div>
          <div className="font-mono-tabular text-xs font-bold text-sky-900 bg-white border border-sky-200 rounded-lg px-3 py-2 text-center">
            E = Δm · c²
          </div>
          <div className="space-y-1.5 text-[12px] text-slate-700">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">{t.m1.stepMass}:</span>
              <span className="font-mono-tabular font-semibold text-slate-950">
                {sciMass.mantissa} × 10<sup>{sciMass.exp}</sup> kg
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">{t.m1.stepSpeedOfLight}:</span>
              <span className="font-mono-tabular font-semibold text-slate-950">
                3.0 × 10<sup>8</sup> m/s
              </span>
            </div>
            <div className="pt-1.5 border-t border-slate-200">
              <div className="text-[11px] text-slate-500 mb-0.5">{t.m1.stepSubstitution}:</div>
              <div className="font-mono-tabular text-[11.5px] font-medium text-slate-900 break-words">
                E = ({sciMass.mantissa}×10<sup>{sciMass.exp}</sup>) × (3.0×10<sup>8</sup>)²
              </div>
            </div>
            <div className="pt-1.5 border-t border-slate-200 flex justify-between gap-2">
              <span className="font-semibold text-emerald-800">{t.m1.stepResult}:</span>
              <span className="font-mono-tabular font-bold text-emerald-700">
                {sciEnergy.mantissa} × 10<sup>{sciEnergy.exp}</sup> J
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
