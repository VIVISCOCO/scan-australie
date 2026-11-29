// Lit le prix d'une étiquette de rayon à partir des mots détectés par la lecture de photo (Tesseract).
// Une étiquette contient plusieurs nombres : prix, prix au kilo, ancien prix, offre « 2 for $5 ».
// Le bon prix est le plus GRAND imprimé, pas le premier. En cas de doute, on propose les candidats.

// mots : [{ text, bbox: { x0, y0, x1, y1 } }]  →  { prix: number|null, candidats: number[] }
function lirePrixEtiquette(mots) {
  const m = recoller(mots.filter(w => w.text && w.text.trim()).map(w => ({
    t: w.text.trim(), x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1, h: w.bbox.y1 - w.bbox.y0
  })));
  const hMax = Math.max(0, ...m.map(o => o.h));
  // Mots qui disent que le nombre à côté n'est pas le prix à payer (« ea » = prix à l'unité : c'est bien le prix).
  const piege = w => {
    const avant = m.filter(o => o.x1 <= w.x0 + 2 && o.y0 < w.y1 && o.y1 > w.y0).sort((a, b) => b.x1 - a.x1).slice(0, 2).map(o => o.t.toLowerCase());
    const apres = m.filter(o => o.x0 >= w.x1 - 2 && o.y0 < w.y1 && o.y1 > w.y0).sort((a, b) => a.x0 - b.x0).slice(0, 2).map(o => o.t.toLowerCase());
    return avant.some(t => /^(was|save|for):?$/.test(t)) || apres.some(t => /^(per|\/|for$)|^\/\d|kg|100g|100ml|^1l$/.test(t)) || /\//.test(w.t);
  };

  const candidats = [];
  for (const w of m) {
    const t = w.t.replace(/[Oo]/g, '0').replace(/[Ss](?=\d)/, '$');
    const mm = t.match(/^\$?(\d{1,3})(?:[.,](\d{2}))?$/);
    if (!mm || piege(w)) continue;
    let euros = +mm[1], cents = mm[2];
    // Centimes imprimés en petit à droite du gros chiffre : « $4 » + « 50 ».
    if (!cents) {
      const petit = m.find(o => o !== w && /^\d{2}$/.test(o.t) && o.x0 >= w.x1 - 4 && o.x0 - w.x1 < w.h && o.h < w.h * 0.75 && o.y0 < w.y0 + w.h * 0.5);
      if (petit) cents = petit.t;
      // « $450 » : le point a été perdu, les deux derniers chiffres sont les centimes.
      else if (t.startsWith('$') && mm[1].length === 3) { cents = mm[1].slice(1); euros = +mm[1][0]; }
    }
    if (!t.startsWith('$') && !cents) continue; // un nombre seul sans $ ni centimes n'est pas un prix
    const valeur = Math.round((euros + (cents ? +cents / 100 : 0)) * 100) / 100;
    // entier : aucun centime lu (« $12 » seul). Les centimes en exposant sont souvent invisibles pour la lecture.
    if (valeur > 0 && valeur < 500) candidats.push({ valeur, h: w.h, entier: !cents });
  }

  // Un prix vu plusieurs fois garde sa plus grande taille.
  const parValeur = new Map();
  for (const c of candidats) if (!parValeur.has(c.valeur) || parValeur.get(c.valeur).h < c.h) parValeur.set(c.valeur, c);
  const tries = [...parValeur.values()].sort((a, b) => b.h - a.h);
  if (!tries.length) return { prix: null, candidats: [] };
  const premier = tries[0];
  // On ne pré-remplit que si le prix est nettement le plus gros, parmi les plus gros textes de l'étiquette,
  // et plausible au rayon alimentaire. Sinon : des boutons de choix.
  const net = (tries.length === 1 || tries[1].h < premier.h * 0.8) && premier.h >= hMax * 0.5 && premier.valeur <= 50 && !premier.entier;
  return { prix: net ? premier.valeur : null, candidats: tries.slice(0, 3).map(c => c.valeur), centimesIllisibles: !net && premier.entier };
}

// Les très gros chiffres sont parfois lus en morceaux : « $ » « 3 » « | » « 0 » « 0 ».
// On recolle les morceaux faits de chiffres, de même hauteur et collés sur la même ligne.
function recoller(m) {
  const chiffre = o => /^[$\d|.,·'`]+$/.test(o.t);
  const res = [];
  for (const o of [...m].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    // Jamais deux prix complets bout à bout : un « $ » ouvre un nouveau prix, des centimes ferment le précédent.
    // Même hauteur seulement : des centimes imprimés en petit restent à part (« $12 » + « 99 »).
    const p = res.find(r => chiffre(r) && chiffre(o) && !o.t.startsWith('$') && !/[.,]\d{2}$/.test(r.t)
      && Math.min(r.h, o.h) >= 0.75 * Math.max(r.h, o.h) && Math.min(r.y1, o.y1) - Math.max(r.y0, o.y0) > 0.5 * Math.min(r.h, o.h)
      && o.x0 >= r.x1 - 2 && o.x0 - r.x1 < 0.6 * Math.max(r.h, o.h));
    if (p) { p.t += o.t; p.x1 = o.x1; p.y0 = Math.min(p.y0, o.y0); p.y1 = Math.max(p.y1, o.y1); p.h = p.y1 - p.y0; }
    else res.push({ ...o });
  }
  // Séparateur des centimes mal lu (« | », « , », « · ») → point.
  for (const r of res) r.t = r.t.replace(/(\d)[|,·'`](\d{2})$/, '$1.$2');
  return res;
}

if (typeof module !== 'undefined') module.exports = { lirePrixEtiquette };
