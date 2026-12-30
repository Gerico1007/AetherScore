import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Document, Entree } from './gmusic';

// Ce que le serveur montre à la personne qui demande. La page affiche cet état, elle ne décide de rien :
// un rayon fermé arrive sans ses pièces, et chaque fichier est contrôlé quand il est demandé.
export interface Rayon { genre: 'album' | 'piece'; slug: string; titre: string; ouvert: boolean; pieces: Entree[] }
export interface Etagere {
  /** null : personne n'est connecté. undefined : cette étagère est servie sans comptes, tout y est ouvert. */
  personne: { nom: string } | null | undefined;
  comptes: 'joints' | 'absents';
  rayons: Rayon[];
  documents: Document[];
}
interface Partage { etagere?: Etagere; erreur?: string; relire: () => void }

const BASE = import.meta.env.BASE_URL;
const sansAccents = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const enSlug = (t: string) => sansAccents(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** L'étagère sans comptes : les fichiers seuls, avec albums.json posé à côté de la page. */
const depuisFichiers = async (): Promise<Etagere> => {
  const r = await fetch(`${BASE}albums.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Le catalogue ne répond pas (${r.status}).`);
  const c = await r.json();
  if (c.format !== 'gmusic-catalogue/1') throw new Error('Cette page ne connaît pas ce format de catalogue.');
  const albums = new Map<string, Rayon>();
  const seules: Rayon[] = [];
  for (const p of c.compositions as Entree[]) {
    if (!p.album) seules.push({ genre: 'piece', slug: p.slug, titre: p.title, ouvert: true, pieces: [p] });
    else if (albums.has(p.album)) albums.get(p.album)!.pieces.push(p);
    else albums.set(p.album, { genre: 'album', slug: enSlug(p.album), titre: p.album, ouvert: true, pieces: [p] });
  }
  return { personne: undefined, comptes: 'joints', rayons: [...albums.values(), ...seules], documents: c.documents ?? [] };
};

const lire = async (): Promise<Etagere> => {
  const r = await fetch(`${BASE}etagere.json`, { cache: 'no-store' });
  if (r.status === 404) return depuisFichiers();
  if (!r.ok) throw new Error(`L'étagère ne répond pas (${r.status}).`);
  const e = await r.json();
  if (e.format !== 'gmusic-etagere/1') throw new Error("Cette page ne connaît pas ce format d'étagère.");
  // Posé en simple fichier, etagere.json dit seulement que les comptes ne sont pas en service ici.
  return e.sansComptes ? depuisFichiers() : e;
};

const ESSAI = 'etagere:connexion';
/** La personne est connectée au site, par l'icône, mais pas encore à l'étagère : l'étagère ouvre sa session sans rien
 *  lui demander. Une seule tentative par minute, pour qu'un refus ne fasse pas tourner la page en rond. */
const suivreLeCompte = async (e: Etagere) => {
  if (e.personne !== null || Date.now() - Number(sessionStorage.getItem(ESSAI)) < 60_000) return false;
  const moi = await fetch('/compte/moi.json', { cache: 'no-store', signal: AbortSignal.timeout(4000) }).then((r) => r.json());
  if (moi?.connecte !== true) return false;
  sessionStorage.setItem(ESSAI, String(Date.now()));
  window.location.replace(`${BASE}connexion?suite=${encodeURIComponent(window.location.hash.slice(1) || '/')}`);
  return true;
};

const Contexte = createContext<Partage>({ relire: () => {} });
export const useEtagere = () => useContext(Contexte);

export const AvecEtagere: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [etat, setEtat] = useState<Omit<Partage, 'relire'>>({});
  const relire = useCallback(() => {
    lire().then((etagere) => setEtat({ etagere }), (e: Error) => setEtat((avant) => (avant.etagere ? avant : { erreur: e.message })));
  }, []);
  useEffect(() => {
    lire().then(
      // Sans réponse du compte, l'étagère se montre comme à une personne qui n'est pas connectée.
      async (etagere) => { if (!(await suivreLeCompte(etagere).catch(() => false))) setEtat({ etagere }); },
      (e: Error) => setEtat({ erreur: e.message }),
    );
    // Un accès donné ou retiré se voit en revenant sur la page, sans la recharger.
    const revenir = () => document.visibilityState === 'visible' && relire();
    document.addEventListener('visibilitychange', revenir);
    return () => document.removeEventListener('visibilitychange', revenir);
  }, [relire]);
  return <Contexte.Provider value={{ ...etat, relire }}>{children}</Contexte.Provider>;
};

/** Par le compte du site, pour que son icône connaisse aussi la personne. L'étagère suit au retour. */
export const versConnexion = (suite: string) => `/compte/connexion?suite=${encodeURIComponent(BASE + (suite === '/' ? '' : `#${suite}`))}`;

export const seDeconnecter = async () => {
  const r = await fetch(`${BASE}deconnexion`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  if (r.ok) window.location.assign((await r.json()).suite);
};
