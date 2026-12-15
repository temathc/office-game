function playLayer(audio, source, start, duration, volume, attack, output = source) {
  const end = start + duration;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, end - .004);
  gain.gain.linearRampToValueAtTime(0, end);
  output.connect(gain);
  gain.connect(audio.destination);
  source.start(start);
  source.stop(end);
}

function tone(audio, start, {
  wave, pitch, finalPitch = pitch, duration, volume, attack = .005,
}) {
  const source = audio.createOscillator();
  source.type = wave;
  source.frequency.setValueAtTime(pitch, start);
  source.frequency.exponentialRampToValueAtTime(finalPitch, start + duration);
  playLayer(audio, source, start, duration, volume, attack);
}

function noise(audio, start, {
  type, pitch, finalPitch = pitch, duration, volume, attack = .005,
}) {
  const source = audio.createBufferSource();
  const length = Math.ceil(audio.sampleRate * duration);
  source.buffer = audio.createBuffer(1, length, audio.sampleRate);
  const samples = source.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(pitch, start);
  filter.frequency.exponentialRampToValueAtTime(finalPitch, start + duration);
  source.connect(filter);
  playLayer(audio, source, start, duration, volume, attack, filter);
}

export function playActionSound(audio, id) {
  if (audio?.state !== "running") return;
  const start = audio.currentTime;

  switch (id) {
    case "prank-song":
      for (const [i,pitch] of [392,392,330,294,330,392,523,494,392,330,294,262,294,330,294,262].entries()) {
        tone(audio,start + i*.14,{wave:"square",pitch,duration:.12,volume:.019});
        if (!(i%2)) tone(audio,start+i*.14,{wave:"triangle",pitch:pitch/4,duration:.25,volume:.05});
      }
      break;
    case "tea":
      noise(audio, start + .16, {
        type: "bandpass", pitch: 580, finalPitch: 1350, duration: .67, volume: .075, attack: .12,
      });
      tone(audio, start + .83, {
        wave: "sine", pitch: 1240, finalPitch: 1030, duration: .14, volume: .047,
      });
      tone(audio, start + .85, {
        wave: "sine", pitch: 1880, duration: .095, volume: .025,
      });
      break;
    case "roman":
      tone(audio, start, {
        wave: "triangle", pitch: 115, finalPitch: 40, duration: .18, volume: .22, attack: .002,
      });
      noise(audio, start, {
        type: "lowpass", pitch: 680, finalPitch: 150, duration: .1, volume: .15, attack: .002,
      });
      break;
    case "oleg":
      tone(audio, start, {
        wave: "triangle", pitch: 94, finalPitch: 61, duration: .42, volume: .035, attack: .09,
      });
      noise(audio, start + .08, {
        type: "bandpass", pitch: 430, finalPitch: 245, duration: .48, volume: .14, attack: .14,
      });
      break;
    case "yarik":
      tone(audio, start, {
        wave: "triangle", pitch: 390, finalPitch: 620, duration: .16, volume: .065, attack: .04,
      });
      tone(audio, start + .12, {
        wave: "triangle", pitch: 580, finalPitch: 260, duration: .19, volume: .05, attack: .025,
      });
      noise(audio, start + .13, {
        type: "lowpass", pitch: 940, finalPitch: 275, duration: .55, volume: .13, attack: .16,
      });
      break;
    case "andrey":
    case "sasha":
      noise(audio, start, {
        type: "highpass", pitch: 2300, finalPitch: 3500, duration: .044, volume: .2, attack: .002,
      });
      noise(audio, start + .16, {
        type: "bandpass", pitch: 1150, finalPitch: 620, duration: .42, volume: .16, attack: .08,
      });
      break;
    case "pasha":
      tone(audio, start, {
        wave: "triangle", pitch: 72, finalPitch: 164, duration: .57, volume: .05, attack: .17,
      });
      noise(audio, start + .05, {
        type: "bandpass", pitch: 290, finalPitch: 820, duration: .61, volume: .1, attack: .19,
      });
      break;
    case "artem":
      for (const [index, pitch] of [392, 523.25, 659.25].entries()) {
        tone(audio, start + index * .075, {
          wave: "square", pitch, duration: .09, volume: .042,
        });
      }
      break;
    case "yura":
      tone(audio, start, {
        wave: "sine", pitch: 285, finalPitch: 205, duration: .098, volume: .028, attack: .012,
      });
      break;
    case "chat":
      tone(audio, start, {
        wave: "sine", pitch: 415, finalPitch: 485, duration: .09, volume: .032,
      });
      tone(audio, start + .07, {
        wave: "sine", pitch: 595, finalPitch: 530, duration: .12, volume: .026,
      });
      break;
    case "high-five":
      noise(audio, start, {
        type: "bandpass", pitch: 1220, finalPitch: 510, duration: .095, volume: .14, attack: .002,
      });
      tone(audio, start, {
        wave: "triangle", pitch: 160, finalPitch: 72, duration: .075, volume: .075, attack: .003,
      });
      break;
  }
}
