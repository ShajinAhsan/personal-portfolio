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

/**
 * Live workstation monitor showing split Linux/ESP32 UART terminal + firmware code.
 * Redraws only ~4 times/sec for near-zero CPU overhead.
 */
export function createMonitorScreenTexture(
  anisotropy = 2,
): AnimatedScreenTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;

  let lastBucket = -1;

  const draw = (bucket: number) => {
    if (!ctx) return;
    // Deep OLED screen background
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

    // Right pane: Live UART serial monitor
    const rx = w * 0.54 + 12;
    ctx.fillStyle = "#16c784";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText("UART SERIAL · /dev/ttyUSB0", rx, 40);

    const roll = (Math.sin(bucket * 0.45) * 0.4).toFixed(2);
    const pitch = (Math.cos(bucket * 0.35) * 0.3).toFixed(2);
    const logs = [
      "[0.04] esp32-wroom boot ok",
      "[0.12] i2c: mpu6050 @ 0x68",
      "[0.31] gyro bias calibrated",
      "[0.45] pwm 4-ch armed (52%)",
      `[live] roll ${Number(roll) >= 0 ? "+" : ""}${roll}°`,
      `[live] pitch ${Number(pitch) >= 0 ? "+" : ""}${pitch}°`,
      "[live] status: LOCKED",
    ];

    ctx.font = "500 10.5px ui-monospace, monospace";
    for (let i = 0; i < logs.length; i++) {
      ctx.fillStyle = i >= 4 ? "#e6ff55" : "#9db3aa";
      ctx.fillText(logs[i], rx, 60 + i * 16);
    }

    // Live telemetry mini sparkline on right bottom
    const sy = 190;
    const sw = w - rx - 14;
    ctx.strokeStyle = "#1b2824";
    ctx.strokeRect(rx, sy, sw, 46);
    ctx.strokeStyle = "#16c784";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const px = rx + (i / 28) * sw;
      const py =
        sy +
        23 +
        Math.sin(i * 0.42 + bucket * 0.6) * 11 * Math.exp(-Math.abs(i - 14) * 0.04);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Blinking terminal cursor
    if (bucket % 2 === 0) {
      ctx.fillStyle = "#e6ff55";
      ctx.fillRect(rx, 173, 7, 11);
    }

    texture.needsUpdate = true;
  };

  draw(0);

  return {
    texture,
    update(elapsed: number) {
      const bucket = Math.floor(elapsed * 4);
      if (bucket === lastBucket) return;
      lastBucket = bucket;
      draw(bucket);
    },
    dispose() {
      texture.dispose();
    },
  };
}

/**
 * Benchtop Digital Oscilloscope live dual-channel waveform screen (256x160).
 * Redraws at ~12Hz for smooth trace motion with negligible CPU cost.
 */
export function createScopeScreenTexture(
  anisotropy = 2,
): AnimatedScreenTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;

  let lastBucket = -1;

  const draw = (phase: number) => {
    if (!ctx) return;
    ctx.fillStyle = "#06110e";
    ctx.fillRect(0, 0, w, h);

    // Graticule grid
    ctx.strokeStyle = "rgba(40, 140, 110, 0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 8; i++) {
      const x = (w / 8) * i;
      ctx.moveTo(x, 18);
      ctx.lineTo(x, h - 18);
    }
    for (let j = 1; j < 6; j++) {
      const y = 18 + ((h - 36) / 6) * j;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // CH1: crisp emerald PWM / gyro wave
    ctx.strokeStyle = "#22e39a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const t = (x / w) * Math.PI * 4 + phase;
      const y = h * 0.42 + Math.sin(t) * 22 + Math.sin(t * 3) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // CH2: amber square/PID pulse train
    ctx.strokeStyle = "#f7b267";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const cyc = ((x / 46 + phase * 0.25) % 1 + 1) % 1;
      const y = cyc < 0.38 ? h * 0.68 : h * 0.82;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Scope HUD strip
    ctx.fillStyle = "#22e39a";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText("CH1 3.3V", 8, 13);
    ctx.fillStyle = "#f7b267";
    ctx.fillText("CH2 PWM", 78, 13);
    ctx.fillStyle = "#95b8ac";
    ctx.fillText("500Hz TRIG", w - 72, 13);

    texture.needsUpdate = true;
  };

  draw(0);

  return {
    texture,
    update(elapsed: number) {
      const bucket = Math.floor(elapsed * 12);
      if (bucket === lastBucket) return;
      lastBucket = bucket;
      draw(elapsed * 2.2);
    },
    dispose() {
      texture.dispose();
    },
  };
}
