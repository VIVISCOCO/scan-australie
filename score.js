// Note santé d'un produit sur 100, selon l'objectif de Leo : manger sain pour la santé,
// la récupération et l'équilibre hormonal. Additifs, transformation, sucres cachés, huiles
// raffinées, nutrition, pesticides, antibiotiques/hormones. Sans données, pas de bonne note.

// Additifs classés par numéro (les étiquettes australiennes écrivent "Preservative (282)").
const ADDITIFS = {
  rouge: { // à risque : plafonne la note à 49
    '249': 'Nitrite de potassium', '250': 'Nitrite de sodium', '251': 'Nitrate de sodium', '252': 'Nitrate de potassium',
    '171': 'Dioxyde de titane', '319': 'TBHQ (perturbateur endocrinien suspecté)', '320': 'BHA (perturbateur endocrinien suspecté)',
    '321': 'BHT (perturbateur endocrinien suspecté)', '951': 'Aspartame', '950': 'Acésulfame K', '955': 'Sucralose', '954': 'Saccharine',
    '102': 'Tartrazine', '104': 'Jaune de quinoléine', '110': 'Jaune orangé S', '122': 'Azorubine', '124': 'Ponceau 4R', '129': 'Rouge allura',
    '150c': 'Caramel ammoniacal', '150d': 'Caramel au sulfite d\'ammonium', '407': 'Carraghénanes', '433': 'Polysorbate 80',
    '466': 'Carboxyméthylcellulose', '338': 'Acide phosphorique', '339': 'Phosphates de sodium', '340': 'Phosphates de potassium',
    '341': 'Phosphates de calcium', '450': 'Diphosphates', '451': 'Triphosphates', '452': 'Polyphosphates'
  },
  orange: { // risque modéré
    '211': 'Benzoate de sodium', '210': 'Acide benzoïque', '282': 'Propionate de calcium', '281': 'Propionate de sodium', '280': 'Acide propionique',
    '220': 'Sulfites', '221': 'Sulfites', '223': 'Sulfites', '224': 'Sulfites', '228': 'Sulfites', '621': 'Glutamate (MSG)',
    '471': 'Mono- et diglycérides', '472e': 'Esters DATEM', '476': 'PGPR', '481': 'Stéaroyl lactylate', '482': 'Stéaroyl lactylate',
    '491': 'Monostéarate de sorbitane', '120': 'Carmin', '132': 'Indigotine', '133': 'Bleu brillant', '143': 'Vert solide', '155': 'Brun HT',
    '385': 'EDTA', '952': 'Cyclamate', '962': 'Sel d\'aspartame-acésulfame'
  },
  jaune: { // risque limité
    '200': 'Acide sorbique', '202': 'Sorbate de potassium', '160b': 'Rocou', '627': 'Guanylate', '631': 'Inosinate', '635': 'Ribonucléotides',
    '960': 'Stévia', '965': 'Maltitol', '420': 'Sorbitol', '1442': 'Amidon modifié', '1422': 'Amidon modifié', '1412': 'Amidon modifié',
    '412': 'Gomme de guar', '415': 'Gomme xanthane', '150a': 'Caramel'
  }
};

// Additifs écrits en toutes lettres sur l'étiquette → leur numéro.
const NOMS_ADDITIFS = [
  [/sodium nitrite/, '250'], [/potassium nitrite/, '249'], [/sodium nitrate/, '251'], [/potassium nitrate/, '252'],
  [/titanium dioxide/, '171'], [/\btbhq\b/, '319'], [/\bbha\b/, '320'], [/\bbht\b/, '321'],
  [/aspartame/, '951'], [/acesulfame/, '950'], [/sucralose/, '955'], [/saccharin/, '954'],
  [/tartrazine/, '102'], [/sunset yellow/, '110'], [/allura red/, '129'], [/ponceau/, '124'],
  [/caramel (?:colou?r )?(?:iii|3)\b/, '150c'], [/caramel (?:colou?r )?(?:iv|4)\b/, '150d'],
  [/carrageenan/, '407'], [/polysorbate/, '433'], [/carboxymethyl ?cellulose|cellulose gum/, '466'],
  [/phosphoric acid/, '338'], [/sodium (?:tri|di|poly)?phosphate|(?:tri|di|poly)phosphate/, '339'],
  [/sodium benzoate/, '211'], [/calcium propionate/, '282'], [/sodium metabisulphite|sulphur dioxide|sulfite|sulphite/, '223'],
  [/monosodium glutamate|\bmsg\b/, '621'], [/mono-? ?and di-? ?glycerides/, '471'],
  [/potassium sorbate/, '202'], [/sorbic acid/, '200'], [/modified (?:corn |tapioca |maize )?starch/, '1442'],
  [/maltitol/, '965'], [/sorbitol/, '420'], [/\bedta\b/, '385']
];

