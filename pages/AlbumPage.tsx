import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Cadre, { Attente } from '../components/Cadre';
import Gravure from '../components/Gravure';
import { enAlbums, enTemps, useCatalogue } from '../utils/gmusic';

const AlbumPage: React.FC = () => {
  const { album: slug } = useParams();
  const { valeur, erreur } = useCatalogue();
  const album = valeur && enAlbums(valeur.compositions).find((a) => a.slug === slug);
  return (
    <Cadre titre={album?.title ?? 'Album'}>
      <nav className="retour"><Link to="/">Toutes les partitions</Link></nav>
      {!valeur && <Attente erreur={erreur} />}
      {valeur && !album && <><h1>Album introuvable</h1><p>Cet album n'est pas sur l'étagère. <Link to="/">Voir toutes les partitions</Link>.</p></>}
      {album && (
        <>
          <h1>{album.title}</h1>
          <ul className="pieces">
            {album.pieces.map((p) => (
              <li key={p.slug}>
                <h2><Link to={`/piece/${p.slug}`}>{p.title}</Link></h2>
                <Gravure abc={p.incipit} titre={p.title} incipit />
                <p>{p.description} <span className="duree">Durée : {enTemps(p.duration)}.</span></p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Cadre>
  );
};

export default AlbumPage;
