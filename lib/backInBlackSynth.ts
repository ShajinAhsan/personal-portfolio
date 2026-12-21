/**
 * Studio-voiced Web Audio API rock synthesizer inspired by AC/DC's "Back in Black" (94 BPM).
 * Uses a 50ms / 250ms lookahead step scheduler (one 16th-note at a time) so only ~10 nodes
 * are active at once — preventing voice-limit cutoffs, GC audio glitches, and timer drift.
 */

export interface RiffPlayer {
  setMuted: (muted: boolean) => void;
  stop: () => void;
}

/** Asymmetric soft-clipping tube overdrive curve (warm even harmonics, no digital buzz). */
function makeTubeOverdriveCurve(drive = 18): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    const shifted = x + 0.08;
    const clipped = Math.tanh(shifted * drive) - Math.tanh(0.08 * drive);
    curve[i] = clipped * 0.85;
  }
  return curve;
}

function createNoiseBuffer(ctx: AudioContext, seconds = 1.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Procedural tight rock-studio room impulse response (stereo, ~0.35s). */
function createRoomImpulse(ctx: AudioContext): AudioBuffer {
  const duration = 0.35;
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * 0.5;
    }
  }
  return impulse;
}

export function startBackInBlackRiff(): RiffPlayer {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return { setMuted: () => {}, stop: () => {} };
  }

  const ctx = new AudioCtx();
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  // iOS Safari unlock: play a 1-sample silent buffer synchronously inside the tap gesture
  try {
    const unlock = ctx.createBufferSource();
    unlock.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    unlock.connect(ctx.destination);
    unlock.start(0);
  } catch {
    // ignore
  }

  const isMobile =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.58, ctx.currentTime);

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.14;

  comp.connect(masterGain);
  masterGain.connect(ctx.destination);

  // Room ambience: ultra-lightweight stereo slap delay on mobile (avoids heavy FFT ConvolverNode
  // audio-thread underruns on iOS/Android), full studio ConvolverNode on desktop.
  let reverb: AudioNode;
  if (isMobile) {
    const delayIn = ctx.createGain();
    const d1 = ctx.createDelay(0.1);
    d1.delayTime.value = 0.029;
    const d2 = ctx.createDelay(0.1);
    d2.delayTime.value = 0.047;
    const fb = ctx.createGain();
    fb.gain.value = 0.24;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2400;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    delayIn.connect(d1);
    d1.connect(lp);
    lp.connect(d2);
    d2.connect(fb);
    fb.connect(d1);
    lp.connect(wet);
    d2.connect(wet);
    wet.connect(comp);
    reverb = delayIn;
  } else {
    const conv = ctx.createConvolver();
    conv.buffer = createRoomImpulse(ctx);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.2;
    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = "lowpass";
    reverbFilter.frequency.value = 2800;
    conv.connect(reverbFilter);
    reverbFilter.connect(reverbReturn);
    reverbReturn.connect(comp);
    reverb = conv;
  }

  const tubeCurve = makeTubeOverdriveCurve(18);
  function createGuitarChannel(panValue: number): GainNode {
    const input = ctx.createGain();
    input.gain.value = 0.9;

    const preHp = ctx.createBiquadFilter();
    preHp.type = "highpass";
    preHp.frequency.value = 95;

    const shaper = ctx.createWaveShaper();
    shaper.curve = tubeCurve;
    shaper.oversample = isMobile ? "none" : "2x";

    const lowBody = ctx.createBiquadFilter();
    lowBody.type = "peaking";
    lowBody.frequency.value = 230;
    lowBody.gain.value = 3.2;
    lowBody.Q.value = 1.0;

    const midBite = ctx.createBiquadFilter();
    midBite.type = "peaking";
    midBite.frequency.value = 1550;
    midBite.gain.value = 4.8;
    midBite.Q.value = 1.1;

    const cabLp = ctx.createBiquadFilter();
    cabLp.type = "lowpass";
    cabLp.frequency.value = 3500;
    cabLp.Q.value = 0.75;

    const outGain = ctx.createGain();
    outGain.gain.value = 0.36;

    input.connect(preHp);
    preHp.connect(shaper);
    shaper.connect(lowBody);
    lowBody.connect(midBite);
    midBite.connect(cabLp);
    cabLp.connect(outGain);

    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panValue;
      outGain.connect(panner);
      panner.connect(comp);
      panner.connect(reverb);
    } else {
      outGain.connect(comp);
      outGain.connect(reverb);
    }

    return input;
  }

  const guitarL = createGuitarChannel(-0.36);
  const guitarR = createGuitarChannel(0.36);

  const bassBus = ctx.createGain();
  bassBus.gain.value = 0.45;
  const bassLp = ctx.createBiquadFilter();
  bassLp.type = "lowpass";
  bassLp.frequency.value = 460;
  bassBus.connect(bassLp);
  bassLp.connect(comp);

  const noiseBuf = createNoiseBuffer(ctx, 1.0);

  function playPickAttack(target: GainNode, t: number, gain = 0.2) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2600;
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
    src.connect(bp);
    bp.connect(g);
    g.connect(target);
    src.start(t);
    src.stop(t + 0.02);
  }

  // Lean stereo double-tracked power chord (1 oscillator per string per side = 6–8 nodes total)
  function playPowerChord(
    freqs: readonly number[],
    startTime: number,
    duration: number,
    vol = 0.32,
  ) {
    const channels: [GainNode, number, number][] = [
      [guitarL, 0, 1.0],
      [guitarR, 0.0055, 1.0024],
    ];

    for (const [bus, offset, detuneMul] of channels) {
      const t = startTime + offset;
      playPickAttack(bus, t, vol * 0.6);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.007);
      env.gain.exponentialRampToValueAtTime(
        Math.max(0.001, vol * 0.62),
        t + duration * 0.78,
      );
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      env.connect(bus);

      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(freqs[i] * detuneMul, t);
        osc.connect(env);
        osc.start(t);
        osc.stop(t + duration + 0.02);
      }
    }
  }

  function playLeadNote(
    freq: number,
    startTime: number,
    duration: number,
    opts?: { bendTo?: number; bendRelease?: boolean; vol?: number },
  ) {
    const vol = opts?.vol ?? 0.36;
    const targets: [GainNode, number][] = [
      [guitarL, 0],
      [guitarR, 0.004],
    ];
    for (const [bus, off] of targets) {
      const t = startTime + off;
      playPickAttack(bus, t, 0.22);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.006);
      env.gain.exponentialRampToValueAtTime(
        Math.max(0.001, vol * 0.72),
        t + duration * 0.75,
      );
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      env.connect(bus);

      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);

      if (opts?.bendTo) {
        osc.frequency.exponentialRampToValueAtTime(
          opts.bendTo,
          t + duration * 0.45,
        );
        if (opts.bendRelease) {
          osc.frequency.exponentialRampToValueAtTime(
            freq,
            t + duration * 0.85,
          );
        }
      }

      osc.connect(env);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }
  }

  function playMutedScratch(t: number, accent = false) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = accent ? 1900 : 2400;
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.36 : 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
    src.connect(bp);
    bp.connect(g);
    g.connect(guitarL);
    g.connect(guitarR);
    src.start(t);
    src.stop(t + 0.055);
  }

  function playBass(freq: number, t: number, duration: number, vol = 0.68) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(
      Math.max(0.001, vol * 0.6),
      t + duration * 0.8,
    );
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(g);
    g.connect(bassBus);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playKick(t: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(0.85, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(comp);
    osc.start(t);
    osc.stop(t + 0.22);

    const click = ctx.createBufferSource();
    click.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2000;
    bp.Q.value = 1.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.18, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    click.connect(bp);
    bp.connect(cg);
    cg.connect(comp);
    click.start(t);
    click.stop(t + 0.022);
  }

  function playSnare(t: number) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1350;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.46, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(comp);
    ng.connect(reverb);
    noise.start(t);
    noise.stop(t + 0.19);

    const shell = ctx.createOscillator();
    const sg = ctx.createGain();
    shell.type = "triangle";
    shell.frequency.setValueAtTime(205, t);
    shell.frequency.exponentialRampToValueAtTime(122, t + 0.075);
    sg.gain.setValueAtTime(0.42, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    shell.connect(sg);
    sg.connect(comp);
    sg.connect(reverb);
    shell.start(t);
    shell.stop(t + 0.13);
  }

  function playHat(t: number, accent = false) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.18 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
    noise.connect(hp);
    hp.connect(g);
    g.connect(comp);
    noise.start(t);
    noise.stop(t + 0.055);
  }

  function playCrash(t: number) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 4200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    noise.connect(hp);
    hp.connect(g);
    g.connect(comp);
    g.connect(reverb);
    noise.start(t);
    noise.stop(t + 0.9);
  }

  const E5 = [82.41, 123.47, 164.81, 329.63] as const;
  const D5 = [146.83, 220.0, 293.66] as const;
  const A5 = [110.0, 164.81, 220.0] as const;
  const CLIMB_NOTES = [123.47, 82.41, 123.47, 92.5, 123.47, 98.0, 103.83] as const;

  const BPM = 94;
  const BEAT = 60 / BPM;
  const EIGHTH = BEAT / 2;
  const SIXTEENTH = BEAT / 4;

  // Step counter: -16..-1 = 1-bar muted scratch intro, then 0..63 (4-bar loop forever)
  let step = -16;
  let nextStepTime = ctx.currentTime + 0.06;
  let stopped = false;

  function scheduleStep(s: number, t: number) {
    // 1-bar intro (steps -16..-1): muted guitar scratch on every eighth note
    if (s < 0) {
      const introStep = s + 16;
      if (introStep % 2 === 0) {
        playMutedScratch(t, introStep % 4 === 0);
      }
      return;
    }

    const bar = Math.floor(s / 16); // 0, 1, 2, 3
    const st = s % 16; // 0..15 within bar

    // Driving 4/4 drums on every bar
    if (s === 0) playCrash(t);
    if (st === 0 || st === 8) playKick(t);
    if (st === 4 || st === 12) playSnare(t);
    if (st % 2 === 0) playHat(t, st % 4 === 0);

    // Bars 0 & 2: Main riff (E5 -> D5-D5-D5 -> A5-A5-A5)
    if (bar === 0 || bar === 2) {
      if (st === 0) {
        playPowerChord(E5, t, BEAT * 1.45, 0.34);
        playBass(82.41, t, BEAT * 1.45, 0.72);
      } else if (st === 8) {
        playPowerChord(D5, t, SIXTEENTH * 0.9, 0.3);
        playBass(73.42, t, BEAT * 0.85, 0.65);
      } else if (st === 9) {
        playPowerChord(D5, t, SIXTEENTH * 0.9, 0.3);
      } else if (st === 10) {
        playPowerChord(D5, t, EIGHTH * 1.15, 0.34);
      } else if (st === 12) {
        playPowerChord(A5, t, SIXTEENTH * 0.9, 0.3);
        playBass(55.0, t, BEAT * 1.35, 0.7);
      } else if (st === 13) {
        playPowerChord(A5, t, SIXTEENTH * 0.9, 0.3);
      } else if (st === 14) {
        playPowerChord(A5, t, BEAT * 0.9, 0.34);
      }
      return;
    }

    // Bar 1: Pentatonic blues turnaround (G4-E4-D4-B3-A3 bend-G3)
    if (bar === 1) {
      if (st === 6) playLeadNote(392.0, t, SIXTEENTH * 1.15);
      else if (st === 7) playLeadNote(329.63, t, SIXTEENTH * 1.15);
      else if (st === 8) {
        playLeadNote(293.66, t, SIXTEENTH * 1.15);
        playBass(55.0, t, BEAT * 1.5, 0.62);
      } else if (st === 9) playLeadNote(246.94, t, SIXTEENTH * 1.15);
      else if (st === 10) {
        playLeadNote(220.0, t, EIGHTH * 1.35, {
          bendTo: 246.94,
          bendRelease: true,
          vol: 0.38,
        });
      } else if (st === 13) {
        playLeadNote(196.0, t, EIGHTH * 1.2, {
          bendTo: 205.0,
          vol: 0.35,
        });
      }
      return;
    }

    // Bar 3: Iconic chromatic bass/guitar climb (B2-E2-B2-F#2-B2-G2-G#2)
    if (bar === 3 && st >= 2 && st % 2 === 0) {
      const idx = (st - 2) / 2;
      const f = CLIMB_NOTES[idx];
      if (f) {
        playLeadNote(f, t, EIGHTH * 0.95, { vol: 0.38 });
        playBass(f, t, EIGHTH * 0.95, 0.74);
      }
    }
  }

  // Lookahead pump: schedules 350ms ahead every 40ms, auto-recovering if mobile timers throttle
  const LOOKAHEAD_SEC = 0.35;
  function tick() {
    if (stopped || ctx.state === "closed") return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    // Recover smoothly if the browser throttled timers while backgrounded
    if (nextStepTime < ctx.currentTime - 0.1) {
      nextStepTime = ctx.currentTime + 0.05;
    }
    while (nextStepTime < ctx.currentTime + LOOKAHEAD_SEC) {
      scheduleStep(step, nextStepTime);
      nextStepTime += SIXTEENTH;
      step = step < 0 ? step + 1 : (step + 1) % 64;
    }
  }

  tick();
  const timerId = window.setInterval(tick, 40);

  return {
    setMuted(muted: boolean) {
      if (stopped || ctx.state === "closed") return;
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.58, ctx.currentTime, 0.03);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timerId);
      const safeClose = () => {
        if (ctx.state !== "closed") {
          void ctx.close().catch(() => {});
        }
      };
      try {
        if (ctx.state !== "closed") {
          masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
        }
        window.setTimeout(safeClose, 80);
      } catch {
        safeClose();
      }
    },
  };
}
