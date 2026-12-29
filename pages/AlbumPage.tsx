import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Cadre, { Attente } from '../components/Cadre';
import Gravure from '../components/Gravure';
import Verrou from '../components/Verrou';
import { useEtagere } from '../utils/etagere';
import { enTemps } from '../utils/gmusic';

const AlbumPage: React.FC = () => {
  const { album: slug } = useParams();
  const { etagere, erreur } = useEtagere();
  const album = etagere?.rayons.find((r) => r.genre === 'album' && r.slug === slug);
  return (
    <Cadre titre={album?.titre ?? 'Album'}>
      <nav className="retour"><Link to="/">Toutes les partitions</Link></nav>
      {!etagere && <Attente erreur={erreur} />}
      {etagere && !album && <><h1>Album introuvable</h1><p>Cet album n'est pas sur l'étagère. <Link to="/">Voir toutes les partitions</Link>.</p></>}
      {album && <h1>{album.titre}</h1>}
      {album && !album.ouvert && <Verrou genre="album" />}
      {album?.ouvert && (
        <ul className="pieces">
          {album.pieces.map((p) => (
            <li key={p.slug}>
              <h2><Link to={`/piece/${p.slug}`}>{p.title}</Link></h2>
              <Gravure abc={p.incipit} titre={p.title} incipit />
              <p>{p.description} <span className="duree">Durée : {enTemps(p.duration)}.</span></p>
            </li>
          ))}
        </ul>
      )}
    </Cadre>
  );
};

export default AlbumPage;
