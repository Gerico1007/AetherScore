import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Cadre, { Attente } from '../components/Cadre';
import Gravure from '../components/Gravure';
import Lecteur from '../components/Lecteur';
import { enAlbums, enPoids, useCatalogue, useGmusic } from '../utils/gmusic';

const USAGES: Record<string, [string, string]> = {
  pdf: ['PDF', 'pour imprimer'],
  midi: ['MIDI', 'pour une app de musique'],
  mp3: ['MP3', 'pour écouter hors ligne'],
  musicxml: ['MusicXML', 'pour ouvrir la partition dans MuseScore'],
  abc: ['ABC', 'la partition en texte'],
  png: ['Image', 'la partition en image'],
};

const CompositionPage: React.FC = () => {
  const { slug } = useParams();
  const catalogue = useCatalogue();
  const entree = catalogue.valeur?.compositions.find((e) => e.slug === slug);
  const { valeur: ouverte, erreur } = useGmusic(entree);
  const album = entree && enAlbums([entree])[0];
  const mp3 = ouverte?.pieces.find((p) => p.role === 'mp3');

  return (
    <Cadre titre={entree?.title ?? 'Partition'}>
      <nav className="retour">
        {album ? <Link to={`/album/${album.slug}`}>{album.title}</Link> : <Link to="/">Toutes les partitions</Link>}
      </nav>
      {!catalogue.valeur && <Attente erreur={catalogue.erreur} />}
      {catalogue.valeur && !entree && <><h1>Pièce introuvable</h1><p>Cette pièce n'est pas sur l'étagère. <Link to="/">Voir toutes les partitions</Link>.</p></>}
      {entree && (
        <>
          <h1>{entree.title}</h1>
          <p className="credits">{entree.credits}</p>
          <p className="chapeau">{entree.description} En {entree.key}, à {entree.meter}, {String(entree.bpm).replace('.', ',')} à la noire.</p>
          {!ouverte && <Attente erreur={erreur} />}
          {ouverte && (
            <>
              {mp3 && <Lecteur src={mp3.url} titre={entree.title} duree={entree.duration} />}
              <Gravure abc={ouverte.abc} titre={entree.title} />
              <section className="emporter">
                <h2>Emporter</h2>
                <ul>
                  {Object.keys(USAGES).flatMap((role) => ouverte.pieces.filter((p) => p.role === role)).map((p) => (
                    <li key={p.role}>
                      <a href={p.url} download={`${entree.slug}.${p.filename.split('.').pop()}`}>{USAGES[p.role][0]}</a>
                      <span>{USAGES[p.role][1]}</span><span className="poids">{enPoids(p.bytes)}</span>
                    </li>
                  ))}
                  <li>
                    <a href={import.meta.env.BASE_URL + entree.file} download={`${entree.slug}.gmusic`}>.gmusic</a>
                    <span>toutes les pièces dans un seul fichier</span><span className="poids">{enPoids(entree.bytes)}</span>
                  </li>
                </ul>
              </section>
            </>
          )}
        </>
      )}
    </Cadre>
  );
};

export default CompositionPage;
