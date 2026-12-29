import JSZip from 'jszip';
import { useEffect, useState } from 'react';

export interface Fiche {
  slug: string;
  title: string;
  album: string | null;
  created: string;
  credits: string;
  key: string;
  meter: string;
  bpm: number;
  duration: number;
  description: string;
  incipit: string;
}
export interface Entree extends Fiche { file: string; bytes: number; sha256: string }
export interface Piece { filename: string; role: string; type: string; bytes: number; sha256: string }
export interface Document { title: string; description: string; url: string }
export interface Catalogue { compositions: Entree[]; documents: Document[] }
export interface Album { slug: string; title: string; pieces: Entree[] }
export interface Ouverte { fiche: Fiche; abc: string; pieces: (Piece & { url: string })[] }

const HORS_ALBUM = 'Hors album';
const sansAccents = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const enSlug = (t: string) => sansAccents(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const lireCatalogue = async (): Promise<Catalogue> => {
  const r = await fetch(`${import.meta.env.BASE_URL}catalogue.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Le catalogue ne répond pas (${r.status}).`);
  const c = await r.json();
  if (c.format !== 'gmusic-catalogue/1') throw new Error('Cette page ne connaît pas ce format de catalogue.');
  return { compositions: c.compositions, documents: c.documents ?? [] };
};

/** Les albums dans l'ordre de leur pièce la plus récente ; les pièces sans album viennent à la fin. */
export const enAlbums = (entrees: Entree[]): Album[] => {
  const albums = new Map<string, Entree[]>();
  for (const e of entrees) {
    const nom = e.album ?? HORS_ALBUM;
    albums.set(nom, [...(albums.get(nom) ?? []), e]);
  }
  return [...albums]
    .map(([title, pieces]) => ({ slug: enSlug(title), title, pieces }))
    .sort((a, b) => Number(a.title === HORS_ALBUM) - Number(b.title === HORS_ALBUM));
};

type Etat<T> = { valeur?: T; erreur?: string };

export const useCatalogue = (): Etat<Catalogue> => {
  const [etat, setEtat] = useState<Etat<Catalogue>>({});
  useEffect(() => {
    let vivant = true;
    lireCatalogue().then(
      (valeur) => vivant && setEtat({ valeur }),
      (e: Error) => vivant && setEtat({ erreur: e.message }),
    );
    return () => { vivant = false; };
  }, []);
  return etat;
};

const empreinte = async (octets: ArrayBuffer) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', octets))].map((o) => o.toString(16).padStart(2, '0')).join('');

/** Ouvre un .gmusic dans le navigateur et compare chaque pièce à son empreinte avant de la donner. */
const ouvrir = async (entree: Entree): Promise<Ouverte> => {
  const r = await fetch(import.meta.env.BASE_URL + entree.file, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Le fichier ${entree.slug}.gmusic ne répond pas (${r.status}).`);
  const zip = await JSZip.loadAsync(await r.arrayBuffer());
  const manifeste = zip.file('composition.json');
  if (!manifeste) throw new Error("Ce fichier n'est pas un .gmusic : composition.json manque.");
  const fiche = JSON.parse(await manifeste.async('string'));
  if (fiche.format !== 'gmusic/1') throw new Error('Cette page ne connaît pas ce format de fichier .gmusic.');
  let abc = '';
  const lues: { piece: Piece; octets: ArrayBuffer }[] = [];
  for (const piece of fiche.pieces as Piece[]) {
    const octets = await zip.file(piece.filename)?.async('arraybuffer');
    if (!octets || (await empreinte(octets)) !== piece.sha256) throw new Error(`La pièce ${piece.filename} est abîmée. Recharge la page.`);
    if (piece.role === 'abc') abc = new TextDecoder().decode(octets);
    lues.push({ piece, octets });
  }
  return { fiche, abc, pieces: lues.map(({ piece, octets }) => ({ ...piece, url: URL.createObjectURL(new Blob([octets], { type: piece.type })) })) };
};

/** Le .gmusic ouvert, tenu en mémoire le temps que la page de la pièce est affichée. Rien n'est gardé après. */
export const useGmusic = (entree?: Entree): Etat<Ouverte> => {
  const [etat, setEtat] = useState<Etat<Ouverte>>({});
  useEffect(() => {
    if (!entree) return;
    let vivant = true;
    let urls: string[] = [];
    setEtat({});
    ouvrir(entree).then(
      (valeur) => {
        urls = valeur.pieces.map((p) => p.url);
        if (vivant) setEtat({ valeur });
        else urls.forEach(URL.revokeObjectURL);
      },
      (e: Error) => vivant && setEtat({ erreur: e.message }),
    );
    return () => { vivant = false; urls.forEach(URL.revokeObjectURL); };
  }, [entree]);
  return etat;
};

export const enTemps = (s: number) => {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
export const enPoids = (o: number) =>
  o < 1e6 ? `${Math.max(1, Math.round(o / 1000))} ko` : `${(o / 1e6).toFixed(1).replace('.', ',')} Mo`;
