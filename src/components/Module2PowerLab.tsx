import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ProgressiveSlider } from './ProgressiveSlider';
import { formatEnergyAuto, formatNumber, formatPowerAuto } from '../utils/formatters';

interface Module2Props {
  t: Translations;
  resetSignal: number;
}

type ApparatusMode = 'hoist' | 'drive';

const G = 9.8; // m/s^2
const WATTS_PER_HP = 746;

export const Module2PowerLab: React.FC<Module2Props> = ({ t, resetSignal }) => {
  const [mode, setMode] = useState<ApparatusMode>('hoist');

  // Mode A: Dual Hoist Race parameters
  const [mass, setMass] = useState<number>(120); // kg (10 - 500)
  const [height, setHeight] = useState<number>(20); // m (5 - 50)
  const [timeA, setTimeA] = useState<number>(6); // s (2 - 30)
  const [timeB, setTimeB] = useState<number>(15); // s (2 - 30)

  // Mode B: Steady Engine Drive parameters
  const [force, setForce] = useState<number>(2500); // N (100 - 10000)
  const [velocity, setVelocity] = useState<number>(8); // m/s (1 - 30)

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [elapsedUI, setElapsedUI] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const simRef = useRef({
    elapsed: 0,
    driveDistance: 0,
    wheelAngle: 0,
    lastUiSync: 0,
  });

  // Global reset
  useEffect(() => {
    if (resetSignal > 0) {
      setMode('hoist');
      setMass(120);
      setHeight(20);
      setTimeA(6);
      setTimeB(15);
      setForce(2500);
      setVelocity(8);
      setIsPlaying(true);
      simRef.current.elapsed = 0;
      simRef.current.driveDistance = 0;
      setElapsedUI(0);
    }
  }, [resetSignal]);

  const restartSim = useCallback(() => {
    simRef.current.elapsed = 0;
    simRef.current.driveDistance = 0;
    setElapsedUI(0);
    setIsPlaying(true);
  }, []);

  // Restart race cleanly when hoist parameters change after completion
  const handleModeSwitch = (next: ApparatusMode) => {
    setMode(next);
    simRef.current.elapsed = 0;
    simRef.current.driveDistance = 0;
    setElapsedUI(0);
    setIsPlaying(true);
  };

  // Physics calculations
  const workTotal = mass * G * height; // J
  const powerA = workTotal / timeA; // W
  const powerB = workTotal / timeB; // W
  const hpA = powerA / WATTS_PER_HP;
  const hpB = powerB / WATTS_PER_HP;
  const powerRatio = powerA / powerB;

  const powerDrive = force * velocity; // W
  const hpDrive = powerDrive / WATTS_PER_HP;

  const workAuto = formatEnergyAuto(workTotal);
  const powerAAuto = formatPowerAuto(powerA);
  const powerBAuto = formatPowerAuto(powerB);
  const powerDriveAuto = formatPowerAuto(powerDrive);

  const paramsRef = useRef({
    mode,
    mass,
    height,
    timeA,
    timeB,
    force,
    velocity,
    workTotal,
    powerA,
    powerB,
    hpA,
    hpB,
    powerDrive,
    hpDrive,
    isPlaying,
    t,
  });

  useEffect(() => {
    paramsRef.current = {
      mode,
      mass,
      height,
      timeA,
      timeB,
      force,
      velocity,
      workTotal,
      powerA,
      powerB,
      hpA,
      hpB,
      powerDrive,
      hpDrive,
      isPlaying,
      t,
    };
  }, [
    mode,
    mass,
    height,
    timeA,
    timeB,
    force,
    velocity,
    workTotal,
    powerA,
    powerB,
    hpA,
    hpB,
    powerDrive,
    hpDrive,
    isPlaying,
    t,
  ]);

  // 60 FPS Retina Canvas Render Loop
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
      heightPx = Math.max(520, container.clientHeight);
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

    const drawArcGauge = (
      cx: number,
      cy: number,
      radius: number,
      fraction: number,
      color: string,
      title: string,
      mainText: string,
      subText: string
    ) => {
      const startAngle = Math.PI * 0.78;
      const endAngle = Math.PI * 2.22;
      const clamped = Math.min(1, Math.max(0, fraction));
      const activeEnd = startAngle + (endAngle - startAngle) * clamped;

      // Track
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Active arc
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, activeEnd);
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Text
      ctx.textAlign = 'center';
      ctx.font = '700 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(title, cx, cy - 11);

      ctx.font = '700 13.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#020617';
      ctx.fillText(mainText, cx, cy + 6);

      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = color;
      ctx.fillText(subText, cx, cy + 21);
    };

    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      label: string,
      labelOffsetY = -10
    ) => {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const head = 10;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.font = '700 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 + labelOffsetY);
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const p = paramsRef.current;
      const sim = simRef.current;

      if (p.isPlaying) {
        if (p.mode === 'hoist') {
          const maxT = Math.max(p.timeA, p.timeB);
          if (sim.elapsed < maxT) {
            sim.elapsed = Math.min(maxT, sim.elapsed + dt);
          }
        } else {
          sim.elapsed += dt;
          sim.driveDistance += p.velocity * dt;
          sim.wheelAngle += (p.velocity * dt) / 0.55;
        }
      }

      if (now - sim.lastUiSync > 90) {
        sim.lastUiSync = now;
        setElapsedUI(sim.elapsed);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Soft blueprint sky background
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, width, heightPx);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.09)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, heightPx);
        ctx.stroke();
      }
      for (let gy = 0; gy < heightPx; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      if (p.mode === 'hoist') {
        // ============================================================
        // MODE A: DUAL HOIST POWER RACE
        // ============================================================
        const progA = Math.min(1, sim.elapsed / p.timeA);
        const progB = Math.min(1, sim.elapsed / p.timeB);
        const doneA = progA >= 1;
        const doneB = progB >= 1;

        // Header bar on canvas
        ctx.font = '700 13.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(p.t.m2.modeHoist, 18, 26);

        ctx.font = '700 12.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#0369a1';
        ctx.textAlign = 'right';
        ctx.fillText(`t = ${sim.elapsed.toFixed(1)} s`, width - 18, 26);

        // Top Power Gauges
        const maxPowerRef = Math.max(p.powerA, p.powerB, 100);
        const towerAX = width * 0.27;
        const towerBX = width * 0.73;
        const centerAxisX = width * 0.5;
        const gaugeY = 74;

        const pAFmt = formatPowerAuto(p.powerA);
        const pBFmt = formatPowerAuto(p.powerB);

        drawArcGauge(
          towerAX,
          gaugeY,
          36,
          doneA ? p.powerA / maxPowerRef : (p.powerA / maxPowerRef) * Math.min(1, 0.35 + progA * 0.65),
          '#059669',
          p.t.m2.canvas.towerA,
          `${pAFmt.value} ${pAFmt.unit}`,
          `${p.hpA.toFixed(2)} HP`
        );

        drawArcGauge(
          towerBX,
          gaugeY,
          36,
          doneB ? p.powerB / maxPowerRef : (p.powerB / maxPowerRef) * Math.min(1, 0.35 + progB * 0.65),
          '#0284c7',
          p.t.m2.canvas.towerB,
          `${pBFmt.value} ${pBFmt.unit}`,
          `${p.hpB.toFixed(2)} HP`
        );

        // Tower Geometry
        const beamY = 132;
        const groundY = heightPx - 96;
        const crateH = 42;
        const crateW = Math.min(76, width * 0.14);
        const travelSpan = Math.max(120, groundY - beamY - crateH - 42);

        // Ground foundation slab
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(16, groundY, width - 32, 12);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(16, groundY);
        ctx.lineTo(width - 16, groundY);
        ctx.stroke();

        // Central Calibrated Height Axis (0 m -> h m)
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(centerAxisX, groundY);
        ctx.lineTo(centerAxisX, groundY - travelSpan);
        ctx.stroke();

        const ticks = 5;
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'center';
        for (let i = 0; i <= ticks; i++) {
          const frac = i / ticks;
          const ty = groundY - frac * travelSpan;
          ctx.beginPath();
          ctx.moveTo(centerAxisX - 6, ty);
          ctx.lineTo(centerAxisX + 6, ty);
          ctx.stroke();
          const hVal = Math.round(frac * p.height);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(centerAxisX - 22, ty - 7, 44, 14);
          ctx.fillStyle = '#334155';
          ctx.fillText(`${hVal} m`, centerAxisX, ty + 4);
        }

        // Top target height dashed line across both towers
        ctx.beginPath();
        ctx.moveTo(towerAX - crateW * 0.9, groundY - travelSpan);
        ctx.lineTo(towerBX + crateW * 0.9, groundY - travelSpan);
        ctx.strokeStyle = 'rgba(5, 150, 105, 0.35)';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Helper to draw a single crane hoist tower
        const drawHoist = (
          cx: number,
          progress: number,
          done: boolean,
          accent: string,
          softFill: string,
          timeLimit: number,
          label: string
        ) => {
          const halfSpan = Math.min(62, width * 0.11);
          const leftCol = cx - halfSpan;
          const rightCol = cx + halfSpan;

          // Steel lattice columns
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(leftCol, groundY);
          ctx.lineTo(leftCol, beamY);
          ctx.moveTo(rightCol, groundY);
          ctx.lineTo(rightCol, beamY);
          ctx.stroke();

          // Cross-bracing inside steel columns
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1;
          for (let y = groundY; y > beamY + 18; y -= 26) {
            ctx.beginPath();
            ctx.moveTo(leftCol - 5, y);
            ctx.lineTo(leftCol, y - 13);
            ctx.lineTo(leftCol - 5, y - 26);
            ctx.moveTo(rightCol + 5, y);
            ctx.lineTo(rightCol, y - 13);
            ctx.lineTo(rightCol + 5, y - 26);
            ctx.stroke();
          }

          // Overhead gantry beam
          drawRoundedRect(leftCol - 10, beamY - 12, halfSpan * 2 + 20, 14, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fill();

          // Top rotating pulley sheave
          const pulleyY = beamY + 14;
          const pulleyR = 13;
          const angle = progress * p.height * 0.85;

          ctx.save();
          ctx.translate(cx, pulleyY);
          ctx.beginPath();
          ctx.arc(0, 0, pulleyR, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 3;
          ctx.stroke();

          // Rotating spokes
          ctx.rotate(angle);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.6;
          for (let s = 0; s < 4; s++) {
            const a = (s * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * (pulleyR - 2), Math.sin(a) * (pulleyR - 2));
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.restore();

          // Cargo crate vertical position
          const liftPx = progress * travelSpan;
          const crateBottomY = groundY - liftPx;
          const crateTopY = crateBottomY - crateH;

          // Taut steel cable
          ctx.beginPath();
          ctx.moveTo(cx, pulleyY + pulleyR);
          ctx.lineTo(cx, crateTopY - 6);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Shackle hook
          ctx.beginPath();
          ctx.arc(cx, crateTopY - 3, 4.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Cargo Crate Box
          drawRoundedRect(cx - crateW / 2, crateTopY, crateW, crateH, 7);
          ctx.fillStyle = softFill;
          ctx.fill();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Diagonal structural ribs on crate
          ctx.beginPath();
          ctx.moveTo(cx - crateW / 2 + 6, crateTopY + 6);
          ctx.lineTo(cx - crateW / 2 + 6, crateBottomY - 6);
          ctx.moveTo(cx + crateW / 2 - 6, crateTopY + 6);
          ctx.lineTo(cx + crateW / 2 - 6, crateBottomY - 6);
          ctx.strokeStyle = accent;
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Mass stamp on crate
          ctx.font = '700 12.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#020617';
          ctx.textAlign = 'center';
          ctx.fillText(`${p.mass} kg`, cx, crateTopY + crateH / 2 + 4);

          // Live elevation + status under foundation
          const currentH = progress * p.height;
          ctx.font = '700 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
          ctx.fillStyle = accent;
          ctx.fillText(
            `${label} (${timeLimit} s) · ${done ? p.t.m2.finished : p.t.m2.lifting}`,
            cx,
            groundY + 30
          );

          // Live Work Done progress bar beneath each tower
          const barW = Math.min(148, width * 0.34);
          const barX = cx - barW / 2;
          const barY = groundY + 42;
          drawRoundedRect(barX, barY, barW, 10, 5);
          ctx.fillStyle = '#e2e8f0';
          ctx.fill();
          drawRoundedRect(barX, barY, barW * progress, 10, 5);
          ctx.fillStyle = accent;
          ctx.fill();

          const liveWork = p.mass * G * currentH;
          const liveWorkFmt = formatEnergyAuto(liveWork);
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#334155';
          ctx.fillText(
            `h = ${currentH.toFixed(1)} m  |  W = ${liveWorkFmt.value} ${liveWorkFmt.unit}`,
            cx,
            groundY + 68
          );
        };

        drawHoist(towerAX, progA, doneA, '#059669', '#ecfdf5', p.timeA, p.t.m2.liftALabel);
        drawHoist(towerBX, progB, doneB, '#0284c7', '#f0f9ff', p.timeB, p.t.m2.liftBLabel);
      } else {
        // ============================================================
        // MODE B: CONSTANT-SPEED ENGINE DRIVE (P = Fv)
        // ============================================================
        ctx.font = '700 13.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(p.t.m2.modeDrive, 18, 26);

        ctx.font = '600 11.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#047857';
        ctx.fillText(p.t.m2.canvas.steadyState, 18, 46);

        // Large live Power Tachometer on upper right
        const gaugeCx = width - 92;
        const gaugeCy = 92;
        const maxPossibleP = 10000 * 30; // 300 kW max slider range
        const driveFmt = formatPowerAuto(p.powerDrive);
        drawArcGauge(
          gaugeCx,
          gaugeCy,
          56,
          Math.pow(p.powerDrive / maxPossibleP, 0.55),
          '#059669',
          'P = F · v',
          `${driveFmt.value} ${driveFmt.unit}`,
          `${p.hpDrive.toFixed(1)} HP`
        );

        // Ground track & scrolling distance markers
        const roadY = heightPx * 0.68;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, roadY, width, heightPx - roadY);

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, roadY);
        ctx.lineTo(width, roadY);
        ctx.stroke();

        // Scrolling metric distance posts
        const pxPerMeter = 28;
        const scrollOffsetPx = (sim.driveDistance * pxPerMeter) % (pxPerMeter * 5);
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#64748b';
        ctx.textAlign = 'center';

        const baseMarkerMeters = Math.floor(sim.driveDistance / 5) * 5;
        for (let i = -1; i <= Math.ceil(width / (pxPerMeter * 5)) + 1; i++) {
          const mx = i * pxPerMeter * 5 - scrollOffsetPx;
          if (mx < -20 || mx > width + 20) continue;
          ctx.beginPath();
          ctx.moveTo(mx, roadY);
          ctx.lineTo(mx, roadY + 10);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Road chevron dashes
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(mx - 14, roadY + 18, 28, 4);

          const mLabel = Math.max(0, baseMarkerMeters + i * 5);
          ctx.fillStyle = '#475569';
          ctx.fillText(`${mLabel} m`, mx, roadY + 38);
        }

        // Tractor / Electric Engine + Towed Heavy Sled geometry
        const centerX = width * 0.5;
        const tractorW = Math.min(132, width * 0.22);
        const tractorH = 66;
        const tractorX = centerX + 26;
        const tractorY = roadY - tractorH - 18;

        const sledW = Math.min(116, width * 0.2);
        const sledH = 52;
        const sledX = centerX - sledW - 38;
        const sledY = roadY - sledH - 6;

        // Tension tow cable between sled and tractor
        ctx.beginPath();
        ctx.moveTo(sledX + sledW, sledY + sledH - 14);
        ctx.lineTo(tractorX, tractorY + tractorH - 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Heavy Cargo Sled
        drawRoundedRect(sledX, sledY, sledW, sledH, 8);
        ctx.fillStyle = '#e0f2fe';
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Sled skid runner
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sledX - 6, roadY - 2);
        ctx.lineTo(sledX + sledW + 8, roadY - 2);
        ctx.lineTo(sledX + sledW + 14, roadY - 9);
        ctx.stroke();

        // Friction heat sparks under sled when moving
        if (p.isPlaying) {
          for (let k = 0; k < 5; k++) {
            const sx = sledX + ((sim.driveDistance * 90 + k * 27) % sledW);
            ctx.beginPath();
            ctx.arc(sx, roadY - 1, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(225, 29, 72, 0.55)';
            ctx.fill();
          }
        }

        // Sled cargo lines
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#0369a1';
        ctx.textAlign = 'center';
        ctx.fillText(`f = ${formatNumber(p.force, 0)} N`, sledX + sledW / 2, sledY + sledH / 2 + 4);

        // Electric Traction Engine / Tractor Body
        drawRoundedRect(tractorX, tractorY + 14, tractorW, tractorH - 14, 10);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Engine cab window
        drawRoundedRect(tractorX + 12, tractorY - 12, tractorW * 0.48, 30, 6);
        ctx.fillStyle = '#059669';
        ctx.fill();
        drawRoundedRect(tractorX + 18, tractorY - 6, tractorW * 0.36, 17, 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fill();

        // Engine grille stripe
        ctx.fillStyle = '#10b981';
        ctx.fillRect(tractorX + tractorW - 14, tractorY + 24, 6, 26);

        // Spinning Wheels
        const drawWheel = (wx: number, wy: number, wr: number) => {
          ctx.save();
          ctx.translate(wx, wy);
          ctx.beginPath();
          ctx.arc(0, 0, wr, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.rotate(sim.wheelAngle);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          for (let s = 0; s < 6; s++) {
            const a = (s * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * (wr - 4), Math.sin(a) * (wr - 4));
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.restore();
        };

        drawWheel(tractorX + 26, roadY - 22, 22);
        drawWheel(tractorX + tractorW - 24, roadY - 17, 17);

        // Force & Velocity Vectors
        const forceArrowLen = Math.min(125, 48 + (p.force / 10000) * 75);
        const velArrowLen = Math.min(115, 44 + (p.velocity / 30) * 70);

        // Applied Traction Force F (Rightward, Emerald)
        drawArrow(
          tractorX + tractorW + 10,
          tractorY + 40,
          tractorX + tractorW + 10 + forceArrowLen,
          tractorY + 40,
          '#059669',
          `${p.t.m2.canvas.appliedForce} = ${formatNumber(p.force, 0)} N`,
          -12
        );

        // Resistive Friction Force f (Leftward, Rose)
        drawArrow(
          sledX - 10,
          sledY + 26,
          sledX - 10 - forceArrowLen,
          sledY + 26,
          '#e11d48',
          `${p.t.m2.canvas.resistiveForce} = ${formatNumber(p.force, 0)} N`,
          -12
        );

        // Steady Velocity Vector v (Above tractor, Sky-Blue)
        drawArrow(
          tractorX + 10,
          tractorY - 34,
          tractorX + 10 + velArrowLen,
          tractorY - 34,
          '#0284c7',
          `${p.t.m2.canvas.velocityVec} = ${p.velocity} m/s`,
          -10
        );

        // Bottom live strip: Distance & Work Done
        const totalWorkDrive = p.force * sim.driveDistance;
        const driveWorkFmt = formatEnergyAuto(totalWorkDrive);
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(
          `s = ${sim.driveDistance.toFixed(1)} m   ·   W = F·s = ${driveWorkFmt.value} ${driveWorkFmt.unit}   ·   t = ${sim.elapsed.toFixed(1)} s`,
          18,
          heightPx - 20
        );
      }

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
      {/* LEFT SIDEBAR: CONTROL DOCK */}
      <aside className="w-full lg:w-[310px] xl:w-[340px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-5 overflow-y-auto studio-scroll">
        <div>
          <h2 className="text-[15px] font-bold text-slate-950">{t.sections.controls}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.m2.subtitle}</p>
        </div>

        {/* Apparatus Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-sky-50 border border-sky-200 rounded-xl">
          <button
            type="button"
            onClick={() => handleModeSwitch('hoist')}
            className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
              mode === 'hoist'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.m2.modeHoist}
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('drive')}
            className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
              mode === 'drive'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.m2.modeDrive}
          </button>
        </div>

        {/* Dynamic Sliders */}
        {mode === 'hoist' ? (
          <div className="space-y-4">
            <ProgressiveSlider
              label={t.m2.loadMass}
              value={mass}
              min={10}
              max={500}
              step={5}
              unit="kg"
              minLabel="10 kg"
              maxLabel="500 kg"
              onChange={(v) => {
                setMass(v);
                restartSim();
              }}
            />
            <ProgressiveSlider
              label={t.m2.liftHeight}
              value={height}
              min={5}
              max={50}
              step={1}
              unit="m"
              minLabel="5 m"
              maxLabel="50 m"
              onChange={(v) => {
                setHeight(v);
                restartSim();
              }}
            />
            <div className="pt-2 border-t border-sky-100 space-y-4">
              <ProgressiveSlider
                label={t.m2.timeA}
                value={timeA}
                min={2}
                max={30}
                step={0.5}
                unit="s"
                displayValue={timeA.toFixed(1)}
                minLabel="2 s"
                maxLabel="30 s"
                onChange={(v) => {
                  setTimeA(v);
                  restartSim();
                }}
              />
              <ProgressiveSlider
                label={t.m2.timeB}
                value={timeB}
                min={2}
                max={30}
                step={0.5}
                unit="s"
                displayValue={timeB.toFixed(1)}
                minLabel="2 s"
                maxLabel="30 s"
                onChange={(v) => {
                  setTimeB(v);
                  restartSim();
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <ProgressiveSlider
              label={t.m2.pullForce}
              value={force}
              min={100}
              max={10000}
              step={100}
              unit="N"
              displayValue={formatNumber(force, 0)}
              minLabel="100 N"
              maxLabel="10,000 N"
              onChange={setForce}
            />
            <ProgressiveSlider
              label={t.m2.steadyVelocity}
              value={velocity}
              min={1}
              max={30}
              step={0.5}
              unit="m/s"
              displayValue={velocity.toFixed(1)}
              minLabel="1 m/s"
              maxLabel="30 m/s"
              onChange={setVelocity}
            />
          </div>
        )}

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
            onClick={restartSim}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-slate-900 font-semibold text-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.m2.restartRace}</span>
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-2 pt-2 border-t border-sky-100">
          <div className="text-xs font-bold text-slate-700">{t.sections.presets}</div>
          <div className="flex flex-col gap-1.5">
            {mode === 'hoist' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMass(120);
                    setHeight(20);
                    setTimeA(6);
                    setTimeB(15);
                    restartSim();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {t.m2.presets.elevator}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMass(400);
                    setHeight(35);
                    setTimeA(10);
                    setTimeB(25);
                    restartSim();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {t.m2.presets.crane}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMass(65);
                    setHeight(12);
                    setTimeA(8);
                    setTimeB(20);
                    restartSim();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {t.m2.presets.stairClimb}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setForce(2500);
                    setVelocity(6);
                    restartSim();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {t.m2.presets.tractor}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForce(8000);
                    setVelocity(18);
                    restartSim();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {t.m2.presets.locomotive}
                </button>
              </>
            )}
          </div>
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

        {mode === 'hoist' ? (
          <>
            {/* Identical Work Card */}
            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
              <div className="text-xs font-bold text-sky-900">{t.m2.identicalWorkLabel}</div>
              <div className="font-mono-tabular text-xl font-bold text-slate-950">
                {formatNumber(workTotal, 0)} J{' '}
                <span className="text-sm font-semibold text-sky-700">
                  ({workAuto.value} {workAuto.unit})
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{t.m2.identicalWorkSub}</p>
            </div>

            {/* Side-by-side Lift Power Readouts */}
            <div className="space-y-3">
              {/* Lift A */}
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                  <span>
                    {t.m2.liftALabel} ({timeA} s)
                  </span>
                  <span className="font-mono-tabular">
                    {powerAAuto.value} {powerAAuto.unit}
                  </span>
                </div>
                <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-150"
                    style={{ width: `${Math.min(100, (powerA / Math.max(powerA, powerB)) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono-tabular text-[11.5px] text-slate-700">
                  <span>{formatNumber(powerA, 1)} W</span>
                  <span className="font-bold text-emerald-800">{hpA.toFixed(2)} HP</span>
                </div>
              </div>

              {/* Lift B */}
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-sky-900">
                  <span>
                    {t.m2.liftBLabel} ({timeB} s)
                  </span>
                  <span className="font-mono-tabular">
                    {powerBAuto.value} {powerBAuto.unit}
                  </span>
                </div>
                <div className="h-2 bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-600 rounded-full transition-all duration-150"
                    style={{ width: `${Math.min(100, (powerB / Math.max(powerA, powerB)) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono-tabular text-[11.5px] text-slate-700">
                  <span>{formatNumber(powerB, 1)} W</span>
                  <span className="font-bold text-sky-800">{hpB.toFixed(2)} HP</span>
                </div>
              </div>

              {/* Power Ratio */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-sky-100">
                <span className="font-semibold text-slate-700">{t.m2.powerRatioLabel}</span>
                <span className="font-mono-tabular font-bold text-slate-950">
                  {powerRatio.toFixed(2)} : 1
                </span>
              </div>
            </div>

            {/* Step-by-Step Equation Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-sky-200 space-y-2 text-xs">
              <div className="font-bold text-slate-900">{t.sections.equationCard}</div>
              <div className="font-mono-tabular text-[11.5px] text-slate-800 space-y-1">
                <div>
                  W = mgh = {mass} × 9.8 × {height} = <strong>{formatNumber(workTotal, 0)} J</strong>
                </div>
                <div className="text-emerald-800">
                  Pₐ = W / tₐ = {formatNumber(workTotal, 0)} / {timeA} ={' '}
                  <strong>{formatNumber(powerA, 1)} W</strong>
                </div>
                <div className="text-sky-800">
                  Pᵦ = W / tᵦ = {formatNumber(workTotal, 0)} / {timeB} ={' '}
                  <strong>{formatNumber(powerB, 1)} W</strong>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Mode B Primary Power Readout */}
            <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2">
              <div className="text-xs font-semibold text-emerald-900">{t.m2.powerOutput}</div>
              <div className="font-mono-tabular text-2xl font-bold text-emerald-700">
                {powerDriveAuto.value} {powerDriveAuto.unit}
              </div>
              <div className="flex justify-between text-xs pt-1 border-t border-emerald-200/80">
                <span className="text-slate-700">{t.m2.watts}</span>
                <span className="font-mono-tabular font-bold text-slate-950">
                  {formatNumber(powerDrive, 0)} W
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700">{t.m2.horsepower}</span>
                <span className="font-mono-tabular font-bold text-sky-800">
                  {hpDrive.toFixed(2)} HP
                </span>
              </div>
            </div>

            {/* Live Distance & Elapsed */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between pb-2 border-b border-sky-100">
                <span className="text-slate-600">{t.m2.workPerSecond}</span>
                <span className="font-mono-tabular font-bold text-slate-950">
                  {formatNumber(powerDrive, 0)} J/s
                </span>
              </div>
              <div className="flex justify-between pb-2 border-b border-sky-100">
                <span className="text-slate-600">{t.m2.distanceCovered}</span>
                <span className="font-mono-tabular font-bold text-slate-950">
                  {(velocity * elapsedUI).toFixed(1)} m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{t.m2.elapsedTime}</span>
                <span className="font-mono-tabular font-bold text-slate-950">
                  {elapsedUI.toFixed(1)} s
                </span>
              </div>
            </div>

            {/* Mode B Step-by-Step Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-sky-200 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900">{t.sections.equationCard}</div>
              <div className="font-mono-tabular text-[11.5px] text-slate-800 space-y-1">
                <div>P = W / t = (F · s) / t = F · v</div>
                <div>
                  P = {formatNumber(force, 0)} N × {velocity} m/s
                </div>
                <div className="text-emerald-800 font-bold">
                  P = {formatNumber(powerDrive, 0)} W = {hpDrive.toFixed(2)} HP
                </div>
              </div>
            </div>
          </>
        )}

        {/* Dimension & SI Reference Footer Card */}
        <div className="mt-auto p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
          <div className="text-xs font-bold text-slate-900">{t.m2.dimensionTitle}</div>
          <div className="font-mono-tabular text-xs font-bold text-sky-900">
            [P] = [W] / [T] = [ML²T⁻³]
          </div>
          <div className="flex items-center justify-between text-[11.5px] text-slate-700 font-mono-tabular">
            <span>{t.m2.dimensionExplain}</span>
          </div>
          <div className="text-[11.5px] font-mono-tabular font-bold text-emerald-700">
            {t.m2.hpConversion}
          </div>
        </div>
      </aside>
    </div>
  );
};
