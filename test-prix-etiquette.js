// Lancer : node test-prix-etiquette.js
// Étiquettes simulées. Les vraies étiquettes Coles ne sont vérifiées que par Leo en magasin.
const assert = require('assert');
const { lirePrixEtiquette } = require('./prix-etiquette.js');
const mot = (text, x0, y0, l, h) => ({ text, bbox: { x0, y0, x1: x0 + l, y1: y0 + h } });

// Prix simple avec prix au kilo en petit
assert.deepStrictEqual(lirePrixEtiquette([
  mot('Coles', 10, 10, 60, 20), mot('Full', 75, 10, 40, 20), mot('Cream', 120, 10, 60, 20), mot('Milk', 185, 10, 50, 20),
  mot('$4.50', 20, 50, 200, 90),
  mot('$2.25', 20, 160, 50, 15), mot('per', 75, 160, 30, 15), mot('1L', 110, 160, 20, 15)
]).prix, 4.5);

// Centimes imprimés en petit à droite : « $4 » + « 50 »
assert.strictEqual(lirePrixEtiquette([mot('$4', 20, 50, 90, 100), mot('50', 115, 55, 45, 50), mot('$1.13', 20, 170, 50, 15), mot('per', 75, 170, 30, 15), mot('100g', 110, 170, 40, 15)]).prix, 4.5);

// Point perdu par la lecture : « $450 »
assert.strictEqual(lirePrixEtiquette([mot('$450', 20, 50, 200, 90)]).prix, 4.5);

// Ancien prix barré et économie : on garde le nouveau prix
assert.strictEqual(lirePrixEtiquette([
  mot('$3.00', 20, 50, 180, 90), mot('Was', 20, 160, 30, 18), mot('$4.20', 55, 160, 60, 18), mot('Save', 130, 160, 40, 18), mot('$1.20', 175, 160, 60, 18)
]).prix, 3);

// Offre « 2 for $5 » à côté du prix unitaire : on garde le prix unitaire
assert.strictEqual(lirePrixEtiquette([mot('$2.80', 20, 50, 180, 90), mot('2', 20, 160, 15, 25), mot('for', 40, 160, 35, 25), mot('$5', 80, 160, 30, 25)]).prix, 2.8);

// Deux prix de même taille : pas de devinette, on propose les deux
const doute = lirePrixEtiquette([mot('$3.50', 20, 50, 150, 80), mot('$4.00', 200, 50, 150, 78)]);
assert.strictEqual(doute.prix, null);
assert.deepStrictEqual(doute.candidats.sort(), [3.5, 4]);

// Gros chiffres lus en morceaux (constaté avec la vraie lecture de photo) : « $ 3 | 0 0 »
assert.strictEqual(lirePrixEtiquette([
  mot('$', 35, 83, 69, 132), mot('3', 119, 91, 71, 111), mot('|', 208, 179, 20, 21), mot('0', 245, 91, 69, 111), mot('0', 328, 91, 69, 111),
  mot('Was', 31, 298, 57, 22), mot('$4.20', 99, 297, 72, 26)
]).prix, 3);

// Cas trouvés par la relecture du 2026-11-29
// « $12 » + petits « 99 » en exposant, avec ancien prix et petit prix au kilo
assert.strictEqual(lirePrixEtiquette([mot('$12', 20, 50, 200, 100), mot('99', 225, 55, 50, 45), mot('Was', 20, 170, 30, 15), mot('$15.00', 55, 170, 60, 15), mot('$3.20', 20, 200, 50, 15), mot('per', 75, 200, 30, 15), mot('1kg', 110, 200, 30, 15)]).prix, 12.99);
// « 4 » + « 50 » sans le $ lu
assert.strictEqual(lirePrixEtiquette([mot('4', 20, 50, 90, 100), mot('50', 115, 55, 45, 50)]).prix, 4.5);
// Seul un petit prix est lu (le gros a été raté) : pas de pré-remplissage, seulement un choix
const petitSeul = lirePrixEtiquette([mot('Coles', 10, 10, 200, 60), mot('Save:', 20, 160, 40, 15), mot('$1.20', 65, 160, 50, 15)]);
assert.strictEqual(petitSeul.prix, null);
// Même prix en grand et en petit : il garde sa grande taille, donc le doute avec l'autre gros prix reste
assert.strictEqual(lirePrixEtiquette([mot('$3.50', 20, 50, 150, 80), mot('$4.00', 200, 50, 150, 78), mot('$4.00', 20, 200, 50, 15)]).prix, null);
// « 2 for $6 » en gros et « $3.50 ea » en petit : le prix à l'unité n'est plus écarté ; écrit en petit, il est proposé en bouton
const offre = lirePrixEtiquette([mot('2', 20, 50, 60, 90), mot('for', 90, 50, 80, 90), mot('$6', 180, 50, 90, 90), mot('$3.50', 20, 170, 60, 25), mot('ea', 85, 170, 25, 25)]);
assert.strictEqual(offre.prix, null);
assert.ok(offre.candidats.includes(3.5));
// « $ » lu comme « 5 » : 54,50 $ n'est pas pré-rempli
assert.strictEqual(lirePrixEtiquette([mot('54.50', 20, 50, 200, 90)]).prix, null);

// Vraie lecture de photo : les « 99 » en exposant disparaissent, il ne reste que « $12 » → pas de devinette
const entier = lirePrixEtiquette([mot('$12', 71, 191, 715, 281)]);
assert.strictEqual(entier.prix, null);
assert.deepStrictEqual(entier.candidats, [12]);
assert.strictEqual(entier.centimesIllisibles, true);

// Rien de lisible
assert.strictEqual(lirePrixEtiquette([mot('Coles', 10, 10, 60, 20)]).prix, null);

console.log('OK étiquettes');
