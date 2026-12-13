import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

export interface AnimatedScreenTexture {
  texture: CanvasTexture;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Procedural dark walnut studio workbench grain (256x256, zero network cost).
 */
export function createDeskWoodTexture(anisotropy = 2): CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#261d17";
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 2) {
      const wave =
        Math.sin(y * 0.09) * 0.5 +
        Math.sin(y * 0.27 + 1.4) * 0.3 +
        Math.sin(y * 0.61) * 0.2;
      const shade = Math.round(32 + wave * 12);
      ctx.fillStyle = `rgb(${shade + 10}, ${shade + 2}, ${Math.max(12, shade - 5)})`;
      ctx.fillRect(0, y, w, 2);
    }

    // Fine horizontal wood grain streaks
    ctx.fillStyle = "rgba(10, 7, 5, 0.22)";
    for (let i = 0; i < 44; i++) {
      const y = (i * 19) % h;
      const x = (i * 53) % w;
      const len = 50 + (i * 31) % 130;
      ctx.fillRect(x, y, len, 1);
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Anti-static ESD cutting mat texture with cm/5cm architectural ruler markings.
 */
export function createEsdMatTexture(anisotropy = 2): CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#122320";
    ctx.fillRect(0, 0, w, h);

    // Subtle matte speckle
    ctx.fillStyle = "rgba(255,255,255,0.02)";
    for (let i = 0; i < 240; i++) {
      ctx.fillRect((i * 73) % w, (i * 41) % h, 2, 2);
    }

    // Minor grid
    ctx.strokeStyle = "rgba(180, 230, 215, 0.11)";
    ctx.lineWidth = 1;
    const step = 16;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x + 0.5, 10);
      ctx.lineTo(x + 0.5, h - 10);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(10, y + 0.5);
      ctx.lineTo(w - 10, y + 0.5);
    }
    ctx.stroke();

    // Major grid + border frame
    ctx.strokeStyle = "rgba(195, 240, 224, 0.28)";
    ctx.lineWidth = 1.25;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.beginPath();
    for (let x = step * 4; x < w - 10; x += step * 4) {
      ctx.moveTo(x + 0.5, 10);
      ctx.lineTo(x + 0.5, h - 10);
    }
    for (let y = step * 4; y < h - 10; y += step * 4) {
      ctx.moveTo(10, y + 0.5);
      ctx.lineTo(w - 10, y + 0.5);
    }
    ctx.stroke();

    // Center crosshair + angle ticks
    ctx.strokeStyle = "rgba(230, 255, 85, 0.28)";
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.54, 34, 0, Math.PI * 2);
    ctx.stroke();

    // Silkscreen technical caption
    ctx.fillStyle = "rgba(210, 245, 232, 0.48)";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText("ESD SAFE · WORKBENCH 01", 20, h - 18);
    ctx.fillText("10MM GRID · GND 1MΩ", w - 148, h - 18);
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Solderless breadboard top plate with power rails and tie-point holes.
 */
export function createBreadboardTexture(anisotropy = 2): CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#e7e5dc";
    ctx.fillRect(0, 0, w, h);

    // Power rail stripes
    ctx.fillStyle = "#d9383a";
    ctx.fillRect(10, 8, w - 20, 2.5);
    ctx.fillRect(10, h - 11, w - 20, 2.5);
    ctx.fillStyle = "#2b6cb0";
    ctx.fillRect(10, 21, w - 20, 2.5);
    ctx.fillRect(10, h - 24, w - 20, 2.5);

    // Central DIP channel
    ctx.fillStyle = "#cfcdc3";
    ctx.fillRect(0, h * 0.5 - 4, w, 8);

    // Pin holes
    ctx.fillStyle = "#222220";
    for (let x = 14; x < w - 12; x += 8) {
      // Top & bottom power rails
      ctx.fillRect(x, 13, 3, 3);
      ctx.fillRect(x, 17, 3, 3);
      ctx.fillRect(x, h - 19, 3, 3);
      ctx.fillRect(x, h - 15, 3, 3);
      // 5-pin rows above & below DIP channel
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(x, 30 + r * 7, 3, 3);
        ctx.fillRect(x, h - 33 - r * 7, 3, 3);
      }
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Backlit digital multimeter LCD display reading 3.31 V DC.
 */
