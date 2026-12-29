import React, { useEffect } from 'react';

const Cadre: React.FC<{ titre: string; children: React.ReactNode }> = ({ titre, children }) => {
  useEffect(() => { document.title = titre === 'Partitions' ? titre : `${titre}, partition`; }, [titre]);
  return (
    <>
      <header className="tete"><a className="nom" href="/">G.Music Assembly</a></header>
      <main>{children}</main>
      <footer className="pied">
        <p>Les sons sont des rendus de synthèse, faits à partir des notes écrites. Les autres mélodies de JamAI sont sur la <a href="/jamai/melody/">page des mélodies</a>.</p>
      </footer>
    </>
  );
};

export const Attente: React.FC<{ erreur?: string }> = ({ erreur }) =>
  erreur ? <p className="erreur" role="alert">{erreur}</p> : <p className="attente" role="status">Ouverture…</p>;

export default Cadre;
