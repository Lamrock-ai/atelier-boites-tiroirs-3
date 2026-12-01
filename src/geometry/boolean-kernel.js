/**
 * Adaptateur du futur moteur booléen.
 * La bibliothèque manifold-3d est déclarée dans package.json.
 * Les booléens ne sont volontairement pas simulés ici : ils seront activés
 * après intégration et tests du noyau sur des solides fermés/manifold.
 */
export const BOOLEAN_OPERATIONS = ['union', 'difference', 'intersection', 'split'];

export function describeBoolean(operation) {
  const descriptions = {
    union: 'Fusionne les volumes A et B.',
    difference: 'Soustrait le volume B du volume A.',
    intersection: 'Conserve uniquement le volume commun à A et B.',
    split: 'Divise le solide avec un outil de coupe.'
  };
  if (!descriptions[operation]) throw new Error(`Opération booléenne inconnue : ${operation}`);
  return descriptions[operation];
}

export async function initializeBooleanKernel() {
  try {
    const module = await import('manifold-3d');
    return { available: true, module };
  } catch (error) {
    return { available: false, error: error.message };
  }
}
