// Lancer : node test-nutrition.js
const assert = require('assert');
const { nutritionOFF, lireTableauNutrition } = require('./nutrition.js');
const proche = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} ≠ ${b}`);

// Huile d'olive Moro (vrai cas Open Food Facts) : énergie en kJ seulement, pas de kcal
const moro = nutritionOFF({ nutriments: { 'energy-kj_100g': 3390, fat_100g: 91, 'saturated-fat_100g': 14, proteins_100g: 0, sodium_100g: 0 } });
proche(moro.kcal, 810.2); assert.strictEqual(moro.graisses, 91); assert.strictEqual(moro.sel, 0);

// Seulement « par portion » : converti en 100 g
const portion = nutritionOFF({ serving_quantity: 50, nutriments: { sugars_serving: 6, proteins_serving: 4 } });
assert.strictEqual(portion.sucre, 12); assert.strictEqual(portion.proteines, 8);

// Rien du tout
assert.deepStrictEqual(nutritionOFF({}), {});

// Tableau australien lu sur photo
const t = lireTableauNutrition([
  'NUTRITION INFORMATION',
  'Servings per package: 33',
  'Serving size: 15mL',
  'Per Serve Per 100mL',
  'Energy 508kJ 3390kJ',
  'Protein 0.0g 0.0g',
  'Fat, total 13.7g 91.0g',
  '- saturated 2.1g 14.0g',
  '- trans 0.0g 0.0g',
  'Carbohydrate 0.0g 0.0g',
  '- sugars 0.0g 0.0g',
  'Dietary Fibre 0.0g 0.0g',
  'Sodium 0mg 0mg'
]);
proche(t.kcal, 810.2); assert.strictEqual(t.graisses, 91); assert.strictEqual(t.grasSatures, 14);
assert.strictEqual(t.sucre, 0); assert.strictEqual(t.glucides, 0); assert.strictEqual(t.fibres, 0); assert.strictEqual(t.sel, 0); assert.strictEqual(t.proteines, 0);

// Céréales : virgule décimale, « O » lu à la place de « 0 », sodium en mg
const c = lireTableauNutrition(['Energy 650kJ (155Cal) 1610kJ (385Cal)', 'Protein 3,1g 7.8g', 'Sugars 4.8g 12.O g', 'Sodium 72mg 180mg']);
proche(c.kcal, 384.8); assert.strictEqual(c.proteines, 7.8); assert.strictEqual(c.sucre, 12); proche(c.sel, 0.45);

// Huile d'olive : lignes poly / mono-insaturées après les saturées (ne doivent pas écraser les saturées)
const o = lireTableauNutrition(['Fat, total 13.7g 91.0g', '- saturated 2.1g 14.0g', '- trans 0.0g 0.0g', '- polyunsaturated 1.4g 10.0g', '- monounsaturated 9.2g 67.0g']);
assert.strictEqual(o.grasSatures, 14); assert.strictEqual(o.graisses, 91);
// Séparateur de milliers
proche(lireTableauNutrition(['Energy 420kJ 1,610kJ']).kcal, 384.8);

console.log('OK nutrition');
