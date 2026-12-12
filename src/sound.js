let audio,
  beat = 0,
  tune = 0,
  beatAt = 0;
const effects = {
  step: [130],
  door: [130, 92, 65],
  get: [660, 880, 1320],
  switch: [392, 523, 784, 1046],
  hit: [180, 95, 61],
  no: [180, 137],
  win: [392, 523, 659, 784, 988, 1046],
};
function tone(freq, length, gain, delay = 0, type = 'triangle') {
  if (!audio || gain <= 0) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime + delay;
  o.type = type;
  o.frequency.value = freq;
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(gain, t + 0.018);
  v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v);
  v.connect(audio.destination);
  o.start(t);
  o.stop(t + length + 0.02);
}
function fx(k) {
  effects[k].forEach((n, i) =>
    tone(
      n,
      k === 'step' ? 0.06 : k === 'win' ? 0.49 : 0.18,
      prefs.fx * (k === 'step' ? 0.0006 : 0.002),
      i * (k === 'win' ? 0.12 : 0.06),
      k === 'door' ? 'square' : 'triangle',
    ),
  );
}
function soundOn() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}
document.addEventListener('pointerdown', soundOn);
document.addEventListener('keydown', soundOn);
setInterval(() => {
  if (!audio || document.hidden || !prefs.music || audio.currentTime < beatAt) return;
  const notes = score[tune],
    j = beat % 16,
    n = notes[j] + [0, 3, 5, 0, -2, 0, 5, 3][Math.floor(beat / 16) % 8];
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  tone(hz(n), 1.2, prefs.music * 0.0016);
  if (beat % 4 === 0) tone(hz(n - 12), 2.1, prefs.music * 0.0018, 0, 'sine');
  if ([2, 5, 9, 14].includes(j)) tone(hz(n + 12), 1.6, prefs.music * 0.00095, 0.04, 'sine');
  beat++;
  beatAt = audio.currentTime + [0.36, 0.31, 0.39, 0.26, 0.42, 0.34, 0.17][tune];
}, 40);
