/**
 * Fixed-timestep 6-DOF quadcopter PID stabilization simulation.
 * Pure math, zero allocations per step — drives the 3D Drone Lab and live telemetry HUD.
 */

export type PidPreset = "tuned" | "raw";
export type FlightStatus = "locked" | "gust" | "correcting";

export interface TelemetrySnapshot {
  x: number;
  y: number;
  z: number;
  roll: number; // radians (rotation about Z)
  pitch: number; // radians (rotation about X)
  yaw: number; // radians (rotation about Y)
  rollDeg: number;
  pitchDeg: number;
  driftCm: number;
  motors: [number, number, number, number]; // FL, FR, BL, BR normalized 0..1
  gustX: number;
  gustZ: number;
  gustIntensity: number; // 0..1
  status: FlightStatus;
  lockPulse: number; // 0..1 expanding pulse after lock-on
}

interface PidGains {
  kpPos: number;
  kiPos: number;
  kdPos: number;
  kpAtt: number;
  kdAtt: number;
  maxTilt: number;
}

const PRESETS: Record<PidPreset, PidGains> = {
  // Critically damped flight controller: crisp counter-tilt and rapid lock-on
  tuned: {
    kpPos: 2.85,
    kiPos: 0.42,
    kdPos: 2.55,
    kpAtt: 22.0,
    kdAtt: 7.4,
    maxTilt: 0.46, // ~26 deg
  },
  // Underdamped / raw tuning: low D-term causes visible overshoot & oscillation
  raw: {
    kpPos: 3.55,
    kiPos: 0.85,
    kdPos: 0.72,
    kpAtt: 17.5,
    kdAtt: 2.1,
    maxTilt: 0.54, // ~31 deg
  },
};

const RAD_TO_DEG = 180 / Math.PI;
const GUST_ANGLES = [0.14, Math.PI - 0.18, -0.32, Math.PI + 0.28, 0.48] as const;

const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v;

export class QuadcopterPidSim {
  private x = 0;
  private y = 0;
  private z = 0;
  private vx = 0;
  private vy = 0;
  private vz = 0;

  private roll = 0;
  private pitch = 0;
  private yaw = 0;
  private rollRate = 0;
  private pitchRate = 0;

  private ix = 0;
  private iz = 0;
  private iy = 0;

  private time = 0;
  private preset: PidPreset = "tuned";

  // Wind gust state
  private gustElapsed = 99;
  private gustDuration = 1.45;
  private gustDirX = 1;
  private gustDirZ = 0.25;
  private gustPeakForce = 5.4;
  private nextAutoGust = 1.8;
  private gustCount = 0;

  // Cached outputs from the final physics sub-step (used once per frame in syncSnapshot)
  private lastGustFx = 0;
  private lastGustFz = 0;
  private lastGustIntensity = 0;
  private lastAyCmd = 0;
  private lastTargetRoll = 0;
  private lastTargetPitch = 0;

  // Lock-on transition pulse
  private prevStatus: FlightStatus = "locked";
  private lockPulse = 0;

  // Pre-allocated snapshot object to guarantee zero per-frame GC churn
  public readonly state: TelemetrySnapshot = {
    x: 0,
    y: 0,
    z: 0,
    roll: 0,
    pitch: 0,
    yaw: 0,
    rollDeg: 0,
    pitchDeg: 0,
    driftCm: 0,
    motors: [0.52, 0.52, 0.52, 0.52],
    gustX: 0,
    gustZ: 0,
    gustIntensity: 0,
    status: "locked",
    lockPulse: 0,
  };

  public setPreset(next: PidPreset) {
    if (this.preset === next) return;
    this.preset = next;
    if (
      Math.hypot(this.x, this.z) < 0.15 &&
      this.gustElapsed > this.gustDuration
    ) {
      this.triggerGust(next === "raw" ? 0.85 : 0.7);
    }
  }

  public getPreset(): PidPreset {
    return this.preset;
  }

  public triggerGust(strengthScale = 1) {
    const angle = GUST_ANGLES[this.gustCount % GUST_ANGLES.length];
    this.gustCount += 1;

    this.gustDirX = Math.cos(angle);
    this.gustDirZ = Math.sin(angle);
    this.gustPeakForce = (5.6 + (this.gustCount % 3) * 0.45) * strengthScale;
    this.gustDuration = 1.35;
    this.gustElapsed = 0;
    this.nextAutoGust = this.time + 8.5;
  }

  public step(rawDt: number) {
    const dt = clamp(rawDt, 0.001, 0.05);
    const subSteps = 3;
    const h = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.integrate(h);
    }

