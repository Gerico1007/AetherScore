import React, { useEffect, useRef, useState } from 'react';
import abcjs from 'abcjs';

interface Props { abc: string; titre: string; incipit?: boolean }

// La page donne déjà le titre, les auteurs et la description. L'échelle et les marges de l'ABC servent au PDF : ici, la
// largeur de l'écran décide. Sur un téléphone, les portées portent leur nom court pour laisser la place aux notes.
const pourEcran = (abc: string, etroit: boolean) => {
  const net = abc.replace(/^(?:[TCN]:|%%(?:scale|staffsep|sysstaffsep|pagewidth|leftmargin|rightmargin)\b).*\n/gm, '')
    // « "^Intro""Am""^i" » : le premier texte nomme la section. abcjs l'écrirait entre l'accord et son degré.
    .replace(/"\^([^"]*)"(?="[^"^_<>@][^"]*""\^)/g, '[P:$1]');
  return etroit ? net.replace(/^(V:.*?)\bname="[^"]*"(.*?)\bsname=("[^"]*")/gm, '$1name=$3$2sname=$3') : net;
};

/** Une partition gravée à la largeur de l'écran : les mesures passent à la ligne au lieu de rapetisser. */
const Gravure: React.FC<Props> = ({ abc, titre, incipit = false }) => {
  const boite = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);

  useEffect(() => {
    if (!boite.current) return;
    const o = new ResizeObserver(([e]) => setLargeur(Math.floor(e.contentRect.width)));
    o.observe(boite.current);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!boite.current || largeur < 100) return;
    const etroit = largeur < 600;
    const echelle = incipit ? 0.8 : etroit ? 0.72 : 0.95;
    abcjs.renderAbc(boite.current, incipit ? abc : pourEcran(abc, etroit), {
      add_classes: true,
      scale: echelle,
      staffwidth: largeur / echelle - (incipit ? 6 : 34),
      paddingleft: incipit ? 2 : 15,
      paddingright: incipit ? 2 : 15,
      paddingtop: incipit ? 0 : 22,
      paddingbottom: incipit ? 0 : 15,
      wrap: incipit ? undefined : { minSpacing: 1.4, maxSpacing: 2.6, preferredMeasuresPerLine: etroit ? 2 : 4 },
      responsive: 'resize',
    } as abcjs.AbcVisualParams);
    const svg = boite.current.querySelector('svg');
    svg?.setAttribute('role', 'img');
    svg?.setAttribute('aria-label', incipit ? `Premières mesures de ${titre}` : `Partition de ${titre}`);
  }, [abc, titre, incipit, largeur]);

  // abcjs écrit ses propres styles sur la boîte qu'on lui donne : le cadre reste donc à part.
  return <div className={incipit ? 'incipit' : 'feuille'}><div ref={boite} /></div>;
};

export default Gravure;
