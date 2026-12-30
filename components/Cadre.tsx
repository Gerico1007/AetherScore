import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { versConnexion } from '../utils/etagere';

// L'en-tête est dans index.html : il reste en place d'une page à l'autre, avec le compte et le choix du thème.
// La seule connexion de la page est son icône : elle ramène ici, à la partition ouverte.
const Cadre: React.FC<{ titre: string; children: React.ReactNode }> = ({ titre, children }) => {
  const { pathname } = useLocation();
  useEffect(() => { document.title = titre === 'Partitions' ? titre : `${titre}, partition`; }, [titre]);
  useEffect(() => { document.getElementById('coin-lien')?.setAttribute('href', versConnexion(pathname)); }, [pathname]);
  return (
    <>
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