export function createMultimeterLcdTexture(anisotropy = 2): CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#8ea67c";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#4d5c42";
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.fillStyle = "#182114";
    ctx.font = "600 9px ui-monospace, monospace";
    ctx.fillText("DC AUTO", 10, 15);
    ctx.fillText("HOLD", 92, 15);

    ctx.font = "700 30px ui-monospace, monospace";
    ctx.fillText("3.31", 12, 49);
    ctx.font = "700 15px ui-monospace, monospace";
    ctx.fillText("V", 98, 49);
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// Precomputed Gaussian envelope for the 21-point monitor sparkline (avoids Math.exp per refresh)
const SPARK_POINTS = 21;
const SPARK_ENV = Float32Array.from({ length: SPARK_POINTS }, (_, i) =>
  10 * Math.exp(-Math.abs(i - 10) * 0.06),
);

/**
 * Live workstation monitor showing split Linux/ESP32 UART terminal + firmware code.
 * Paints static chrome/code once directly onto the live canvas and only repaints
 * the small dynamic telemetry strip at ~0.8-1.2Hz for minimal CPU/GPU upload cost.
 */
export function createMonitorScreenTexture(
  anisotropy = 2,
  lowPower = false,
): AnimatedScreenTexture {
  const w = 512;
  const h = 256;
  const rx = Math.round(w * 0.54 + 12);
  const sw = w - rx - 14;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#090c0b";
    ctx.fillRect(0, 0, w, h);

    // Top status bar
    ctx.fillStyle = "#121917";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = "#16c784";
    ctx.fillRect(10, 8, 6, 6);
    ctx.fillStyle = "#d9e3de";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText("shajin@cuet-lab  ~/esp32-fc", 24, 15);
    ctx.fillStyle = "#8a9992";
    ctx.fillText("ALPINE 3.21 · TTYUSB0 115200", w - 186, 15);

    // Vertical split line
    ctx.strokeStyle = "#1f2b27";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.54, 22);
    ctx.lineTo(w * 0.54, h);
    ctx.stroke();

    // Left pane: C firmware editor
    const codeLines: Array<[string, string]> = [
      ["#include <mpu6050.h>", "#6fd9b4"],
      ["#include <pid_loop.h>", "#6fd9b4"],
      ["", "#888"],
      ["void pid_step(imu_t *s, float dt) {", "#e5ece8"],
      ["  float err = -s->roll;", "#b8c7c0"],
      ["  float d   = (err - prev) / dt;", "#b8c7c0"],
      ["  float out = KP*err + KD*d;", "#e6ff55"],
      ["  esc_mix(out, s->pitch, s->yaw);", "#d9e3de"],
      ["}", "#e5ece8"],
      ["", "#888"],
      ["// 250Hz closed-loop hover lock", "#5e756c"],
      ["static const float KP = 4.20f;", "#f7b267"],
      ["static const float KD = 1.45f;", "#f7b267"],
    ];

    ctx.font = "500 11px ui-monospace, monospace";
    for (let i = 0; i < codeLines.length; i++) {
      const y = 42 + i * 15;
      ctx.fillStyle = "#3f524b";
      ctx.fillText(String(i + 1).padStart(2, "0"), 10, y);
      ctx.fillStyle = codeLines[i][1];
      ctx.fillText(codeLines[i][0], 32, y);
    }

    // Right pane static boot logs
    ctx.fillStyle = "#16c784";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText("UART SERIAL · /dev/ttyUSB0", rx, 40);

    const staticLogs = [
      "[0.04] esp32-wroom boot ok",
      "[0.12] i2c: mpu6050 @ 0x68",
      "[0.31] gyro bias calibrated",
      "[0.45] pwm 4-ch armed (52%)",
    ];
    ctx.font = "500 10.5px ui-monospace, monospace";
    ctx.fillStyle = "#9db3aa";
    for (let i = 0; i < staticLogs.length; i++) {
      ctx.fillText(staticLogs[i], rx, 60 + i * 16);
    }

    ctx.fillStyle = "#e6ff55";
    ctx.fillText("[live] status: LOCKED", rx, 60 + 6 * 16);

    // Sparkline border frame
    ctx.strokeStyle = "#1b2824";
    ctx.strokeRect(rx, 190, sw, 46);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const refreshHz = lowPower ? 0.8 : 1.2;
  const sy = 190;
  const sparkStep = (sw - 4) / (SPARK_POINTS - 1);
  let lastBucket = -1;

  const drawDynamic = (elapsed: number, bucket: number) => {
    if (!ctx) return;

    // Clear only the two live roll/pitch lines + cursor + inner sparkline
    ctx.fillStyle = "#090c0b";
    ctx.fillRect(rx, 111, sw, 36);
    ctx.fillRect(rx, 172, 10, 14);
    ctx.fillRect(rx + 1, sy + 1, sw - 2, 44);

    const rollNum = Math.sin(elapsed * 0.32) * 0.35;
    const pitchNum = Math.cos(elapsed * 0.25) * 0.28;
    const roll = rollNum.toFixed(2);
    const pitch = pitchNum.toFixed(2);

    ctx.font = "500 10.5px ui-monospace, monospace";
    ctx.fillStyle = "#e6ff55";
    ctx.fillText(`[live] roll ${rollNum >= 0 ? "+" : ""}${roll}°`, rx, 124);
    ctx.fillText(`[live] pitch ${pitchNum >= 0 ? "+" : ""}${pitch}°`, rx, 140);

    // Calm slow wave on the telemetry sparkline
    const phase = elapsed * 0.45;
    ctx.strokeStyle = "#16c784";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < SPARK_POINTS; i++) {
      const px = rx + 2 + i * sparkStep;
      const py = sy + 23 + Math.sin(i * 0.48 + phase) * SPARK_ENV[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Relaxed blinking cursor (~0.85s–1.25s cadence)
    if (bucket % 2 === 0) {
      ctx.fillStyle = "#e6ff55";
      ctx.fillRect(rx, 173, 7, 11);
    }

    texture.needsUpdate = true;
  };

  drawDynamic(0, 0);

  return {
    texture,
    update(elapsed: number) {
      const bucket = Math.floor(elapsed * refreshHz);
      if (bucket === lastBucket) return;
      lastBucket = bucket;
      drawDynamic(elapsed, bucket);
    },
    dispose() {
      texture.dispose();
    },
  };
}

