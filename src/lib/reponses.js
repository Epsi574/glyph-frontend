// Les réponses au défi du jour, gardées dans le navigateur. À part de defi.js, qui embarque tout le dictionnaire.
const CLE = "glyph.defi.v1";

export function lireReponses(jour) {
  try {
    const garde = JSON.parse(localStorage.getItem(CLE));
    return garde?.jour === jour ? garde.reponses : [];
  } catch {
    return [];
  }
}

export function garderReponses(jour, reponses) {
  try { localStorage.setItem(CLE, JSON.stringify({ jour, reponses })); } catch { /* navigation privée : le défi se rejoue */ }
}