    this.syncSnapshot();
  }

  private integrate(dt: number) {
    this.time += dt;

    if (this.time >= this.nextAutoGust) {
      this.triggerGust(1);
    }

    let gustIntensity = 0;
    if (this.gustElapsed < this.gustDuration) {
      this.gustElapsed += dt;
      const u = clamp(this.gustElapsed / this.gustDuration, 0, 1);
      gustIntensity = Math.sin(u * Math.PI) * Math.pow(1 - u * 0.35, 1.4);
    }

    const gustFx = this.gustDirX * this.gustPeakForce * gustIntensity;
    const gustFz = this.gustDirZ * this.gustPeakForce * gustIntensity;
    const gustFy = -0.7 * gustIntensity;

    const g = PRESETS[this.preset];

    const hoverTargetY = Math.sin(this.time * 1.85) * 0.055;
    const ex = -this.x;
    const ez = -this.z;
    const ey = hoverTargetY - this.y;

    this.ix = clamp(this.ix + ex * dt, -1.5, 1.5);
    this.iz = clamp(this.iz + ez * dt, -1.5, 1.5);
    this.iy = clamp(this.iy + ey * dt, -1.0, 1.0);

    const axCmd = g.kpPos * ex + g.kiPos * this.ix - g.kdPos * this.vx;
    const azCmd = g.kpPos * ez + g.kiPos * this.iz - g.kdPos * this.vz;
    const ayCmd = 5.4 * ey + 0.8 * this.iy - 3.6 * this.vy;

    const targetRoll = clamp(-axCmd / 9.81, -g.maxTilt, g.maxTilt);
    const targetPitch = clamp(azCmd / 9.81, -g.maxTilt, g.maxTilt);

    const gustRollTorque = -gustFx * 0.38;
    const gustPitchTorque = gustFz * 0.38;

    const rollAcc =
      g.kpAtt * (targetRoll - this.roll) -
      g.kdAtt * this.rollRate +
      gustRollTorque;
    const pitchAcc =
      g.kpAtt * (targetPitch - this.pitch) -
      g.kdAtt * this.pitchRate +
      gustPitchTorque;

    this.rollRate += rollAcc * dt;
    this.pitchRate += pitchAcc * dt;
    this.roll = clamp(this.roll + this.rollRate * dt, -0.7, 0.7);
    this.pitch = clamp(this.pitch + this.pitchRate * dt, -0.7, 0.7);
    this.yaw =
      Math.sin(this.time * 0.65) * 0.045 + gustIntensity * 0.06 * this.gustDirX;

    const thrustAx = -Math.sin(this.roll) * 11.2;
    const thrustAz = Math.sin(this.pitch) * 11.2;

    const drag = 0.85;
    this.vx += (thrustAx + gustFx - drag * this.vx) * dt;
    this.vz += (thrustAz + gustFz - drag * this.vz) * dt;
    this.vy += (ayCmd + gustFy - 0.5 * this.vy) * dt;

    this.x = clamp(this.x + this.vx * dt, -1.65, 1.65);
    this.z = clamp(this.z + this.vz * dt, -1.15, 1.15);
    this.y = clamp(this.y + this.vy * dt, -0.4, 0.55);

    this.lastGustFx = gustFx;
    this.lastGustFz = gustFz;
    this.lastGustIntensity = gustIntensity;
    this.lastAyCmd = ayCmd;
    this.lastTargetRoll = targetRoll;
    this.lastTargetPitch = targetPitch;

    if (this.lockPulse > 0) {
      this.lockPulse = Math.max(0, this.lockPulse - dt * 1.15);
    }
  }

  private syncSnapshot() {
    const s = this.state;
    s.x = this.x;
    s.y = this.y;
    s.z = this.z;
    s.roll = this.roll;
    s.pitch = this.pitch;
    s.yaw = this.yaw;

    s.gustX = this.lastGustFx;
    s.gustZ = this.lastGustFz;
    s.gustIntensity = this.lastGustIntensity;

    const base = clamp(0.52 + this.lastAyCmd * 0.055, 0.3, 0.78);
    const rollMix = clamp(
      (this.lastTargetRoll - this.roll) * 1.15 - this.rollRate * 0.14,
      -0.35,
      0.35,
    );
    const pitchMix = clamp(
      (this.lastTargetPitch - this.pitch) * 1.15 - this.pitchRate * 0.14,
      -0.35,
      0.35,
    );
    const ripple = Math.sin(this.time * 28) * 0.008;

    s.motors[0] = clamp(base - rollMix - pitchMix + ripple, 0.14, 0.98);
    s.motors[1] = clamp(base + rollMix - pitchMix - ripple, 0.14, 0.98);
    s.motors[2] = clamp(base - rollMix + pitchMix - ripple, 0.14, 0.98);
    s.motors[3] = clamp(base + rollMix + pitchMix + ripple, 0.14, 0.98);

    s.rollDeg = this.roll * RAD_TO_DEG;
    s.pitchDeg = this.pitch * RAD_TO_DEG;
    s.driftCm = Math.hypot(this.x, this.z) * 42;

    let status: FlightStatus;
    if (s.gustIntensity > 0.22) {
      status = "gust";
    } else if (
      s.driftCm > 3.2 ||
      Math.abs(s.rollDeg) > 2.2 ||
      Math.abs(s.pitchDeg) > 2.2
    ) {
      status = "correcting";
    } else {
      status = "locked";
    }

    if (status === "locked" && this.prevStatus !== "locked") {
      this.lockPulse = 1;
    }
    this.prevStatus = status;
    s.status = status;
    s.lockPulse = this.lockPulse;
  }
}
