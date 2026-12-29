import React from 'react';
import { Link } from 'react-router-dom';
import Cadre, { Attente } from '../components/Cadre';
import { enAlbums, useCatalogue } from '../utils/gmusic';

const AlbumsPage: React.FC = () => {
  const { valeur, erreur } = useCatalogue();
  return (
    <Cadre titre="Partitions">
      <h1>Partitions</h1>
      <p className="chapeau">Chaque pièce se lit et s'écoute ici, puis s'emporte : le PDF pour imprimer, le MIDI pour le téléphone.</p>
      {!valeur && <Attente erreur={erreur} />}
      {valeur?.compositions.length === 0 && <p className="attente">Aucune pièce n'est encore sur l'étagère.</p>}
      {valeur && enAlbums(valeur.compositions).map((a) => (
        <section key={a.slug} className="tablette">
          <h2><Link to={`/album/${a.slug}`}>{a.title}</Link></h2>
          <ul>
            {a.pieces.map((p) => <li key={p.slug}><Link to={`/piece/${p.slug}`}>{p.title}</Link></li>)}
          </ul>
        </section>
      ))}
      {!!valeur?.documents.length && (
        <section className="documents">
          <h2>À imprimer aussi</h2>
          <ul>
            {valeur.documents.map((d) => <li key={d.url}><a href={d.url}>{d.title}</a> {d.description}</li>)}
          </ul>
        </section>
      )}
    </Cadre>
  );
};

export default AlbumsPage;
