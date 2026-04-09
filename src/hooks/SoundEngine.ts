import { useMemo, useEffect } from 'react';
import { Howl } from 'howler';

export type SoundTheme = 'zen' | 'nature' | 'lofi';

const SOUND_URLS = {
  zen: {
    pingNormal: 'https://cdn.freesound.org/previews/411/411420_5121236-lq.mp3',
    pingHigh: 'https://cdn.freesound.org/previews/336/336829_5739601-lq.mp3',
    pingLow: 'https://cdn.freesound.org/previews/173/173932_3112430-lq.mp3',
    shimmer: 'https://cdn.freesound.org/previews/320/320655_5260872-lq.mp3',
    hum: 'https://cdn.freesound.org/previews/448/448602_9159316-lq.mp3'
  },
  nature: {
    pingNormal: 'https://cdn.freesound.org/previews/411/411088_5121236-lq.mp3', 
    pingHigh: 'https://cdn.freesound.org/previews/316/316847_4939262-lq.mp3', 
    pingLow: 'https://cdn.freesound.org/previews/398/398188_7586526-lq.mp3', 
    shimmer: 'https://cdn.freesound.org/previews/514/514210_8600860-lq.mp3', 
    hum: 'https://cdn.freesound.org/previews/174/174763_321967-lq.mp3' 
  },
  lofi: {
    pingNormal: 'https://cdn.freesound.org/previews/520/520610_10795415-lq.mp3', // click/pop
    pingHigh: 'https://cdn.freesound.org/previews/513/513470_10388065-lq.mp3', // low kick/thump
    pingLow: 'https://cdn.freesound.org/previews/607/607062_13333333-lq.mp3', // high vinyl scratch / synth pluck
    shimmer: 'https://cdn.freesound.org/previews/403/403014_5121236-lq.mp3', // tape rewind/swoosh
    hum: 'https://cdn.freesound.org/previews/143/143525_2604680-lq.mp3' // vinyl crackle loop
  }
};

export const useSoundEngine = (theme: SoundTheme = 'zen') => {
  const sounds = useMemo(() => {
    const urls = SOUND_URLS[theme];
    return {
      pingNormal: new Howl({ src: [urls.pingNormal], volume: 0.5 }),
      pingHigh: new Howl({ src: [urls.pingHigh], volume: 0.6 }),
      pingLow: new Howl({ src: [urls.pingLow], volume: 0.4 }),
      shimmer: new Howl({ src: [urls.shimmer], volume: 0.4 }),
      hum: new Howl({ src: [urls.hum], volume: 0.7 })
    };
  }, [theme]);

  useEffect(() => {
    return () => {
      Object.values(sounds).forEach(howl => howl.unload());
    };
  }, [sounds]);

  const playPing = (priority: 'high' | 'normal' | 'low') => {
    if (priority === 'high' && sounds.pingHigh.state() === 'loaded') {
      sounds.pingHigh.play();
    } else if (priority === 'low' && sounds.pingLow.state() === 'loaded') {
      sounds.pingLow.play();
    } else if (sounds.pingNormal.state() === 'loaded') {
      sounds.pingNormal.play();
    }
  };

  const playNote = (radius: number, velocity: number) => {
    // Only play if the collision momentum is noticeably strong
    if (velocity < 1.5) return;
    
    let soundToPlay = sounds.pingNormal;
    if (radius < 50) soundToPlay = sounds.pingLow;
    else if (radius > 80) soundToPlay = sounds.pingHigh;

    if (soundToPlay.state() === 'loaded') {
      const id = soundToPlay.play();
      const baseVol = 0.5; 
      const impactVol = Math.min(Math.max((velocity - 1.5) * 0.05, 0.1), 1.0) * baseVol;
      soundToPlay.volume(impactVol, id);
    }
  };

  const playShimmer = () => {
    if (sounds.shimmer.state() === 'loaded') sounds.shimmer.play();
  };

  const playHum = () => {
    if (sounds.hum.state() === 'loaded') sounds.hum.play();
  };

  return { playPing, playNote, playShimmer, playHum };
};