const SUCRES = /\b(sugar|cane sugar|raw sugar|brown sugar|glucose syrup|glucose|dextrose|fructose|corn syrup|maltodextrin|invert sugar|golden syrup|rice syrup|malt extract|agave|maple syrup|honey)\b/;
const HUILES = /\b(vegetable oils?|canola|rapeseed|sunflower oil|soybean oil|soya oil|cottonseed|palm oil|palm kernel|palm olein|vegetable fat|margarine|rice bran oil)\b/;
const HYDROGENE = /hydrogenated|hydrogéné|interesterified/;
const FARINE_BLANCHE = /\b(?:wheat flour|white flour|plain flour|enriched flour|refined flour)\b/;
const AROMES = /\b(flavours?|flavors?|flavouring|arôme)\b/;
const ULTRA = /\b(maltodextrin|glucose syrup|dextrose|hydroly[sz]ed|protein isolate|modified starch|emulsifiers?|thickeners?|colou?rs?|invert sugar|flavours?|flavors?|humectant|bulking agent|sweeteners?)\b/;
// Les faux produits animaux (beurre de cacahuète, lait de coco…) sont retirés avant la détection.
const FAUX_ANIMAL = /\b(peanut|cocoa|shea|nut|almond|cashew|apple) butter\b|\b(coconut|almond|oat|soy|soya|rice) (milk|cream)\b|cream of tartar/g;
const ANIMAL = /\b(beef|veal|chicken|poultry|turkey|pork|lamb|ham|bacon|sausages?|salami|prosciutto|chorizo|mince|steak|milk|dairy|cheese|yogh?urt|butter|cream|eggs?|salmon|tuna|fish|seafood|prawns?|meats?|whey|casein)\b/;
const BIO = /\b(organic|biologique|australian-certified-organic|aco|nasaa)\b|\bbio\b/;
const ELEVAGE = /\b(antibiotic|hormone|hgp|grass.?fed|pasture|free.?range|organic)/;

const bas = t => (t || '').toLowerCase();

// Trouve les additifs d'une liste d'ingrédients écrite à la main ou lue sur photo.
function additifsDuTexte(texte) {
  const codes = new Set();
  for (const groupe of texte.matchAll(/\(([^()]*)\)/g))
    for (const t of groupe[1].split(/[,;/]/)) {
      const m = t.trim().match(/^e?\s?(\d{3,4}[a-f]?)(?:\s*\(?[ivx]+\)?)?$/i);
      if (m) codes.add(m[1].toLowerCase());
    }
  for (const m of texte.matchAll(/\bE\s?(\d{3,4}[a-f]?)\b/gi)) codes.add(m[1].toLowerCase());
  const t = bas(texte);
  for (const [re, code] of NOMS_ADDITIFS) if (re.test(t)) codes.add(code);
  return [...codes];
}

function niveauAdditif(code) {
  const c = code.replace(/^en:/, '').replace(/^e/, '').toLowerCase();
  for (const cle of [c, c.replace(/[a-z]+$/, '')])
    for (const niveau of ['rouge', 'orange', 'jaune'])
      if (ADDITIFS[niveau][cle]) return { niveau, nom: ADDITIFS[niveau][cle], code: 'E' + cle };
  return null;
}

const ingredientsListe = t => (t || '').split(/,(?![^()]*\))/).map(s => s.trim()).filter(Boolean);
const aChiffre = v => typeof v === 'number' && !isNaN(v);

