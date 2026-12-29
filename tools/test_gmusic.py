"""python3 -m unittest tools/test_gmusic.py"""
import contextlib, io, json, sys, tempfile, unittest, zipfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import gmusic as g

BON = {"slug": "essai", "title": "Essai", "album": None, "created": "2026-12-29", "credits": "JamAI", "key": "la mineur",
       "meter": "3/4", "bpm": 57, "duration": 10, "description": "Un essai.", "incipit": "X:1\nL:1/4\nK:Am\nA c e|"}


class Gmusic(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.t = Path(t.name); self.d = self.t / "essai"; self.d.mkdir()
        for ext in (".musicxml", ".abc", ".mid", ".mp3", ".pdf"):
            (self.d / f"essai{ext}").write_bytes(b"X:1\n%%score 1\n" if ext == ".abc" else ext.encode())
        self.manifeste(BON)

    def manifeste(self, m): (self.d / "composition.json").write_text(json.dumps(m), encoding="utf-8")

    def faire(self, nom="essai.gmusic"):
        with contextlib.redirect_stdout(io.StringIO()): g.fabriquer(self.d, self.t / nom)
        return self.t / nom

    def refuse(self, motif):
        with self.assertRaisesRegex(g.Refus, motif): self.faire()

    def test_aller_retour_et_meme_octets(self):
        a, b = self.faire("a.gmusic"), self.faire("b.gmusic")
        self.assertEqual(a.read_bytes(), b.read_bytes())
        with contextlib.redirect_stdout(io.StringIO()): g.ouvrir(a, self.t / "o")
        for f in self.d.iterdir():
            if f.suffix != ".json": self.assertEqual(f.read_bytes(), (self.t / "o" / f.name).read_bytes())

    def test_range_comme_un_mxl(self):
        z = zipfile.ZipFile(self.faire())
        self.assertEqual(z.infolist()[0].filename, "mimetype"); self.assertEqual(z.infolist()[0].compress_type, zipfile.ZIP_STORED)
        self.assertIn(b"essai.musicxml", z.read("META-INF/container.xml").split(b"<rootfile ")[1])

    def test_refuse_video(self): (self.d / "prise.mp4").write_bytes(b"x"); self.refuse("non prévu")
    def test_refuse_notes_de_travail(self): (self.d / "essai.abc").write_text("X:1\n% sa prise de 9 h\n"); self.refuse("commentaires")
    def test_refuse_chemin(self): (self.d / "essai.abc").write_text("X:1\nN:/home/x/a.mid\n"); self.refuse("privé")
    def test_refuse_adresse(self): self.manifeste({**BON, "description": "voir eury.exemple.ts.net"}); self.refuse("privé")
    def test_refuse_champ_inconnu(self): self.manifeste({**BON, "notes": "x"}); self.refuse("non prévus")
    def test_refuse_piece_manquante(self): (self.d / "essai.pdf").unlink(); self.refuse("manquantes")

    def test_piece_modifiee(self):
        f = self.faire(); z = zipfile.ZipFile(f); c = {n: z.read(n) for n in z.namelist()}; z.close(); c["essai.pdf"] = b".PDF"
        with zipfile.ZipFile(f, "w") as z:
            for n, o in c.items(): z.writestr(n, o)
        with self.assertRaisesRegex(g.Refus, "a changé"): g.lire(f)

    def test_catalogue(self):
        self.faire()
        with contextlib.redirect_stdout(io.StringIO()): g.catalogue(self.t, self.t / "catalogue.json")
        c = json.loads((self.t / "catalogue.json").read_text(encoding="utf-8"))["compositions"]
        self.assertEqual([x["file"] for x in c], ["capsules/essai.gmusic"])

    def test_catalogue_refuse_un_document_mal_adresse(self):
        self.faire(); (self.t / "d.json").write_text(json.dumps([{"title": "x", "description": "x", "url": "javascript:x"}]))
        with self.assertRaisesRegex(g.Refus, "url"): g.catalogue(self.t, self.t / "c.json", self.t / "d.json")


if __name__ == "__main__":
    unittest.main()
