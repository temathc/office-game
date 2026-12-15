function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function createOfficeMusic({ root, getAudio, enableAudio, loadTrack, onChange, onError }) {
  const playButton = root.querySelector("#music-play");
  const backwards = root.querySelector("#music-back");
  const forwards = root.querySelector("#music-forward");
  const seekBar = root.querySelector("#music-seek");
  const elapsed = root.querySelector("#music-elapsed");
  const duration = root.querySelector("#music-duration");
  const volume = .32;
  let playing = false;
  let muted = false;
  let position = 0;
  let startedAt;
  let scrubbing = false;
  let request;
  let buffer;
  let source;
  let gain;
  let updateTimer;

  function currentPosition() {
    if (!source) return position;
    return (position + Math.max(0, getAudio().currentTime - startedAt)) % buffer.duration;
  }

  function render() {
    clearTimeout(updateTimer);
    const time = scrubbing ? Number(seekBar.value) : currentPosition();
    elapsed.textContent = formatTime(time);
    duration.textContent = buffer ? formatTime(buffer.duration) : "–:––";
    if (!scrubbing) seekBar.value = String(time);
    seekBar.setAttribute("aria-valuetext", `${formatTime(time)} из ${duration.textContent}`);
    backwards.disabled = forwards.disabled = seekBar.disabled = !buffer;
    const label = playing ? "Пауза" : "Воспроизвести";
    playButton.setAttribute("aria-label", label);
    playButton.title = label;
    playButton.textContent = playing ? "Ⅱ" : "▶";
    if (!root.hidden && source) updateTimer = setTimeout(render, 250);
  }

  function stopSource() {
    if (!source) return;
    source.stop();
    source.disconnect();
    gain.disconnect();
    source = gain = undefined;
  }

  async function syncAudio() {
    const context = getAudio();
    if (!playing || !context || source) return;
    if (!buffer) {
      if (muted) return;
      request ??= loadTrack();
      const pending = request;
      const decoded = await pending;
      if (request === pending) request = undefined;
      if (!decoded) {
        if (playing && !muted) {
          setPlaying(false);
          onError();
        }
        return;
      }
      buffer = decoded;
      seekBar.max = String(buffer.duration);
    }
    if (!playing || source) return;
    gain = context.createGain();
    gain.gain.value = muted ? 0 : volume;
    gain.connect(context.destination);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    startedAt = context.currentTime;
    source.start(startedAt, position);
    render();
  }

  function setPlaying(next) {
    playing = next;
    if (playing) {
      syncAudio();
    } else {
      position = currentPosition();
      stopSource();
    }
    render();
    onChange();
  }

  function seek(time) {
    if (!buffer) return;
    stopSource();
    position = Math.max(0, Math.min(time, buffer.duration - .01));
    syncAudio();
    render();
  }

  playButton.addEventListener("click", () => {
    enableAudio();
    setPlaying(!playing);
  });
  backwards.addEventListener("click", () => seek(currentPosition() - 10));
  forwards.addEventListener("click", () => seek(currentPosition() + 10));
  seekBar.addEventListener("input", () => {
    scrubbing = true;
    render();
  });
  seekBar.addEventListener("change", () => {
    scrubbing = false;
    seek(Number(seekBar.value));
  });

  function toggleSpeaker() {
    root.hidden = false;
    const next = !playing;
    stopSource();
    position = 0;
    scrubbing = false;
    setPlaying(next);
  }

  function setMuted(value) {
    muted = value;
    if (gain) gain.gain.value = muted ? 0 : volume;
    else if (!muted) syncAudio();
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    stopSource();
    position = 0;
    scrubbing = false;
    setPlaying(false);
  }

  return { get playing() { return playing; }, toggleSpeaker, setMuted, close };
}
