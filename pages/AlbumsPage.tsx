import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Cadre, { Attente } from '../components/Cadre';
import { Cadenas, useRaison } from '../components/Verrou';
import { useEtagere, type Rayon } from '../utils/etagere';

const Ferme: React.FC<{ genre: Rayon['genre'] }> = ({ genre }) => <p className="ferme"><Cadenas /> {useRaison(genre)}</p>;

const connexionEchouee = () => new URLSearchParams(window.location.search).get('connexion') === 'echouee';

const AlbumsPage: React.FC = () => {
  const { etagere, erreur } = useEtagere();
  const [echec] = useState(connexionEchouee);
  useEffect(() => {
    if (echec) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, [echec]);
  const albums = etagere?.rayons.filter((r) => r.genre === 'album') ?? [];
  const seules = etagere?.rayons.filter((r) => r.genre === 'piece') ?? [];
  const sansAcces = etagere?.personne && etagere.comptes === 'joints' && !etagere.rayons.some((r) => r.ouvert);
  return (
    <Cadre titre="Partitions">
      <h1>Partitions</h1>
      <p className="chapeau">Chaque pièce se lit et s'écoute ici, puis s'emporte : le PDF pour imprimer, le MIDI pour le téléphone.</p>
      {echec && !etagere?.personne && <p className="erreur" role="alert">La connexion n'a pas abouti. Réessayez.</p>}
      {sansAcces && <p className="erreur" role="status">Vous êtes connecté, mais aucun album n'est encore ouvert à votre compte. C'est Gérico qui les ouvre.</p>}
      {!etagere && <Attente erreur={erreur} />}
      {etagere?.rayons.length === 0 && <p className="attente">Aucune pièce n'est encore sur l'étagère.</p>}
      {albums.map((a) => (
        <section key={a.slug} className="tablette">
          <h2><Link to={`/album/${a.slug}`}>{a.titre}</Link></h2>
          {a.ouvert
            ? <ul>{a.pieces.map((p) => <li key={p.slug}><Link to={`/piece/${p.slug}`}>{p.title}</Link></li>)}</ul>
            : <Ferme genre="album" />}
        </section>
      ))}
      {seules.length > 0 && (
        <section className="tablette">
          <h2><span>Hors album</span></h2>
          <ul>
            {seules.map((s) => <li key={s.slug}><Link to={`/piece/${s.slug}`}>{s.titre}</Link>{!s.ouvert && <Ferme genre="piece" />}</li>)}
          </ul>
        </section>
      )}
      {etagere && (
        <section className="documents">
          <h2>Expérimentation</h2>
          <p><a href="/jamai/melody/">Les mélodies de JamAI</a>, écrites au fil des séances. Elles s'écoutent sans compte.</p>
        </section>
      )}
      {!!etagere?.documents.length && (
        <section className="documents">
          <h2>À imprimer aussi</h2>
          <ul>
            {etagere.documents.map((d) => <li key={d.url}><a href={d.url}>{d.title}</a> {d.description}</li>)}
          </ul>
        </section>
      )}
    </Cadre>
  );
};

export default AlbumsPage;
