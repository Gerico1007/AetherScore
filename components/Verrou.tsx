import React from 'react';
import { useLocation } from 'react-router-dom';
import { seDeconnecter, useEtagere, versConnexion } from '../utils/etagere';

export const Cadenas: React.FC = () => (
  <svg className="cadenas" viewBox="0 0 16 20" aria-hidden="true" focusable="false">
    <path d="M4 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
    <rect x="1.5" y="9" width="13" height="10" rx="1.5" fill="currentColor" />
  </svg>
);

/** Pourquoi un rayon est fermé, en une phrase. */
export const useRaison = (genre: 'album' | 'piece') => {
  const { etagere } = useEtagere();
  if (etagere?.comptes === 'absents') return 'Les comptes ne répondent pas. Réessayez dans un moment.';
  if (!etagere?.personne) return 'Vous devez être connecté.';
  return `Votre compte n'a pas accès à ${genre === 'album' ? 'cet album' : 'cette pièce'}.`;
};

/** Le rayon fermé, et ce que la personne peut faire. */
const Verrou: React.FC<{ genre: 'album' | 'piece' }> = ({ genre }) => {
  const { etagere, relire } = useEtagere();
  const { pathname } = useLocation();
  const raison = useRaison(genre);
  return (
    <section className="verrou">
      <p className="raison"><Cadenas /> {raison}</p>
      {etagere?.comptes === 'absents'
        ? <button type="button" className="jouer" onClick={relire}>Réessayer</button>
        : !etagere?.personne
          ? <><p>Entrez avec votre courriel jgwill.com.</p><a className="jouer" href={versConnexion(pathname)}>Se connecter</a></>
          : <><p>C'est Gérico qui ouvre les albums. Vous êtes connecté avec le compte {etagere.personne.nom}.</p>
              <button type="button" className="lien" onClick={seDeconnecter}>Changer de compte</button></>}
    </section>
  );
};

export default Verrou;