// produit : { nom, ingredients, additifs[], labels[], categories[], nova, nutriscore, sucre, sel, grasSatures, fibres, proteines, kcal } (pour 100 g)
function noter(p) {
  const ingr = bas(p.ingredients);
  const liste = ingredientsListe(ingr);
  // Les catégories « dairy-substitutes », « meat-alternatives »… sont végétales : on les retire avant la détection animale.
  const etiquettes = bas([...(p.labels || []), ...(p.categories || [])].join(' '))
    .replace(/\S*-(substitutes?|alternatives?|analogues?)\b/g, ' ').replace(/en:|-/g, ' ');
  const raisons = [];
  let note = 100, plafond = 100;
  const perte = (pts, txt) => { note -= pts; raisons.push({ bon: false, txt }); };
  const gain = (pts, txt) => { note += pts; raisons.push({ bon: true, txt }); };

  // 1. Additifs
  const vus = new Set();
  for (const code of new Set([...(p.additifs || []), ...additifsDuTexte(p.ingredients || '')])) {
    const a = niveauAdditif(code);
    if (!a || vus.has(a.code)) continue;
    vus.add(a.code);
    if (a.niveau === 'rouge') { perte(20, `${a.code} ${a.nom} : additif à risque`); plafond = Math.min(plafond, 49); }
    else if (a.niveau === 'orange') perte(10, `${a.code} ${a.nom} : risque modéré`);
    else perte(3, `${a.code} ${a.nom} : risque limité`);
  }

  // 2. Ingrédients qui trahissent un produit raffiné
  const sucreIdx = liste.findIndex(x => SUCRES.test(x.replace(/sugar snap/, '')));
  if (sucreIdx >= 0) perte(sucreIdx < 3 ? 20 : 10, sucreIdx < 3 ? 'Sucre ajouté parmi les premiers ingrédients' : 'Sucre ajouté');
  if (HYDROGENE.test(ingr)) { perte(20, 'Huile hydrogénée (graisses trans)'); plafond = Math.min(plafond, 49); }
  else if (HUILES.test(ingr)) perte(12, 'Huile raffinée (canola, tournesol, palme ou « vegetable oil »)');
  if (FARINE_BLANCHE.test(ingr) && !/wholemeal|whole ?grain|whole wheat/.test(ingr)) perte(8, 'Farine blanche raffinée');
  if (AROMES.test(ingr)) perte(5, 'Arômes ajoutés');

  // 3. Transformation : NOVA d'Open Food Facts, sinon estimation depuis les ingrédients
  let nova = p.nova;
  if (!nova && liste.length) {
    const marqueurs = ULTRA.test(ingr) || vus.size > 0 || HUILES.test(ingr) || sucreIdx >= 0;
    nova = marqueurs || liste.length > 8 ? 4 : liste.length > 3 ? 3 : 1;
  }
  if (nova === 4) perte(25, 'Ultra-transformé');
  else if (nova === 3) perte(10, 'Transformé');
  else if (nova <= 2 && nova) gain(0, 'Brut ou peu transformé');

  // 4. Nutrition pour 100 g
  const nutrition = ['sucre', 'sel', 'grasSatures', 'graisses', 'glucides', 'fibres', 'proteines', 'kcal'].some(k => aChiffre(p[k]));
  // Graisses surtout insaturées (huile d'olive : 15 % de saturées) : pas de pénalité. Beurre, coco, palme : si.
  // Réservé aux produits bruts (huiles, noix) : un snack frit ultra-transformé reste pénalisé.
  const satureesMinoritaires = nova && nova <= 2 && aChiffre(p.grasSatures) && aChiffre(p.graisses) && p.graisses > 0 && p.grasSatures / p.graisses <= 0.33;
  if (aChiffre(p.sucre)) {
    if (p.sucre > 22.5) perte(20, `Très sucré (${Math.round(p.sucre)} g / 100 g) : mauvais pour l'équilibre hormonal`);
    else if (p.sucre > 10) perte(10, `Sucré (${Math.round(p.sucre)} g / 100 g)`);
    else if (p.sucre > 5) perte(4, `Un peu sucré (${Math.round(p.sucre)} g / 100 g)`);
  }
  if (aChiffre(p.grasSatures) && !satureesMinoritaires) {
    if (p.grasSatures > 5) perte(12, `Riche en graisses saturées (${Math.round(p.grasSatures)} g / 100 g)`);
    else if (p.grasSatures > 2.5) perte(5, `Graisses saturées (${p.grasSatures.toFixed(1)} g / 100 g)`);
  }
  if (aChiffre(p.sel)) {
    if (p.sel > 1.5) perte(12, `Très salé (${p.sel.toFixed(1)} g / 100 g)`);
    else if (p.sel > 0.9) perte(5, `Salé (${p.sel.toFixed(1)} g / 100 g)`);
  }
  if (satureesMinoritaires && p.graisses >= 20) gain(0, 'Graisses surtout insaturées (bonnes graisses)');
  if (aChiffre(p.kcal) && p.kcal > 450 && nova >= 3) perte(6, `Très calorique (${Math.round(p.kcal)} kcal / 100 g)`);
  if (aChiffre(p.fibres) && p.fibres >= 6) gain(6, `Riche en fibres (${Math.round(p.fibres)} g / 100 g)`);
  else if (aChiffre(p.fibres) && p.fibres >= 3) gain(3, `Source de fibres (${Math.round(p.fibres)} g / 100 g)`);
  if (aChiffre(p.proteines) && p.proteines >= 15) gain(8, `Riche en protéines (${Math.round(p.proteines)} g / 100 g) : bon pour la récupération`);
  else if (aChiffre(p.proteines) && p.proteines >= 10) gain(5, `Source de protéines (${Math.round(p.proteines)} g / 100 g)`);
  // Nutri-Score en secours quand les valeurs détaillées sont trop rares pour juger seules.
  const valeursCles = ['sucre', 'sel', 'grasSatures', 'fibres', 'proteines'].filter(k => aChiffre(p[k])).length;
  // …sans punir deux fois ce que les valeurs détaillées ont déjà puni (le Nutri-Score en découle).
  const dejaPuni = raisons.some(r => !r.bon && /sucré|saturées|salé/i.test(r.txt));
  if (valeursCles < 3 && p.nutriscore && !dejaPuni) {
    const pts = { a: 0, b: 3, c: 8, d: 15, e: 22 }[p.nutriscore];
    if (pts) perte(pts, `Nutri-Score ${p.nutriscore.toUpperCase()}`);
  }

  // 5. Pesticides, antibiotiques et hormones
  const texteAnimal = (ingr + ' ' + bas(p.nom) + ' ' + etiquettes).replace(FAUX_ANIMAL, ' ');
  const bio = BIO.test(etiquettes + ' ' + ingr + ' ' + bas(p.nom));
  const principal = (liste[0] || bas(p.nom)).replace(FAUX_ANIMAL, ' ');
  if (ANIMAL.test(principal) || (!liste.length && ANIMAL.test(texteAnimal)) || /\b(meats?|dairies|dairy|eggs|fishes|seafood)\b/.test(etiquettes)) {
    if (ELEVAGE.test(etiquettes + ' ' + bas(p.nom) + ' ' + ingr)) gain(5, 'Élevage mieux contrôlé (bio, plein air, nourri à l\'herbe ou sans antibiotiques ni hormones)');
    else perte(15, 'Produit animal sans garantie sur les antibiotiques et les hormones');
  } else if (bio) gain(5, 'Bio : pas de pesticides de synthèse');
  else perte(10, 'Non bio : pesticides probables');

  // 6. Données manquantes : pas de bonne note sans preuves
  let confiance = 'complète';
  if (!liste.length) { plafond = Math.min(plafond, 50); confiance = 'très partielle'; raisons.push({ bon: false, txt: 'Ingrédients inconnus : note limitée à 50' }); }
  else if (!nutrition && !p.nutriscore) {
    const simple = liste.length <= 3 && vus.size === 0 && sucreIdx < 0 && !HUILES.test(ingr);
    plafond = Math.min(plafond, simple ? 90 : 70);
    confiance = 'partielle';
    raisons.push({ bon: false, txt: `Pas de valeurs nutritionnelles : note limitée à ${simple ? 90 : 70}` });
  }

  note = Math.max(0, Math.min(100, plafond, Math.round(note)));
  const niveau = note >= 75 ? 'Excellent' : note >= 50 ? 'Bon' : note >= 25 ? 'Médiocre' : 'Mauvais';
  return { note, niveau, raisons, confiance };
}

if (typeof module !== 'undefined') module.exports = { noter, additifsDuTexte, niveauAdditif };
