#!/usr/bin/env python3
"""gmusic.py : une composition dans un seul fichier .gmusic, et le catalogue de l'étagère.

  gmusic.py fabriquer <dossier> <sortie.gmusic>          le dossier de composition devient un .gmusic
  gmusic.py verifier  <fichier.gmusic>...                chaque pièce est comparée au manifeste
  gmusic.py ouvrir    <fichier.gmusic> <dossier vide>    le .gmusic redevient un dossier
  gmusic.py catalogue <dossier de .gmusic> <catalogue.json> [documents.json]

Le dossier contient composition.json (slug, title, created, credits, key, meter, bpm, duration en secondes, description, incipit,
et album ou null) et une pièce de chaque sorte : .musicxml, .abc, .mid, .mp3, .pdf. L'image .png est facultative.
`incipit` est un court ABC : les premières mesures de la mélodie, que l'étagère montre à côté du titre.

documents.json est la liste des PDF que l'étagère montre à côté des pièces : [{title, description, url}, …].

Un .gmusic est un zip rangé comme un .mxl (MusicXML 4.0, W3C) : `mimetype` en premier, META-INF/container.xml avec la
partition MusicXML en tête, composition.json, puis les pièces. Renommé en .mxl, il s'ouvre dans MuseScore. Les dates
sont fixes et l'ordre aussi : le même dossier donne toujours le même fichier, octet pour octet.

Un .gmusic est fait pour être public. L'outil refuse donc les autres fichiers (vidéo, prise de voix, notes de travail),
les champs inconnus du manifeste, les commentaires d'un .abc, et tout texte qui porte un chemin du serveur, une adresse
privée ou une clé. Il ne sait pas entendre une voix dans un .mp3 : cette question reste à la personne qui publie.
"""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath
from xml.sax.saxutils import quoteattr

FORMAT = "gmusic/1"
MANIFESTE = "composition.json"
MXL = "application/vnd.recordare.musicxml"
DATE = (1980, 1, 1, 0, 0, 0)
SORTES = {  # extension : (rôle, type, obligatoire), dans l'ordre du fichier
    ".musicxml": ("musicxml", MXL + "+xml", True),
    ".abc": ("abc", "text/vnd.abc", True),
    ".mid": ("midi", "audio/midi", True),
    ".mp3": ("mp3", "audio/mpeg", True),
    ".pdf": ("pdf", "application/pdf", True),
    ".png": ("png", "image/png", False),
}
CHAMPS = {"slug": str, "title": str, "album": (str, type(None)), "created": str, "credits": str, "key": str,
          "meter": str, "bpm": (int, float), "duration": (int, float), "description": str, "incipit": str}
PRIVE = re.compile(r"/home/|/srv/|\.ts\.net|\b100\.\d{1,3}\.\d{1,3}\.\d{1,3}\b|[\w.+-]+@[\w-]+\.\w|"
                   r"gh[pousr]_\w{20}|github_pat_|AIza[\w-]{20}|\bsk-[\w-]{16}|Bearer\s+\w", re.I)


class Refus(Exception):
    pass


def sha(octets):
    return hashlib.sha256(octets).hexdigest()


def controler_texte(nom, octets):
    trouve = PRIVE.search(octets.decode("utf-8", "replace"))
    if trouve:
        raise Refus(f"{nom} contient un texte privé : {trouve.group()[:12]}…")


def controler_manifeste(m):
    inconnus = set(m) - set(CHAMPS) - {"format", "pieces"}
    if inconnus:
        raise Refus(f"champs non prévus dans {MANIFESTE} : {sorted(inconnus)}")
    for champ, genre in CHAMPS.items():
        if champ not in m or not isinstance(m[champ], genre):
            raise Refus(f"{MANIFESTE} : « {champ} » manque ou n'a pas le bon type")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", m["slug"]):
        raise Refus(f"slug refusé : {m['slug']!r}")


def controler_pieces(contenu):
    """contenu : {nom: octets}, sans le manifeste."""
    vues = {}
    for nom, octets in contenu.items():
        ext = PurePosixPath(nom).suffix.lower()
        if ext not in SORTES or "/" in nom:
            raise Refus(f"fichier non prévu : {nom}")
        if ext in vues:
            raise Refus(f"deux pièces {ext} : {vues[ext]} et {nom}")
        vues[ext] = nom
        if ext in (".abc", ".musicxml", ".mid", ".pdf"):
            controler_texte(nom, octets)
        if ext == ".abc" and re.search(rb"^\s*%(?!%)", octets, re.M):
            raise Refus(f"{nom} contient des commentaires de travail (lignes « % ») : retire-les avant de publier")
    manquent = [e for e, (_, _, oblige) in SORTES.items() if oblige and e not in vues]
    if manquent:
        raise Refus(f"pièces manquantes : {', '.join(manquent)}")
    return [vues[e] for e in SORTES if e in vues]


def container(pieces):
    lignes = [f'    <rootfile full-path={quoteattr(p["filename"])} media-type={quoteattr(p["type"])}/>' for p in pieces]
    lignes.append(f'    <rootfile full-path="{MANIFESTE}" media-type="application/json"/>')
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<container>\n  <rootfiles>\n'
            + "\n".join(lignes) + "\n  </rootfiles>\n</container>\n").encode()


