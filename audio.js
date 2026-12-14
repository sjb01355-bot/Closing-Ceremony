const partyAudio = (() => {
  let context, timer, note = 0, settings;
  const music = [262, 330, 392, 330, 294, 349, 440, 349, 330, 392, 494, 392, 294, 349, 392, 294];
  const effects = {
    start: [392, 494, 587], roll: [330, 392], step: [470], land: [330, 495],
    coin: [660, 880], star: [523, 659, 784, 1047], penalty: [220, 147],
    event: [349, 523], item: [440, 587, 740], mini: [392, 392, 784],
    final: [392, 494, 587, 784], win: [523, 659, 784, 1047, 1318], reverse: [330, 440, 660]
  };
  function tone(frequency, start, duration, volume, type) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(Math.max(.0001, volume), start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
  function update(next) {
    settings = next;
    if (timer && (next.muted || !next.music)) {
      clearInterval(timer);
      timer = undefined;
    }
    if (!timer && context && !next.muted && next.music) {
      timer = setInterval(() => {
        if (context.state === 'running') tone(music[note++ % music.length], context.currentTime, .27, settings.music * .00065, 'sine');
      }, 310);
    }
  }
  function enable() {
    try {
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (settings) update(settings);
    } catch { /* Audio is optional on this device. */ }
  }
  function play(name) {
    if (!context || context.state !== 'running' || settings?.muted || !settings?.sound) return;
    const melody = effects[name] ?? effects.event;
    melody.forEach((frequency, i) => tone(frequency, context.currentTime + i * .085, .15, settings.sound * .001, 'triangle'));
  }
  return {enable, update, play};
})();