/**
 * Benchtop Digital Oscilloscope live dual-channel waveform screen (256x160).
 * Pre-bakes the phosphor graticule & labels once and updates only at 2.5-4Hz
 * with a calm, slow wave drift for minimal CPU & GPU texture-upload overhead.
 */
export function createScopeScreenTexture(
  anisotropy = 2,
  lowPower = false,
): AnimatedScreenTexture {
  const w = 256;
  const h = 160;

  // Static phosphor graticule & HUD baked once
  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bctx = baseCanvas.getContext("2d");

  if (bctx) {
    bctx.fillStyle = "#06110e";
    bctx.fillRect(0, 0, w, h);

    bctx.strokeStyle = "rgba(40, 140, 110, 0.24)";
    bctx.lineWidth = 1;
    bctx.beginPath();
    for (let i = 1; i < 8; i++) {
      const x = (w / 8) * i;
      bctx.moveTo(x, 18);
      bctx.lineTo(x, h - 18);
    }
    for (let j = 1; j < 6; j++) {
      const y = 18 + ((h - 36) / 6) * j;
      bctx.moveTo(0, y);
      bctx.lineTo(w, y);
    }
    bctx.stroke();

    bctx.fillStyle = "#22e39a";
    bctx.font = "600 10px ui-monospace, monospace";
    bctx.fillText("CH1 3.3V", 8, 13);
    bctx.fillStyle = "#f7b267";
    bctx.fillText("CH2 PWM", 78, 13);
    bctx.fillStyle = "#95b8ac";
    bctx.fillText("500Hz TRIG", w - 72, 13);
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(baseCanvas, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const refreshHz = lowPower ? 2.5 : 4.0;
  const bandY = 18;
  const bandH = h - 36;
  const freqScale = (Math.PI * 4) / w;
  const ch1Mid = h * 0.42;
  const ch2Hi = h * 0.68;
  const ch2Lo = h * 0.82;
  let lastBucket = -1;

  const draw = (phase: number) => {
    if (!ctx) return;
    // Only restore the active graticule band (header & footer remain untouched)
    ctx.drawImage(baseCanvas, 0, bandY, w, bandH, 0, bandY, w, bandH);

    // CH1: calm emerald PWM / gyro wave
    ctx.strokeStyle = "#22e39a";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const t = x * freqScale + phase;
      const y = ch1Mid + Math.sin(t) * 21 + Math.sin(t * 3) * 3.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // CH2: slow amber square/PID pulse train
    const pulseShift = phase * 0.18;
    ctx.strokeStyle = "#f7b267";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const cyc = ((x / 46 + pulseShift) % 1 + 1) % 1;
      const y = cyc < 0.38 ? ch2Hi : ch2Lo;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    texture.needsUpdate = true;
  };

  draw(0);

  return {
    texture,
    update(elapsed: number) {
      const bucket = Math.floor(elapsed * refreshHz);
      if (bucket === lastBucket) return;
      lastBucket = bucket;
      draw(elapsed * 0.55);
    },
    dispose() {
      texture.dispose();
    },
  };
}
