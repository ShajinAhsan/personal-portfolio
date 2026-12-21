/**
 * Studio-voiced Web Audio API rock synthesizer inspired by AC/DC's "Back in Black" (94 BPM).
 * Features:
 * - Stereo double-tracked Marshall-style crunch guitars (pick transient + asymmetric tube overdrive + 4x12 cab EQ)
 * - Locked-in rock bass guitar
 * - Punchy Phil Rudd-style kick, crack snare, crash cymbal, and muted intro guitar scratches
 * - Procedural studio room ConvolverNode reverb + master bus compressor
 * Zero external files, zero network calls, starts synchronously inside a click gesture.
 */

export interface RiffPlayer {
  setMuted: (muted: boolean) => void;
  stop: () => void;
}

/** Asymmetric soft-clipping tube overdrive curve (warm even harmonics, no digital buzz). */
function makeTubeOverdriveCurve(drive = 22): Float32Array<ArrayBuffer> {
  const samples = 2048;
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

function createNoiseBuffer(ctx: AudioContext, seconds = 1.2): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Procedural tight rock-studio room impulse response (stereo, ~0.42s). */
function createRoomImpulse(ctx: AudioContext): AudioBuffer {
  const duration = 0.42;
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const decay = Math.pow(1 - t, 3.2);
      data[i] = (Math.random() * 2 - 1) * decay * 0.55;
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

  const reverb = ctx.createConvolver();
  reverb.buffer = createRoomImpulse(ctx);
  const reverbReturn = ctx.createGain();
  reverbReturn.gain.value = 0.22;
  const reverbFilter = ctx.createBiquadFilter();
  reverbFilter.type = "lowpass";
  reverbFilter.frequency.value = 2800;
  reverb.connect(reverbFilter);
  reverbFilter.connect(reverbReturn);
  reverbReturn.connect(comp);

  const tubeCurve = makeTubeOverdriveCurve(18);
  function createGuitarChannel(panValue: number): GainNode {
    const input = ctx.createGain();
    input.gain.value = 0.9;

    const preHp = ctx.createBiquadFilter();
    preHp.type = "highpass";
    preHp.frequency.value = 95;

    const shaper = ctx.createWaveShaper();
    shaper.curve = tubeCurve;
    shaper.oversample = "4x";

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
    outGain.gain.value = 0.34;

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
  bassBus.gain.value = 0.42;
  const bassLp = ctx.createBiquadFilter();
  bassLp.type = "lowpass";
  bassLp.frequency.value = 460;
  bassBus.connect(bassLp);
  bassLp.connect(comp);

  const noiseBuf = createNoiseBuffer(ctx, 1.2);

  function playPickAttack(target: GainNode, t: number, gain = 0.22) {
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

  function playPowerChord(
    freqs: number[],
    startTime: number,
    duration: number,
    vol = 0.3,
  ) {
    const channels: [GainNode, number, number][] = [
      [guitarL, 0, 1.0],
      [guitarR, 0.0055, 1.0022],
    ];

    for (const [bus, offset, detuneMul] of channels) {
      const t = startTime + offset;
      playPickAttack(bus, t, vol * 0.65);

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
        const f = freqs[i] * detuneMul;
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(f, t);

        const osc2 = ctx.createOscillator();
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(f * 0.9985, t);
        const subGain = ctx.createGain();
        subGain.gain.value = 0.45;

        osc.connect(env);
        osc2.connect(subGain);
        subGain.connect(env);

        osc.start(t);
        osc2.start(t);
        osc.stop(t + duration + 0.025);
        osc2.stop(t + duration + 0.025);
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
      playPickAttack(bus, t, 0.24);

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
      osc.stop(t + duration + 0.025);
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

  function playBass(freq: number, t: number, duration: number, vol = 0.65) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq, t);

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.3;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(
      Math.max(0.001, vol * 0.6),
      t + duration * 0.8,
    );
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g);
    osc2.connect(mix2);
    mix2.connect(g);
    g.connect(bassBus);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.02);
    osc2.stop(t + duration + 0.02);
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
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    noise.connect(hp);
    hp.connect(g);
    g.connect(comp);
    g.connect(reverb);
    noise.start(t);
    noise.stop(t + 1.0);
  }

  const E5 = [82.41, 123.47, 164.81, 246.94, 329.63];
  const D5 = [146.83, 220.0, 293.66, 440.0];
  const A5 = [110.0, 164.81, 220.0, 329.63];

  const BPM = 94;
  const BEAT = 60 / BPM;
  const EIGHTH = BEAT / 2;
  const SIXTEENTH = BEAT / 4;
  const BAR = BEAT * 4;

  let stopped = false;
  let loopTimer: number | null = null;

  function scheduleDrumBar(barStart: number, withCrash = false) {
    if (withCrash) playCrash(barStart);
    playKick(barStart);
    playKick(barStart + BEAT * 2);
    playSnare(barStart + BEAT);
    playSnare(barStart + BEAT * 3);
    for (let e = 0; e < 8; e++) {
      playHat(barStart + e * EIGHTH, e % 2 === 0);
    }
  }

  function scheduleCycle(startAt: number) {
    if (stopped) return;

    for (let phrase = 0; phrase < 2; phrase++) {
      const b1 = startAt + phrase * BAR * 2;
      const b2 = b1 + BAR;

      scheduleDrumBar(b1, phrase === 0);

      playPowerChord(E5, b1, BEAT * 1.45, 0.34);
      playBass(82.41, b1, BEAT * 1.45, 0.72);

      const d0 = b1 + BEAT * 2;
      playPowerChord(D5, d0, SIXTEENTH * 0.9, 0.29);
      playPowerChord(D5, d0 + SIXTEENTH, SIXTEENTH * 0.9, 0.29);
      playPowerChord(D5, d0 + EIGHTH, EIGHTH * 1.15, 0.33);
      playBass(73.42, d0, BEAT * 0.85, 0.65);

      const a0 = b1 + BEAT * 3;
      playPowerChord(A5, a0, SIXTEENTH * 0.9, 0.29);
      playPowerChord(A5, a0 + SIXTEENTH, SIXTEENTH * 0.9, 0.29);
      playPowerChord(A5, a0 + EIGHTH, BEAT * 0.9, 0.34);
      playBass(55.0, a0, BEAT * 1.35, 0.7);

      scheduleDrumBar(b2, false);

      if (phrase === 0) {
        const l0 = b2 + BEAT * 1.5;
        playLeadNote(392.0, l0, SIXTEENTH * 1.15);
        playLeadNote(329.63, l0 + SIXTEENTH, SIXTEENTH * 1.15);
        playLeadNote(293.66, l0 + SIXTEENTH * 2, SIXTEENTH * 1.15);
        playLeadNote(246.94, l0 + SIXTEENTH * 3, SIXTEENTH * 1.15);
        playLeadNote(220.0, l0 + BEAT, EIGHTH * 1.35, {
          bendTo: 246.94,
          bendRelease: true,
          vol: 0.38,
        });
        playLeadNote(196.0, l0 + BEAT + EIGHTH * 1.4, EIGHTH * 1.2, {
          bendTo: 205.0,
          vol: 0.35,
        });
        playBass(55.0, b2 + BEAT * 2, BEAT * 1.5, 0.6);
      } else {
        const c0 = b2 + BEAT * 0.5;
        const climb: [number, number][] = [
          [123.47, EIGHTH * 0.95],
          [82.41, EIGHTH * 0.95],
          [123.47, EIGHTH * 0.95],
          [92.5, EIGHTH * 0.95],
          [123.47, EIGHTH * 0.95],
          [98.0, EIGHTH * 0.95],
          [103.83, EIGHTH * 0.95],
        ];
        climb.forEach(([f, dur], idx) => {
          const noteT = c0 + idx * EIGHTH;
          playLeadNote(f, noteT, dur, { vol: 0.38 });
          playBass(f, noteT, dur, 0.72);
        });
      }
    }

    const cycleDuration = BAR * 4;
    const nextStart = startAt + cycleDuration;
    const delayMs = Math.max(200, (nextStart - ctx.currentTime - 0.35) * 1000);
    loopTimer = window.setTimeout(() => scheduleCycle(nextStart), delayMs);
  }

  const t0 = ctx.currentTime + 0.05;
  for (let i = 0; i < 4; i++) {
    playMutedScratch(t0 + i * BEAT, true);
    playMutedScratch(t0 + i * BEAT + EIGHTH, false);
  }
  scheduleCycle(t0 + BAR);

  return {
    setMuted(muted: boolean) {
      if (stopped || ctx.state === "closed") return;
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.58, ctx.currentTime, 0.03);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (loopTimer !== null) {
        window.clearTimeout(loopTimer);
        loopTimer = null;
      }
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
