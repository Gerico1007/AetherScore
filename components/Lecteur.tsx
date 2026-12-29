import React, { useRef, useState } from 'react';
import { enTemps } from '../utils/gmusic';

const Lecteur: React.FC<{ src: string; titre: string; duree: number }> = ({ src, titre, duree }) => {
  const audio = useRef<HTMLAudioElement>(null);
  const [joue, setJoue] = useState(false);
  const [temps, setTemps] = useState(0);
  const [total, setTotal] = useState(duree);
  const [erreur, setErreur] = useState(false);

  const basculer = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setErreur(true));
    else a.pause();
  };

  return (
    <div className="lecteur">
      <audio ref={audio} src={src} preload="metadata"
        onPlay={() => { setJoue(true); setErreur(false); }} onPause={() => setJoue(false)}
        onEnded={() => { setJoue(false); if (audio.current) audio.current.currentTime = 0; }}
        onTimeUpdate={(e) => setTemps(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setTotal(e.currentTarget.duration)}
        onError={() => setErreur(true)} />
      <button type="button" className="jouer" onClick={basculer}>{joue ? 'Pause' : 'Écouter'}</button>
      <input type="range" min={0} max={total} step={0.1} value={Math.min(temps, total)}
        aria-label={`Position dans ${titre}`} aria-valuetext={`${enTemps(temps)} sur ${enTemps(total)}`}
        style={{ '--avance': `${(temps / total) * 100}%` } as React.CSSProperties}
        onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); setTemps(Number(e.target.value)); }} />
      <span className="temps">{enTemps(temps)} / {enTemps(total)}</span>
      {erreur && <p className="erreur" role="alert">Ce navigateur n'a pas pu jouer le MP3. Téléchargez-le plus bas pour l'écouter.</p>}
    </div>
  );
};

export default Lecteur;
