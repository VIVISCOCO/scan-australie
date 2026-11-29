// Valeurs nutritionnelles pour 100 g / 100 ml : depuis Open Food Facts, ou lues sur la photo du tableau
// « Nutrition Information » australien (colonnes « per serve » et « per 100 g »).

const nombre = v => (typeof v === 'number' && !isNaN(v)) ? v : (typeof v === 'string' && v.trim() !== '' && !isNaN(+v) ? +v : undefined);

// Open Food Facts : prend le « _100g », sinon convertit le « _serving » avec la taille de portion.
function nutritionOFF(p) {
  const n = p.nutriments || {}, portion = nombre(p.serving_quantity);
  const v = cle => {
    const cent = nombre(n[cle + '_100g']);
    if (cent !== undefined) return cent;
    const serv = nombre(n[cle + '_serving']);
    return serv !== undefined && portion > 0 ? serv * 100 / portion : undefined;
  };
  const kj = v('energy-kj') ?? (n.energy_unit === 'kJ' || !n.energy_unit ? v('energy') : undefined);
  const r = {
    kcal: v('energy-kcal') ?? (kj !== undefined ? kj / 4.184 : undefined),
    graisses: v('fat'), grasSatures: v('saturated-fat'), glucides: v('carbohydrates'), sucre: v('sugars'),
    fibres: v('fiber'), proteines: v('proteins'), sel: v('salt') ?? (v('sodium') !== undefined ? v('sodium') * 2.5 : undefined)
  };
  for (const k in r) if (r[k] === undefined) delete r[k];
  return r;
}

// Photo du tableau : lignes de texte lues → valeurs pour 100 g (dernier nombre de la ligne = colonne « per 100 g »).
function lireTableauNutrition(lignes) {
  const r = {};
  // « 1,610kJ » = séparateur de milliers ; « 3,1g » = virgule décimale.
  const derniers = (l, unite) => [...l.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/(?<=[\d.])[Oo]|[Oo](?=[\d.]\d)/g, '0').matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unite}`, 'gi'))].map(m => +m[1]);
  for (const brut of lignes) {
    const l = brut.toLowerCase();
    const g = derniers(l, '(?:g|mg)?\\b').length ? derniers(l, 'g\\b') : [];
    const dernier = g.length ? g[g.length - 1] : undefined;
    if (/energy|énergie/.test(l)) {
      const kj = derniers(l, 'kj'), cal = derniers(l, '(?:kcal|cal)');
      if (kj.length) r.kcal = kj[kj.length - 1] / 4.184; else if (cal.length) r.kcal = cal[cal.length - 1];
    } else if (/sodium/.test(l)) {
      const mg = derniers(l, 'mg');
      if (mg.length) r.sel = mg[mg.length - 1] * 2.5 / 1000;
    } else if (dernier === undefined) continue;
    // « polyunsaturated » / « monounsaturated » contiennent « saturated » : à écarter AVANT.
    else if (/trans|poly|mono|unsat|insatur/.test(l)) continue;
    else if (/saturated|saturé/.test(l)) r.grasSatures = dernier;
    else if (/fat|lipid|graisse/.test(l)) r.graisses = dernier;
    else if (/sugar|sucre/.test(l)) r.sucre = dernier;
    else if (/carbohydrate|glucide/.test(l)) r.glucides = dernier;
    else if (/fibre|fiber/.test(l)) r.fibres = dernier;
    else if (/protein/.test(l)) r.proteines = dernier;
  }
  return r;
}

if (typeof module !== 'undefined') module.exports = { nutritionOFF, lireTableauNutrition };