def ecrire(z, nom, octets, methode=zipfile.ZIP_DEFLATED):
    info = zipfile.ZipInfo(nom, DATE)
    info.compress_type, info.external_attr, info.create_system = methode, 0o644 << 16, 3
    z.writestr(info, octets, compresslevel=9)


def fabriquer(dossier, sortie):
    dossier, sortie = Path(dossier), Path(sortie)
    if sortie.suffix != ".gmusic":
        raise Refus("la sortie doit finir par .gmusic")
    m = json.loads((dossier / MANIFESTE).read_text(encoding="utf-8"))
    controler_manifeste(m)
    contenu = {f.name: f.read_bytes() for f in sorted(dossier.iterdir()) if f.name != MANIFESTE}
    m["pieces"] = [{"filename": n, "role": SORTES[PurePosixPath(n).suffix.lower()][0],
                    "type": SORTES[PurePosixPath(n).suffix.lower()][1], "bytes": len(contenu[n]), "sha256": sha(contenu[n])}
                   for n in controler_pieces(contenu)]
    brut = (json.dumps({"format": FORMAT, **{c: m[c] for c in CHAMPS}, "pieces": m["pieces"]}, ensure_ascii=False, indent=2) + "\n").encode()
    controler_texte(MANIFESTE, brut)
    with zipfile.ZipFile(sortie, "w") as z:
        ecrire(z, "mimetype", MXL.encode("ascii"), zipfile.ZIP_STORED)
        ecrire(z, "META-INF/container.xml", container(m["pieces"]))
        ecrire(z, MANIFESTE, brut)
        for p in m["pieces"]:
            ecrire(z, p["filename"], contenu[p["filename"]])
    lire(sortie)
    print(f"{sortie}  {sortie.stat().st_size} octets  sha256 {sha(sortie.read_bytes())}")


def lire(fichier):
    """Le manifeste d'un .gmusic, après contrôle complet de son contenu."""
    with zipfile.ZipFile(fichier) as z:
        noms = z.namelist()
        if noms[:3] != ["mimetype", "META-INF/container.xml", MANIFESTE] or len(noms) != len(set(noms)):
            raise Refus(f"{fichier} n'est pas rangé comme un .gmusic")
        m = json.loads(z.read(MANIFESTE))
        if m.get("format") != FORMAT:
            raise Refus(f"{fichier} : format {m.get('format')!r}, attendu {FORMAT!r}")
        controler_manifeste(m)
        contenu = {n: z.read(n) for n in noms[3:]}
        if controler_pieces(contenu) != [p["filename"] for p in m["pieces"]]:
            raise Refus(f"{fichier} : les pièces ne sont pas celles du manifeste")
        for p in m["pieces"]:
            if sha(contenu[p["filename"]]) != p["sha256"] or len(contenu[p["filename"]]) != p["bytes"]:
                raise Refus(f"{fichier} : {p['filename']} a changé depuis la fabrication")
        if z.read("META-INF/container.xml") != container(m["pieces"]):
            raise Refus(f"{fichier} : container.xml ne décrit pas ses pièces")
    return m


def verifier(*fichiers):
    for f in fichiers:
        m = lire(f)
        print(f"ok  {f}  « {m['title']} »  {len(m['pieces'])} pièces intactes")


def ouvrir(fichier, dossier):
    dossier = Path(dossier)
    if dossier.exists() and any(dossier.iterdir()):
        raise Refus(f"{dossier} n'est pas vide")
    m = lire(fichier)
    dossier.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(fichier) as z:
        for p in m["pieces"]:
            (dossier / p["filename"]).write_bytes(z.read(p["filename"]))
    (dossier / MANIFESTE).write_text(json.dumps({c: m[c] for c in CHAMPS}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{dossier}  {len(m['pieces'])} pièces et {MANIFESTE}")


def catalogue(dossier, sortie, documents=None):
    compositions = []
    for f in sorted(Path(dossier).glob("*.gmusic")):
        m = lire(f)
        if f.stem != m["slug"]:
            raise Refus(f"{f.name} devrait s'appeler {m['slug']}.gmusic")
        compositions.append({**{c: m[c] for c in CHAMPS}, "file": f"capsules/{f.name}", "bytes": f.stat().st_size, "sha256": sha(f.read_bytes())})
    compositions.sort(key=lambda c: (c["created"], c["slug"]), reverse=True)
    liste = json.loads(Path(documents).read_text(encoding="utf-8")) if documents else []
    if any(set(d) != {"title", "description", "url"} or not re.match(r"/(?!/)|https://", d["url"]) for d in liste):
        raise Refus(f"{documents} : chaque document demande title, description et une url du site ou https")
    controler_texte(str(documents), json.dumps(liste, ensure_ascii=False).encode())
    Path(sortie).write_text(json.dumps({"format": "gmusic-catalogue/1", "compositions": compositions, "documents": liste}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{sortie}  {len(compositions)} compositions, {len(liste)} documents")


if __name__ == "__main__":
    commandes = {"fabriquer": (fabriquer, 2, 2), "verifier": (verifier, 1, 999), "ouvrir": (ouvrir, 2, 2), "catalogue": (catalogue, 2, 3)}
    nom, args = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if nom not in commandes or not commandes[nom][1] <= len(args) <= commandes[nom][2]:
        sys.exit(__doc__)
    try:
        commandes[nom][0](*args)
    except Refus as r:
        sys.exit(f"refusé : {r}")
