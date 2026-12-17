import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw, AlertTriangle } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ProgressiveSlider } from './ProgressiveSlider';
import { formatEnergyAuto, formatNumber, formatPowerAuto } from '../utils/formatters';

interface Module3Props {
  t: Translations;
  resetSignal: number;
}

type SolverMode = 'calc-eta' | 'find-power';
type PowerUnit = 'kW' | 'HP';
type TimeUnit = 'min' | 's';

const G = 9.8; // m/s^2
const WATTS_PER_HP = 746;

export const Module3PumpEfficiency: React.FC<Module3Props> = ({ t, resetSignal }) => {
  const [solverMode, setSolverMode] = useState<SolverMode>('calc-eta');

  // Input Power (Mode 1)
  const [powerUnit, setPowerUnit] = useState<PowerUnit>('kW');
  const [ratedPowerVal, setRatedPowerVal] = useState<number>(2.0); // 2.0 kW default

  // Target Efficiency (Mode 2)
  const [targetEta, setTargetEta] = useState<number>(72); // %

  // Hydraulic parameters
  const [volumeL, setVolumeL] = useState<number>(1500); // Liters (= kg since ρ = 1000 kg/m³)
  const [wellDepth, setWellDepth] = useState<number>(10); // m
  const [roofHeight, setRoofHeight] = useState<number>(15); // m
  const [timeUnit, setTimeUnit] = useState<TimeUnit>('min');
  const [timeVal, setTimeVal] = useState<number>(5); // 5 min default

  // Optional Exit Kinetic Energy term
  const [includeKE, setIncludeKE] = useState<boolean>(false);
  const [exitVelocity, setExitVelocity] = useState<number>(6); // m/s

  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const simRef = useRef({
    tankFill: 0.25, // 0..1 continuous cycle
    impellerAngle: 0,
    flowPhase: 0,
    heatPhase: 0,
  });

  // Reset on global reset signal
  useEffect(() => {
    if (resetSignal > 0) {
      setSolverMode('calc-eta');
      setPowerUnit('kW');
      setRatedPowerVal(2.0);
      setTargetEta(72);
      setVolumeL(1500);
      setWellDepth(10);
      setRoofHeight(15);
      setTimeUnit('min');
      setTimeVal(5);
      setIncludeKE(false);
      setExitVelocity(6);
      setIsPlaying(true);
      simRef.current.tankFill = 0.08;
    }
  }, [resetSignal]);

  const replayCycle = useCallback(() => {
    simRef.current.tankFill = 0;
    setIsPlaying(true);
  }, []);

  const handlePowerUnitSwitch = (next: PowerUnit) => {
    if (next === powerUnit) return;
    if (next === 'HP') {
      const hp = Math.min(25, Math.max(0.5, Number(((ratedPowerVal * 1000) / WATTS_PER_HP).toFixed(1))));
      setRatedPowerVal(hp);
    } else {
      const kw = Math.min(20, Math.max(0.5, Number(((ratedPowerVal * WATTS_PER_HP) / 1000).toFixed(1))));
      setRatedPowerVal(kw);
    }
    setPowerUnit(next);
  };

  const handleTimeUnitSwitch = (next: TimeUnit) => {
    if (next === timeUnit) return;
    if (next === 's') {
      setTimeVal(Math.min(3600, Math.max(10, Math.round(timeVal * 60))));
    } else {
      setTimeVal(Math.min(60, Math.max(1, Number((timeVal / 60).toFixed(1)))));
    }
    setTimeUnit(next);
  };

  // Physics calculations
  const massKg = volumeL; // 1 L of water = 1 kg (ρ = 1000 kg/m³)
  const totalHeight = wellDepth + roofHeight; // m
  const timeSec = timeUnit === 'min' ? timeVal * 60 : timeVal;

  const potentialWork = massKg * G * totalHeight; // mgh (J)
  const kineticWork = includeKE ? 0.5 * massKg * exitVelocity * exitVelocity : 0; // 1/2 mv² (J)
  const usefulWork = potentialWork + kineticWork; // E_out (J)
  const outputPowerW = usefulWork / timeSec; // P_out (W)

  let inputPowerW = 0;
  let efficiencyPct = 0;
  let isOverloaded = false;

  if (solverMode === 'calc-eta') {
    inputPowerW = powerUnit === 'kW' ? ratedPowerVal * 1000 : ratedPowerVal * WATTS_PER_HP;
    efficiencyPct = inputPowerW > 0 ? (outputPowerW / inputPowerW) * 100 : 0;
    isOverloaded = efficiencyPct > 100;
  } else {
    efficiencyPct = targetEta;
    inputPowerW = outputPowerW / (targetEta / 100);
    isOverloaded = false;
  }

  const inputEnergyJ = inputPowerW * timeSec; // E_in (J)
  const wastedEnergyJ = Math.max(0, inputEnergyJ - usefulWork); // E_loss (J)
  const clampedEta = Math.min(100, Math.max(0, efficiencyPct));
  const lossPct = Math.max(0, 100 - clampedEta);

  const outputPowerHP = outputPowerW / WATTS_PER_HP;
  const inputPowerHP = inputPowerW / WATTS_PER_HP;

  const workAuto = formatEnergyAuto(usefulWork);
  const inputEnergyAuto = formatEnergyAuto(inputEnergyJ);
  const wastedAuto = formatEnergyAuto(wastedEnergyJ);
  const pOutAuto = formatPowerAuto(outputPowerW);
  const pInAuto = formatPowerAuto(inputPowerW);

  const paramsRef = useRef({
    volumeL,
    wellDepth,
    roofHeight,
    totalHeight,
    timeSec,
    usefulWork,
    outputPowerW,
    inputPowerW,
    inputEnergyJ,
    wastedEnergyJ,
    efficiencyPct,
    clampedEta,
    lossPct,
    isOverloaded,
    includeKE,
    exitVelocity,
    isPlaying,
    t,
  });

  useEffect(() => {
    paramsRef.current = {
      volumeL,
      wellDepth,
      roofHeight,
      totalHeight,
      timeSec,
      usefulWork,
      outputPowerW,
      inputPowerW,
      inputEnergyJ,
      wastedEnergyJ,
      efficiencyPct,
      clampedEta,
      lossPct,
      isOverloaded,
      includeKE,
      exitVelocity,
      isPlaying,
      t,
    };
  }, [
    volumeL,
    wellDepth,
    roofHeight,
    totalHeight,
    timeSec,
    usefulWork,
    outputPowerW,
    inputPowerW,
    inputEnergyJ,
    wastedEnergyJ,
    efficiencyPct,
    clampedEta,
    lossPct,
    isOverloaded,
    includeKE,
    exitVelocity,
    isPlaying,
    t,
  ]);

  // 60 FPS Retina Canvas Hydraulic & Energy-Split Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let heightPx = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = Math.max(320, container.clientWidth);
      heightPx = Math.max(540, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(heightPx * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${heightPx}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();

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

      const p = paramsRef.current;
      const sim = simRef.current;

      // Visual flow speed proportional to volumetric flow rate (L/s)
      const flowLps = p.volumeL / Math.max(1, p.timeSec);
      const speedFactor = p.isOverloaded
        ? 0.25
        : Math.min(2.4, Math.max(0.45, Math.sqrt(flowLps) * 0.42));

      if (p.isPlaying) {
        sim.tankFill = (sim.tankFill + dt * 0.085 * speedFactor) % 1;
        sim.impellerAngle += dt * (p.isOverloaded ? 1.8 : 6.5 * speedFactor);
        sim.flowPhase = (sim.flowPhase + dt * 1.45 * speedFactor) % 1;
        sim.heatPhase += dt * 2.6;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Layout Regions: Left ~68% Hydraulic Building & Well Cross-Section, Right ~32% Energy-Split Flow Panel
      const splitX = Math.floor(width * 0.68);
      const groundY = Math.floor(heightPx * 0.67);

      // ============================================================
      // SKY & SUBSURFACE GEOLOGICAL BACKDROP
      // ============================================================
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      skyGrad.addColorStop(0, '#e0f2fe');
      skyGrad.addColorStop(1, '#f8fafc');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, splitX, groundY);

      // Subsurface soil stratum
      const soilGrad = ctx.createLinearGradient(0, groundY, 0, heightPx);
      soilGrad.addColorStop(0, '#e2e8f0');
      soilGrad.addColorStop(0.25, '#cbd5e1');
      soilGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, groundY, splitX, heightPx - groundY);

      // Subtle strata hatching lines below ground
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.14)';
      ctx.lineWidth = 1;
      for (let sy = groundY + 18; sy < heightPx; sy += 20) {
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(splitX, sy);
        ctx.stroke();
      }

      // Ground datum line (0 m)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(splitX, groundY);
      ctx.stroke();

      // Ground grass strip
      ctx.fillStyle = '#059669';
      ctx.fillRect(0, groundY - 4, splitX, 4);

      // Header on Hydraulic Canvas
      ctx.font = '700 13px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m3.canvas.rooftopTank + ' & ' + p.t.m3.canvas.motorUnit, 16, 24);

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0369a1';
      ctx.fillText(p.t.m3.canvas.waterDensityNote, 16, 42);

      // ============================================================
      // BUILDING, ROOFTOP TANK, WELL & RISER PIPE GEOMETRY
      // ============================================================
      const maxRoofPx = groundY - 148;
      const buildingH = Math.max(92, Math.min(maxRoofPx, 75 + (p.roofHeight / 40) * (maxRoofPx - 75)));
      const buildingW = Math.min(168, splitX * 0.34);
      const buildingX = Math.max(76, splitX * 0.18);
      const roofY = groundY - buildingH;

      const maxWellPx = heightPx - groundY - 24;
      const wellDepthPx =
        p.wellDepth === 0
          ? 24
          : Math.max(44, Math.min(maxWellPx, 36 + (p.wellDepth / 30) * (maxWellPx - 36)));
      const wellBottomY = groundY + wellDepthPx;
      const wellW = 58;
      const wellX = buildingX + buildingW + Math.min(48, splitX * 0.08);
      const pipeX = wellX + wellW / 2;

      // 1. Multi-Story Building Structure
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(buildingX, roofY, buildingW, buildingH);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(buildingX, roofY, buildingW, buildingH);

      // Roof cornice slab
      ctx.fillStyle = '#334155';
      ctx.fillRect(buildingX - 6, roofY - 6, buildingW + 12, 7);

      // Architectural floor dividers & windows
      const stories = Math.max(2, Math.min(6, Math.round(p.roofHeight / 6)));
      const storyH = buildingH / stories;
      for (let s = 0; s < stories; s++) {
        const fy = roofY + s * storyH;
        if (s > 0) {
          ctx.beginPath();
          ctx.moveTo(buildingX, fy);
          ctx.lineTo(buildingX + buildingW, fy);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        // Windows per floor
        const winCols = 3;
        const winGap = 12;
        const winW = (buildingW - winGap * (winCols + 1)) / winCols;
        const winH = Math.min(18, storyH * 0.52);
        for (let c = 0; c < winCols; c++) {
          const wx = buildingX + winGap + c * (winW + winGap);
          const wy = fy + (storyH - winH) / 2;
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(wx, wy, winW, winH);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx, wy, winW, winH);
        }
      }

      // 2. Calibrated Rooftop Water Tank
      const tankW = Math.min(118, buildingW * 0.74);
      const tankH = 74;
      const tankX = buildingX + (buildingW - tankW) / 2;
      const tankY = roofY - 6 - tankH;

      // Tank frame
      drawRoundedRect(tankX, tankY, tankW, tankH, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();

      // Water fill inside tank with animated ripple surface
      const waterH = Math.max(4, (tankH - 8) * sim.tankFill);
      const waterTopY = tankY + tankH - 4 - waterH;

      ctx.save();
      drawRoundedRect(tankX + 3, tankY + 3, tankW - 6, tankH - 6, 4);
      ctx.clip();

      ctx.beginPath();
      ctx.moveTo(tankX, tankY + tankH);
      ctx.lineTo(tankX, waterTopY);
      for (let wx = tankX; wx <= tankX + tankW; wx += 4) {
        const wave = Math.sin((wx - tankX) * 0.14 + sim.heatPhase * 2.2) * 2.2;
        ctx.lineTo(wx, waterTopY + wave);
      }
      ctx.lineTo(tankX + tankW, tankY + tankH);
      ctx.closePath();

      const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, tankY + tankH);
      waterGrad.addColorStop(0, '#38bdf8');
      waterGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = waterGrad;
      ctx.fill();
      ctx.restore();

      // Tank outline & volume tick marks
      drawRoundedRect(tankX, tankY, tankW, tankH, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      for (let k = 1; k <= 3; k++) {
        const ty = tankY + (tankH * k) / 4;
        ctx.beginPath();
        ctx.moveTo(tankX, ty);
        ctx.lineTo(tankX + 8, ty);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Tank fill percentage readout
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${Math.round(sim.tankFill * 100)}% · ${formatNumber(p.volumeL, 0)} L`,
        tankX + tankW / 2,
        tankY - 8
      );

      // 3. Underground Borewell & Water Table
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(wellX, groundY, wellW, wellDepthPx);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(wellX, groundY, wellW, wellDepthPx);

      // Water pool at bottom of well
      const poolH = Math.max(18, wellDepthPx * 0.42);
      const poolTopY = wellBottomY - poolH;
      const poolGrad = ctx.createLinearGradient(0, poolTopY, 0, wellBottomY);
      poolGrad.addColorStop(0, '#0ea5e9');
      poolGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = poolGrad;
      ctx.fillRect(wellX + 2, poolTopY, wellW - 4, poolH - 2);

      // Well surface ripple
      ctx.beginPath();
      for (let wx = wellX + 2; wx <= wellX + wellW - 2; wx += 3) {
        const wy = poolTopY + Math.sin(wx * 0.25 + sim.heatPhase * 2) * 1.5;
        if (wx === wellX + 2) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 4. Vertical Hydraulic Riser Pipe (Well -> Motor -> Roof Tank Nozzle)
      const pipeTopY = tankY + 12;
      const pipeOutX = tankX + tankW - 14;
      const suctionBottomY = wellBottomY - 8;

      // Outer pipe wall
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 13;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pipeX, suctionBottomY);
      ctx.lineTo(pipeX, pipeTopY);
      ctx.lineTo(pipeOutX, pipeTopY);
      ctx.lineTo(pipeOutX, pipeTopY + 10);
      ctx.stroke();

      // Inner water column
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(pipeX, suctionBottomY);
      ctx.lineTo(pipeX, pipeTopY);
      ctx.lineTo(pipeOutX, pipeTopY);
      ctx.lineTo(pipeOutX, pipeTopY + 10);
      ctx.stroke();

      // Flowing Pressurized Water Droplets inside Riser Pipe
      const totalPipeVertical = suctionBottomY - pipeTopY;
      const dropSpacing = 22;
      const numDrops = Math.ceil(totalPipeVertical / dropSpacing);
      for (let i = 0; i < numDrops; i++) {
        const frac = ((i / numDrops) + sim.flowPhase) % 1;
        const dy = suctionBottomY - frac * totalPipeVertical;
        ctx.beginPath();
        ctx.arc(pipeX, dy, 3.1, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
      }

      // Horizontal pipe particles to tank
      const horizLen = pipeX - pipeOutX;
      for (let i = 0; i < 5; i++) {
        const frac = ((i / 5) + sim.flowPhase * 1.4) % 1;
        const dx = pipeX - frac * horizLen;
        ctx.beginPath();
        ctx.arc(dx, pipeTopY, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
      }

      // Water discharge jet splashing into rooftop tank
      const jetSpread = p.includeKE ? Math.min(26, 8 + p.exitVelocity * 1.2) : 8;
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pipeOutX, pipeTopY + 10);
      ctx.quadraticCurveTo(pipeOutX - jetSpread * 0.5, pipeTopY + 24, pipeOutX - jetSpread, waterTopY + 2);
      ctx.stroke();

      // 5. Ground-Level Electric Motor & Centrifugal Pump Housing
      const motorX = pipeX - 24;
      const motorY = groundY - 38;
      const motorW = 66;
      const motorH = 38;

      // Animated Thermal & Friction Heat Waves rising off motor casing
      const heatIntensity = p.isOverloaded ? 1 : Math.max(0.12, p.lossPct / 100);
      const waveCount = p.isOverloaded ? 5 : Math.max(2, Math.round(heatIntensity * 5));
      for (let w = 0; w < waveCount; w++) {
        const hx = motorX + 12 + w * ((motorW - 20) / Math.max(1, waveCount - 1));
        ctx.save();
        ctx.beginPath();
        for (let wy = 0; wy < 36 + heatIntensity * 22; wy += 3) {
          const offset = Math.sin(wy * 0.22 - sim.heatPhase * 2.4 + w) * 3.5;
          const py = motorY - 4 - wy;
          if (wy === 0) ctx.moveTo(hx + offset, py);
          else ctx.lineTo(hx + offset, py);
        }
        ctx.strokeStyle = p.isOverloaded
          ? `rgba(225, 29, 72, ${0.65})`
          : `rgba(234, 88, 12, ${0.22 + heatIntensity * 0.55})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Motor body
      drawRoundedRect(motorX, motorY, motorW, motorH, 8);
      ctx.fillStyle = p.isOverloaded ? '#9f1239' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = p.isOverloaded ? '#fb7185' : '#059669';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Rotating centrifugal impeller window
      const impCx = pipeX;
      const impCy = motorY + motorH / 2;
      ctx.save();
      ctx.translate(impCx, impCy);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.rotate(sim.impellerAngle);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.4;
      for (let b = 0; b < 4; b++) {
        const ang = (b * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 9.5, Math.sin(ang) * 9.5);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#059669';
      ctx.fill();
      ctx.restore();

      // Motor Cooling Fins on right side
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.6;
      for (let f = 0; f < 4; f++) {
        const fy = motorY + 8 + f * 7;
        ctx.beginPath();
        ctx.moveTo(motorX + 42, fy);
        ctx.lineTo(motorX + motorW - 6, fy);
        ctx.stroke();
      }

      // 6. Engineering Height Dimension Callouts (Left Margin)
      const dimX = Math.max(30, buildingX - 30);
      const drawDimLine = (x: number, y1: number, y2: number, color: string, label: string) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.moveTo(x - 5, y1);
        ctx.lineTo(x + 5, y1);
        ctx.moveTo(x - 5, y2);
        ctx.lineTo(x + 5, y2);
        ctx.stroke();

        const midY = (y1 + y2) / 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 24, midY - 9, 48, 18);
        ctx.font = '700 10.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, x, midY + 4);
        ctx.restore();
      };

      drawDimLine(dimX, roofY, groundY, '#0284c7', `${p.roofHeight} m`);
      if (p.wellDepth > 0) {
        drawDimLine(dimX, groundY, wellBottomY, '#475569', `${p.wellDepth} m`);
      }

      // Total Height Badge at bottom-left
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(`h = ${p.roofHeight} + ${p.wellDepth} = ${p.totalHeight} m`, 14, heightPx - 14);

      // ============================================================
      // RIGHT PANEL ON CANVAS: ANIMATED ENERGY-SPLIT SANKEY FLOW
      // ============================================================
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(splitX, 0, width - splitX, heightPx);

      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, heightPx);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const panelW = width - splitX;
      const px0 = splitX + 16;
      const pw = panelW - 32;

      ctx.font = '700 13px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m3.canvas.energySplitTitle, px0, 26);

      // Sankey vertical flow diagram:
      // Top box: Input Electrical Energy (E_in)
      // Center Node: Motor Conversion Junction
      // Bottom Left Branch: Useful Work (E_out, Emerald)
      // Bottom Right Branch: Heat/Friction Loss (E_loss, Rose/Orange)
      const inBoxY = 50;
      const inBoxH = 56;
      drawRoundedRect(px0, inBoxY, pw, inBoxH, 10);
      ctx.fillStyle = '#f0f9ff';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const eInFmt = formatEnergyAuto(p.inputEnergyJ);
      ctx.font = '600 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#0369a1';
      ctx.textAlign = 'center';
      ctx.fillText(p.t.m3.canvas.inputEnergy, px0 + pw / 2, inBoxY + 20);
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#020617';
      ctx.fillText(`${eInFmt.value} ${eInFmt.unit} (100%)`, px0 + pw / 2, inBoxY + 42);

      // Vertical Input Trunk to Junction
      const juncX = px0 + pw / 2;
      const juncY = inBoxY + inBoxH + 74;
      const trunkW = 24;

      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(juncX - trunkW / 2, inBoxY + inBoxH, trunkW, juncY - (inBoxY + inBoxH));

      // Animated downward energy pulses in input trunk
      for (let i = 0; i < 3; i++) {
        const frac = ((i / 3) + sim.flowPhase) % 1;
        const py = inBoxY + inBoxH + frac * (juncY - (inBoxY + inBoxH));
        ctx.beginPath();
        ctx.arc(juncX, py, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
      }

      // Split Branches from Junction
      const usefulFrac = p.isOverloaded ? 1 : Math.max(0.14, p.clampedEta / 100);
      const lossFrac = p.isOverloaded ? 0.14 : Math.max(0.14, p.lossPct / 100);

      const branchEndY = Math.min(heightPx - 150, juncY + 128);
      const leftTargetX = px0 + pw * 0.28;
      const rightTargetX = px0 + pw * 0.76;

      // Useful Branch Curve (Emerald)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(juncX - 4, juncY);
      ctx.bezierCurveTo(juncX - 4, juncY + 55, leftTargetX, branchEndY - 55, leftTargetX, branchEndY);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = Math.max(8, usefulFrac * 26);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -sim.flowPhase * 28;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Waste Branch Curve (Rose / Amber)
      if (!p.isOverloaded) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(juncX + 4, juncY);
        ctx.bezierCurveTo(juncX + 4, juncY + 55, rightTargetX, branchEndY - 55, rightTargetX, branchEndY);
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = Math.max(7, lossFrac * 26);
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 8]);
        ctx.lineDashOffset = -sim.flowPhase * 24;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Motor Junction Badge
      drawRoundedRect(juncX - 44, juncY - 15, 88, 30, 15);
      ctx.fillStyle = p.isOverloaded ? '#e11d48' : '#0f172a';
      ctx.fill();
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(`η = ${p.efficiencyPct.toFixed(1)}%`, juncX, juncY + 4);

      // Bottom Output Cards inside Canvas Sankey
      const outCardY = branchEndY + 12;
      const outCardH = 56;
      const eOutFmt = formatEnergyAuto(p.usefulWork);
      const eLossFmt = formatEnergyAuto(p.wastedEnergyJ);

      // Useful Energy Output Card
      drawRoundedRect(px0, outCardY, pw, outCardH, 10);
      ctx.fillStyle = '#ecfdf5';
      ctx.fill();
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = '700 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#047857';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m3.canvas.usefulWork, px0 + 10, outCardY + 20);
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#020617';
      ctx.fillText(
        `${eOutFmt.value} ${eOutFmt.unit} (${p.clampedEta.toFixed(1)}%)`,
        px0 + 10,
        outCardY + 42
      );

      // Wasted Thermal Energy Card
      const lossCardY = outCardY + outCardH + 10;
      drawRoundedRect(px0, lossCardY, pw, outCardH, 10);
      ctx.fillStyle = p.isOverloaded ? '#fff1f2' : '#fff7ed';
      ctx.fill();
      ctx.strokeStyle = p.isOverloaded ? '#e11d48' : '#f97316';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = '700 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = p.isOverloaded ? '#be123c' : '#c2410c';
      ctx.textAlign = 'left';
      ctx.fillText(p.t.m3.canvas.thermalLoss, px0 + 10, lossCardY + 20);
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#020617';
      ctx.fillText(
        p.isOverloaded
          ? 'OVERLOAD'
          : `${eLossFmt.value} ${eLossFmt.unit} (${p.lossPct.toFixed(1)}%)`,
        px0 + 10,
        lossCardY + 42
      );

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="flex flex-col lg:flex-row gap-4 items-stretch min-h-[640px] lg:h-[calc(100vh-88px)]">
      {/* LEFT SIDEBAR: PUMP CONTROL DOCK */}
      <aside className="w-full lg:w-[310px] xl:w-[340px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <div>
          <h2 className="text-[15px] font-bold text-slate-950">{t.sections.controls}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.m3.subtitle}</p>
        </div>

        {/* Solver Mode Selector */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-700">{t.m3.solverModeLabel}</div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-sky-50 border border-sky-200 rounded-xl">
            <button
              type="button"
              onClick={() => setSolverMode('calc-eta')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
                solverMode === 'calc-eta'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.m3.modeCalcEta}
            </button>
            <button
              type="button"
              onClick={() => setSolverMode('find-power')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
                solverMode === 'find-power'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.m3.modeFindPower}
            </button>
          </div>
        </div>

        {/* Mode-Dependent Control: Rated Power OR Target Efficiency */}
        {solverMode === 'calc-eta' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">{t.m3.ratedPower}</span>
              <div className="inline-flex rounded-lg bg-sky-50 border border-sky-200 p-0.5">
                <button
                  type="button"
                  onClick={() => handlePowerUnitSwitch('kW')}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                    powerUnit === 'kW' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.m3.unitKw}
                </button>
                <button
                  type="button"
                  onClick={() => handlePowerUnitSwitch('HP')}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                    powerUnit === 'HP' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.m3.unitHp}
                </button>
              </div>
            </div>
            <ProgressiveSlider
              label={powerUnit === 'kW' ? 'Pᵢₙ (kW)' : 'Pᵢₙ (HP)'}
              value={ratedPowerVal}
              min={0.5}
              max={powerUnit === 'kW' ? 20 : 25}
              step={0.1}
              unit={powerUnit}
              displayValue={ratedPowerVal.toFixed(1)}
              minLabel={powerUnit === 'kW' ? '0.5 kW' : '0.5 HP'}
              maxLabel={powerUnit === 'kW' ? '20 kW' : '25 HP'}
              onChange={setRatedPowerVal}
            />
          </div>
        ) : (
          <ProgressiveSlider
            label={t.m3.targetEfficiency}
            value={targetEta}
            min={20}
            max={95}
            step={1}
            unit="%"
            minLabel="20%"
            maxLabel="95%"
            onChange={setTargetEta}
          />
        )}

        {/* Hydraulic Sliders */}
        <div className="space-y-3.5 pt-2 border-t border-sky-100">
          <ProgressiveSlider
            label={t.m3.waterVolume}
            value={volumeL}
            min={100}
            max={10000}
            step={100}
            unit="L"
            displayValue={formatNumber(volumeL, 0)}
            minLabel="100 L"
            maxLabel="10,000 L"
            onChange={setVolumeL}
          />

          <ProgressiveSlider
            label={t.m3.wellDepth}
            value={wellDepth}
            min={0}
            max={30}
            step={1}
            unit="m"
            minLabel="0 m"
            maxLabel="30 m"
            onChange={setWellDepth}
          />

          <ProgressiveSlider
            label={t.m3.roofHeight}
            value={roofHeight}
            min={5}
            max={40}
            step={1}
            unit="m"
            minLabel="5 m"
            maxLabel="40 m"
            onChange={setRoofHeight}
          />

          {/* Pumping Time with Unit Toggle */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">{t.m3.pumpingTime}</span>
              <div className="inline-flex rounded-lg bg-sky-50 border border-sky-200 p-0.5">
                <button
                  type="button"
                  onClick={() => handleTimeUnitSwitch('min')}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                    timeUnit === 'min' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.m3.unitMin}
                </button>
                <button
                  type="button"
                  onClick={() => handleTimeUnitSwitch('s')}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md cursor-pointer ${
                    timeUnit === 's' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.m3.unitSec}
                </button>
              </div>
            </div>
            <ProgressiveSlider
              label={`t (${timeUnit === 'min' ? t.m3.unitMin : t.m3.unitSec})`}
              value={timeVal}
              min={timeUnit === 'min' ? 1 : 10}
              max={timeUnit === 'min' ? 60 : 3600}
              step={timeUnit === 'min' ? 0.5 : 10}
              unit={timeUnit}
              displayValue={timeUnit === 'min' ? timeVal.toFixed(1) : String(Math.round(timeVal))}
              onChange={setTimeVal}
            />
          </div>

          {/* Optional Exit Kinetic Energy Toggle */}
          <div className="pt-2 border-t border-sky-100 space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeKE}
                onChange={(e) => setIncludeKE(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">{t.m3.includeExitKE}</span>
            </label>
            {includeKE && (
              <ProgressiveSlider
                label={t.m3.exitVelocity}
                value={exitVelocity}
                min={1}
                max={15}
                step={0.5}
                unit="m/s"
                displayValue={exitVelocity.toFixed(1)}
                onChange={setExitVelocity}
              />
            )}
          </div>
        </div>

        {/* Playback Controls */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-100">
          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? t.pause : t.play}</span>
          </button>
          <button
            type="button"
            onClick={replayCycle}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-slate-900 font-semibold text-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.replay}</span>
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-1.5 pt-2 border-t border-sky-100">
          <div className="text-xs font-bold text-slate-700">{t.sections.presets}</div>
          <button
            type="button"
            onClick={() => {
              setSolverMode('calc-eta');
              setPowerUnit('HP');
              setRatedPowerVal(2.0);
              setVolumeL(1000);
              setWellDepth(5);
              setRoofHeight(15);
              setTimeUnit('min');
              setTimeVal(3);
              replayCycle();
            }}
            className="w-full text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            {t.m3.presets.homePump}
          </button>
          <button
            type="button"
            onClick={() => {
              setSolverMode('calc-eta');
              setPowerUnit('kW');
              setRatedPowerVal(5.0);
              setVolumeL(4000);
              setWellDepth(20);
              setRoofHeight(15);
              setTimeUnit('min');
              setTimeVal(6);
              replayCycle();
            }}
            className="w-full text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            {t.m3.presets.deepWell}
          </button>
          <button
            type="button"
            onClick={() => {
              setSolverMode('find-power');
              setTargetEta(75);
              setVolumeL(5000);
              setWellDepth(12);
              setRoofHeight(32);
              setTimeUnit('min');
              setTimeVal(8);
              replayCycle();
            }}
            className="w-full text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            {t.m3.presets.highRise}
          </button>
        </div>
      </aside>

      {/* CENTER CANVAS STAGE */}
      <section className="flex-1 min-w-0 bg-white border border-sky-200 shadow-sm rounded-2xl overflow-hidden flex flex-col">
        <div ref={containerRef} className="relative flex-1 w-full min-h-[540px]">
          <canvas ref={canvasRef} className="block w-full h-full" />
        </div>
      </section>

      {/* RIGHT TELEMETRY PANEL */}
      <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <h2 className="text-[15px] font-bold text-slate-950">{t.sections.telemetry}</h2>

        {/* Overload Warning if η > 100% */}
        {isOverloaded && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t.m3.overloadTitle}</span>
            </div>
            <p className="text-[11.5px] text-rose-800 leading-snug">{t.m3.overloadDesc}</p>
          </div>
        )}

        {/* Primary Hero Meter: Efficiency OR Required Motor Power */}
        <div className="p-4 rounded-xl bg-sky-50/90 border border-sky-200 space-y-2.5">
          <div className="text-xs font-semibold text-slate-600">
            {solverMode === 'calc-eta' ? t.m3.efficiencyGauge : t.m3.requiredPowerGauge}
          </div>

          {solverMode === 'calc-eta' ? (
            <div
              className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                isOverloaded ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {efficiencyPct.toFixed(1)}%
            </div>
          ) : (
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-emerald-700">
                {pInAuto.value} {pInAuto.unit}
              </div>
              <div className="font-mono-tabular text-xs font-bold text-sky-800 mt-0.5">
                {inputPowerHP.toFixed(2)} HP · ({formatNumber(inputPowerW, 0)} W)
              </div>
            </div>
          )}

          {/* Useful vs Wasted Split Bar */}
          <div className="space-y-1">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-200">
              <div
                className="h-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${clampedEta}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-all duration-150"
                style={{ width: `${lossPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-emerald-800">
                {t.m3.usefulShare}: {clampedEta.toFixed(1)}%
              </span>
              <span className="text-rose-700">
                {t.m3.wastedShare}: {lossPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Detailed Quantitative Breakdown */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
            <span className="text-slate-600">{t.m3.waterMassLabel}</span>
            <span className="font-mono-tabular font-bold text-slate-950">
              {formatNumber(massKg, 0)} kg
            </span>
          </div>
          <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
            <span className="text-slate-600">{t.m3.totalLiftHeight}</span>
            <span className="font-mono-tabular font-bold text-slate-950">{totalHeight} m</span>
          </div>
          <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
            <span className="text-slate-600">{t.m3.usefulWorkLabel}</span>
            <span className="font-mono-tabular font-bold text-emerald-700">
              {workAuto.value} {workAuto.unit}
            </span>
          </div>
          {includeKE && (
            <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
              <span className="text-slate-600">{t.m3.kineticTermLabel}</span>
              <span className="font-mono-tabular font-semibold text-sky-700">
                {formatEnergyAuto(kineticWork).value} {formatEnergyAuto(kineticWork).unit}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
            <span className="text-slate-600">{t.m3.effectivePowerLabel}</span>
            <span className="font-mono-tabular font-bold text-slate-950">
              {pOutAuto.value} {pOutAuto.unit} ({outputPowerHP.toFixed(2)} HP)
            </span>
          </div>
          <div className="flex justify-between gap-2 pb-1.5 border-b border-sky-100">
            <span className="text-slate-600">{t.m3.inputPowerLabel}</span>
            <span className="font-mono-tabular font-bold text-sky-800">
              {pInAuto.value} {pInAuto.unit} ({inputPowerHP.toFixed(2)} HP)
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">{t.m3.wastedEnergyLabel}</span>
            <span className="font-mono-tabular font-bold text-rose-700">
              {wastedAuto.value} {wastedAuto.unit}
            </span>
          </div>
        </div>

        {/* Step-by-Step Equation Substitution Card */}
        <div className="mt-auto p-3.5 rounded-xl bg-slate-50 border border-sky-200 space-y-2 text-[11.5px]">
          <div className="text-xs font-bold text-slate-900">{t.sections.equationCard}</div>
          <div className="font-mono-tabular text-slate-800 space-y-1.5">
            <div>
              m = ρV = 1000 × {(volumeL / 1000).toFixed(2)} = <strong>{formatNumber(massKg, 0)} kg</strong>
            </div>
            <div>
              W_out = mgh{includeKE ? ' + ½mv²' : ''} = {formatNumber(massKg, 0)}×9.8×{totalHeight}
              {includeKE ? ` + ½×${formatNumber(massKg, 0)}×${exitVelocity}²` : ''} ={' '}
              <strong>
                {workAuto.value} {workAuto.unit}
              </strong>
            </div>
            <div>
              P_out = W_out / t = {formatNumber(usefulWork, 0)} / {formatNumber(timeSec, 0)} ={' '}
              <strong>{formatNumber(outputPowerW, 1)} W</strong>
            </div>
            {solverMode === 'calc-eta' ? (
              <div className="pt-1 border-t border-slate-200 text-emerald-800 font-bold">
                η = (P_out / P_in) × 100% = ({formatNumber(outputPowerW, 0)} /{' '}
                {formatNumber(inputPowerW, 0)}) × 100% = {efficiencyPct.toFixed(1)}%
              </div>
            ) : (
              <div className="pt-1 border-t border-slate-200 text-emerald-800 font-bold">
                P_in = P_out / η = {formatNumber(outputPowerW, 0)} / {(targetEta / 100).toFixed(2)} ={' '}
                {pInAuto.value} {pInAuto.unit} ({inputPowerHP.toFixed(2)} HP)
              </div>
            )}
            <div className="text-[11px] text-slate-500">
              E_in = {inputEnergyAuto.value} {inputEnergyAuto.unit} · E_loss = {wastedAuto.value}{' '}
              {wastedAuto.unit}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
