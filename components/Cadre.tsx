import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { seDeconnecter, useEtagere, versConnexion } from '../utils/etagere';

const Compte: React.FC = () => {
  const { etagere } = useEtagere();
  const { pathname } = useLocation();
  if (!etagere || etagere.personne === undefined) return null;
  return etagere.personne
    ? <p className="compte"><span>{etagere.personne.nom}</span> <button type="button" className="lien" onClick={seDeconnecter}>Se déconnecter</button></p>
    : <p className="compte"><a href={versConnexion(pathname)}>Se connecter</a></p>;
};

const Cadre: React.FC<{ titre: string; children: React.ReactNode }> = ({ titre, children }) => {
  useEffect(() => { document.title = titre === 'Partitions' ? titre : `${titre}, partition`; }, [titre]);
  return (
    <>
      <header className="tete"><a className="nom" href="/">G.Music Assembly</a><Compte /></header>
      <main>{children}</main>
      <footer className="pied">
        <p>Les sons sont des rendus de synthèse, faits à partir des notes écrites.</p>
      </footer>
    </>
  );
};

export const Attente: React.FC<{ erreur?: string }> = ({ erreur }) =>
  erreur ? <p className="erreur" role="alert">{erreur}</p> : <p className="attente" role="status">Ouverture…</p>;

export default Cadre;
