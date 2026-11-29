// Lancer : node test-score.js
const assert = require('assert');
const { noter, additifsDuTexte } = require('./score.js');

// Additifs par numéro et en toutes lettres
assert.deepStrictEqual(additifsDuTexte('Flour, Preservative (282), Emulsifiers (471, 481), Black Beans (60%), E250').sort(), ['250', '282', '471', '481']);
assert.ok(additifsDuTexte('Pork, Salt, Sodium Nitrite, Caramel III').includes('250'));
assert.ok(additifsDuTexte('Pork, Salt, Sodium Nitrite, Caramel III').includes('150c'));

// Produits sains : restent bien notés
const haricots = noter({ nom: 'Black beans', ingredients: 'Black Beans (60%), Water.', categories: ['en:legumes'], nova: 1, sucre: 0.1, sel: 0.02, proteines: 7, fibres: 5.5 });
assert.ok(haricots.note >= 85, 'haricots ' + haricots.note);
const steakBio = noter({ nom: 'Grass fed beef mince', ingredients: 'Beef', labels: ['en:organic'], categories: ['en:meats'], nova: 1, proteines: 20, sel: 0.2, grasSatures: 4 });
assert.ok(steakBio.note >= 90, 'steak bio ' + steakBio.note);

// Produits pourris : ne doivent plus être bien notés (bugs constatés le 2026-11-29)
const biscuit = noter({ ingredients: 'Wheat flour, sugar, vegetable oil, salt' });
assert.ok(biscuit.note < 50, 'biscuit sans données ' + biscuit.note);
const chocolat = noter({ ingredients: 'Sugar, vegetable oil (palm), cocoa, emulsifier (soy lecithin), sodium nitrite' });
assert.ok(chocolat.note < 30, 'chocolat ' + chocolat.note);
const jambon = noter({ nom: 'Ham', ingredients: 'Pork (90%), Salt, Preservative (250)', categories: ['en:meats'], sucre: 1, sel: 2.5, proteines: 18 });
assert.ok(jambon.note <= 49, 'jambon ' + jambon.note);
const cereales = noter({ nom: 'Honey crunch', ingredients: 'Whole grain oats (50%), sugar, canola oil, honey, flavour', nova: 4, sucre: 24, sel: 0.5, grasSatures: 1.5, fibres: 6, proteines: 8 });
assert.ok(cereales.note < 40, 'céréales sucrées ' + cereales.note);

// Les faux amis ne trompent plus la détection animale
assert.ok(!noter({ nom: 'Eggplant dip', ingredients: 'Eggplant, olive oil, garlic' }).raisons.some(r => /animal/.test(r.txt)));
assert.ok(!noter({ nom: 'Peanut butter', ingredients: 'Peanuts, salt', sucre: 4 }).raisons.some(r => /animal/.test(r.txt)));
assert.ok(!noter({ nom: 'Chamomile tea', ingredients: 'Chamomile' }).raisons.some(r => /animal/.test(r.txt)));

assert.ok(!noter({ nom: 'Oat milk', ingredients: 'Water, oats, sea salt', categories: ['en:dairy-substitutes'] }).raisons.some(r => /animal/.test(r.txt)));
assert.ok(!noter({ nom: 'Plant burger', ingredients: 'Pea protein, water', categories: ['en:meat-alternatives'] }).raisons.some(r => /animal/.test(r.txt)));
assert.ok(!noter({ nom: 'Sugar snap peas', ingredients: 'Sugar snap peas' }).raisons.some(r => /Sucre/.test(r.txt)));

// Huile d'olive extra vierge (Moro, données Open Food Facts) : bonne note, pas punie pour ses graisses saturées
const olive = noter({ nom: 'Extra Virgin Olive Oil', ingredients: 'Extra virgin olive oil', categories: ['en:extra-virgin-olive-oils'], nova: 2, kcal: 810, graisses: 91, grasSatures: 14, proteines: 0, sel: 0 });
assert.ok(olive.note >= 85, 'huile d\'olive ' + olive.note);
assert.ok(!olive.raisons.some(r => !r.bon && /saturées/.test(r.txt)));
assert.strictEqual(olive.confiance, 'complète');
// Beurre : graisses surtout saturées, toujours pénalisé
assert.ok(noter({ nom: 'Butter', ingredients: 'Cream, salt', categories: ['en:dairies'], graisses: 81, grasSatures: 51, sel: 1.5 }).raisons.some(r => !r.bon && /saturées/.test(r.txt)));

// Snack frit ultra-transformé, 35 g de graisses dont 11 g saturées : toujours pénalisé, pas de « bonnes graisses »
const snack = noter({ nom: 'Chips', ingredients: 'Potatoes, vegetable oil, flavour, salt', nova: 4, graisses: 35, grasSatures: 11, sel: 1.2 });
assert.ok(snack.raisons.some(r => !r.bon && /saturées/.test(r.txt)));
assert.ok(!snack.raisons.some(r => /bonnes graisses/.test(r.txt)));
// Nutri-Score E avec l'énergie seule connue : la pénalité Nutri-Score s'applique encore
assert.ok(noter({ nom: 'X', ingredients: 'Sugar, cocoa', nutriscore: 'e', kcal: 520 }).raisons.some(r => /Nutri-Score E/.test(r.txt)));

console.log('OK', { haricots: haricots.note, steakBio: steakBio.note, biscuit: biscuit.note, chocolat: chocolat.note, jambon: jambon.note, cereales: cereales.note });
