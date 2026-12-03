const eighth = 0.207;
const melody = [
  [64,2],[64,2],[64,4], [64,2],[64,2],[64,4],
  [64,2],[67,2],[60,3],[62,1],[64,8],
  [65,2],[65,2],[65,3],[65,1],[65,2],[64,2],[64,2],[64,1],[64,1],
  [64,2],[62,2],[62,2],[64,2],[62,4],[67,4],
  [64,2],[64,2],[64,4], [64,2],[64,2],[64,4],
  [64,2],[67,2],[60,3],[62,1],[64,8],
  [65,2],[65,2],[65,3],[65,1],[65,2],[64,2],[64,2],[64,1],[64,1],
  [67,2],[67,2],[65,2],[62,2],[60,8]
];

const chords = [
  [48, 55, 60, 64], [48, 55, 60, 64], [48, 55, 60, 64], [48, 55, 60, 64],
  [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [43, 55, 59, 65],
  [48, 55, 60, 64], [48, 55, 60, 64], [48, 55, 60, 64], [48, 55, 60, 64],
  [53, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 65], [48, 55, 60, 64]
];

function makeInstrument(context, output) {
  const room = context.createConvolver();
  const roomLevel = context.createGain();
  roomLevel.gain.value = .24;
  room.connect(roomLevel).connect(output);
  const frames = Math.floor(context.sampleRate * .62);
  const response = context.createBuffer(2, frames, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = response.getChannelData(channel);
    for (let i = 0; i < frames; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 3;
  }
  room.buffer = response;
  const samples = new Map();

  return function strike(pitch, time, strength) {
    if (!samples.has(pitch)) {
      const rate = context.sampleRate;
      const bell = pitch >= 72;
      const buffer = context.createBuffer(1, Math.floor(rate * (bell ? 1.25 : .88)), rate);
      const data = buffer.getChannelData(0);
      const frequency = 440 * 2 ** ((pitch - 69) / 12);
      const partials = bell
        ? [[1, 1, 3.7], [2.01, .21, 6.4], [3.02, .082, 9], [4.17, .048, 12], [5.41, .022, 19]]
        : [[1, 1, 4.5], [2, .21, 8], [3.01, .075, 13]];
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        let value = 0;
        for (const [ratio, level, decay] of partials) {
          value += level * Math.sin(2 * Math.PI * frequency * ratio * t) * Math.exp(-t * decay);
        }
        const attack = Math.min(1, t * (bell ? 125 : 80));
        data[i] = value * attack * .39;
      }
      samples.set(pitch, buffer);
    }
    const note = context.createBufferSource();
    const level = context.createGain();
    note.buffer = samples.get(pitch);
    level.gain.value = strength;
    note.connect(level).connect(output);
    level.connect(room);
    note.start(time);
    return note;
  };
}

function makeChoir(context, output) {
  const voices = new Map();

  return function sing(pitch, time, duration, strength) {
    const fundamental = 440 * 2 ** ((pitch - 69) / 12);
    if (!voices.has(pitch)) {
      const harmonics = 18;
      const sine = new Float32Array(harmonics);
      const cosine = new Float32Array(harmonics);
      for (let harmonic = 1; harmonic < harmonics; harmonic++) {
        const hz = fundamental * harmonic;
        const vowel = Math.exp(-(((hz - 750) / 280) ** 2))
          + .38 * Math.exp(-(((hz - 1450) / 430) ** 2))
          + .15 * Math.exp(-(((hz - 2850) / 540) ** 2));
        sine[harmonic] = (vowel + .12) / harmonic ** .8;
      }
      voices.set(pitch, context.createPeriodicWave(cosine, sine));
    }

    const envelope = context.createGain();
    const vowel = context.createBiquadFilter();
    vowel.type = "lowpass";
    vowel.frequency.setValueAtTime(1050, time);
    vowel.frequency.linearRampToValueAtTime(2200, time + .07);
    vowel.frequency.linearRampToValueAtTime(1500, time + duration);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.linearRampToValueAtTime(strength, time + .07);
    envelope.gain.linearRampToValueAtTime(strength * .72, time + duration * .88);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration + .09);
    vowel.connect(envelope).connect(output);

    let lastVoice;
    for (const cents of [-7, 3, 10]) {
      const voice = context.createOscillator();
      voice.setPeriodicWave(voices.get(pitch));
      voice.frequency.value = fundamental;
      voice.detune.value = cents;
      voice.connect(vowel);
      voice.start(time + (cents + 7) * .0007);
      voice.stop(time + duration + .1);
      lastVoice = voice;
    }
    return lastVoice;
  };
}

function burst(context, output, time) {
  const length = Math.floor(context.sampleRate * .26);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) {
    samples[index] = (Math.random() * 2 - 1) * Math.exp(-7 * index / length);
  }
  const noise = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const level = context.createGain();
  noise.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = 540;
  level.gain.value = .24;
  noise.connect(filter).connect(level).connect(output);
  noise.start(time);
}

export function startChristmasAudio(burstTimes, revealed) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;

  const control = document.createElement("button");
  control.type = "button";
  control.className = "fab-option-btn christmas-audio";
  control.textContent = "Pausar música";
  control.hidden = true;
  document.getElementById("fab-menu-panel").appendChild(control);
  let context;
  let finished = false;
  let pausePending = false;

  async function play(initialEntry) {
    control.disabled = true;
    try {
      context = new Audio();
      const output = context.createGain();
      output.gain.value = .42;
      output.connect(context.destination);
      await context.resume();
      const start = context.currentTime + .03;

      if (initialEntry) {
        burstTimes.forEach(offset => burst(context, output, start + offset));
        await revealed;
      }

      const strike = makeInstrument(context, output);
      const sing = makeChoir(context, output);
      const entrance = context.currentTime + .14;
      let cursor = entrance;
      let lastNote;
      for (const [index, [pitch, beats]] of melody.entries()) {
        const duration = beats * eighth;
        const strength = beats >= 4 ? .13 : .11;
        lastNote = sing(pitch + 7, cursor, duration * .82, strength);
        strike(pitch + 19, cursor + .014, index % 4 === 0 ? .25 : .15);
        cursor += duration;
      }
      for (const [bar, pitches] of chords.entries()) {
        pitches.forEach((pitch, index) => {
          const time = entrance + (bar * 8 + index * 2) * eighth;
          if (time < cursor) strike(pitch + 7, time, index === 0 ? .27 : .20);
        });
        for (const beat of [1, 3, 5, 7]) {
          const time = entrance + (bar * 8 + beat) * eighth;
          if (time < cursor) strike(91 + (beat % 4 === 1 ? 5 : 0), time, .085);
        }
      }
      finished = false;
      control.textContent = "Pausar música";
      control.hidden = false;
      lastNote.addEventListener("ended", () => {
        finished = true;
        control.textContent = "Repetir música";
        if (context.state !== "closed") void context.close().catch(() => {});
      }, { once: true });
    } catch {
      if (context && context.state !== "closed") void context.close().catch(() => {});
      finished = true;
      control.textContent = "Reproducir música";
      control.hidden = false;
    } finally {
      control.disabled = false;
    }
  }

  control.addEventListener("click", async () => {
    if (finished) {
      void play(false);
      return;
    }
    if (pausePending) return;
    pausePending = true;
    try {
      if (context.state === "running") {
        await context.suspend();
        control.textContent = "Reanudar música";
      } else {
        await context.resume();
        control.textContent = "Pausar música";
      }
    } catch {
      finished = true;
      control.textContent = "Reproducir música";
    } finally {
      pausePending = false;
    }
  });
  void play(true);
}
