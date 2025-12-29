import axios from 'axios';

/**
 * Ingredient knowledge base for common ingredients and their allergens
 * This helps when Open Food Facts API doesn't have data
 */
const ingredientKnowledgeBase = {
  'dough': ['gluten'],
  'flour': ['gluten'],
  'wheat': ['gluten'],
  'bread': ['gluten'],
  'pasta': ['gluten'],
  'cheese': ['milk'],
  'mozzarella cheese': ['milk'],
  'mozzarella': ['milk'],
  'cheddar cheese': ['milk'],
  'parmesan cheese': ['milk'],
  'butter': ['milk'],
  'milk': ['milk'],
  'cream': ['milk'],
  'egg': ['egg'],
  'eggs': ['egg'],
  'fish': ['fish'],
  'anchovies': ['fish'],
  'salmon': ['fish'],
  'tuna': ['fish'],
  'shrimp': ['crustaceans'],
  'prawns': ['crustaceans'],
  'crab': ['crustaceans'],
  'lobster': ['crustaceans'],
  'mussels': ['molluscs'],
  'oysters': ['molluscs'],
  'clams': ['molluscs'],
  'soy': ['soy'],
  'soybean': ['soy'],
  'soy sauce': ['soy'],
  'tofu': ['soy'],
  'peanuts': ['peanuts'],
  'peanut': ['peanuts'],
  'almonds': ['tree nuts'],
  'walnuts': ['tree nuts'],
  'cashews': ['tree nuts'],
  'hazelnuts': ['tree nuts'],
  'pistachios': ['tree nuts'],
  'sesame': ['sesame'],
  'sesame seeds': ['sesame'],
  'mustard': ['mustard'],
  'celery': ['celery'],
  'sulphites': ['sulphites'],
  'sulfites': ['sulphites'],
};

/**
 * Maps Open Food Facts allergen tags to standardized allergen names
 * @param {Array<string>} allergenTags - Array of allergen tags from API
 * @returns {Array<string>} Array of standardized allergen names
 */
function normalizeAllergens(allergenTags) {
  if (!allergenTags || !Array.isArray(allergenTags)) {
    return [];
  }

  // Common allergen mappings
  const allergenMap = {
    'en:gluten': 'gluten',
    'en:milk': 'milk',
    'en:eggs': 'egg',
    'en:fish': 'fish',
    'en:crustaceans': 'crustaceans',
    'en:molluscs': 'molluscs',
    'en:soybeans': 'soy',
    'en:peanuts': 'peanuts',
    'en:nuts': 'tree nuts',
    'en:sesame-seeds': 'sesame',
    'en:sulphites': 'sulphites',
    'en:mustard': 'mustard',
    'en:lupin': 'lupin',
    'en:celery': 'celery',
  };

  const normalized = new Set();
  
  allergenTags.forEach(tag => {
    // Remove language prefix (en:, fr:, etc.)
    const cleanTag = tag.toLowerCase().replace(/^[a-z]{2}:/, '');
    
    // Check direct mapping first
    if (allergenMap[tag.toLowerCase()]) {
      normalized.add(allergenMap[tag.toLowerCase()]);
    } else if (allergenMap[`en:${cleanTag}`]) {
      normalized.add(allergenMap[`en:${cleanTag}`]);
    } else {
      // Try to match partial patterns
      if (cleanTag.includes('gluten') || cleanTag.includes('wheat')) {
        normalized.add('gluten');
      } else if (cleanTag.includes('milk') || cleanTag.includes('lactose')) {
        normalized.add('milk');
      } else if (cleanTag.includes('egg')) {
        normalized.add('egg');
      } else if (cleanTag.includes('fish')) {
        normalized.add('fish');
      } else if (cleanTag.includes('soy')) {
        normalized.add('soy');
      } else if (cleanTag.includes('nut') && !cleanTag.includes('peanut')) {
        normalized.add('tree nuts');
      } else if (cleanTag.includes('peanut')) {
        normalized.add('peanuts');
      } else {
        // Keep the cleaned tag as fallback
        normalized.add(cleanTag.replace(/-/g, ' '));
      }
    }
  });

  return Array.from(normalized);
}

/**
 * Searches for an ingredient in Open Food Facts API and returns allergen information
 * @param {string} ingredient - Name of the ingredient to search for
 * @returns {Promise<Object|null>} Object with allergens array or null if not found
 */
export async function getAllergenInfo(ingredient) {
  if (!ingredient || typeof ingredient !== 'string' || ingredient.trim().length === 0) {
    return null;
  }

  const cleanIngredient = ingredient.trim().toLowerCase();

  if (ingredientKnowledgeBase[cleanIngredient]) {
    return {
      allergens: ingredientKnowledgeBase[cleanIngredient],
      source: 'knowledge_base'
    };
  }
  
  for (const [key, allergens] of Object.entries(ingredientKnowledgeBase)) {
    if (cleanIngredient.includes(key) || key.includes(cleanIngredient)) {
      return {
        allergens: allergens,
        source: 'knowledge_base'
      };
    }
  }
  
  try {
    const searchResponse = await axios.get('https://world.openfoodfacts.org/cgi/search.pl', {
      params: {
        action: 'process',
        tagtype_0: 'categories',
        tag_contains_0: 'contains',
        tag_0: cleanIngredient,
        page_size: 5,
        json: true,
        fields: 'product_name,allergens,allergens_tags,allergens_from_ingredients,ingredients_text'
      },
      headers: {
        'User-Agent': 'AllergenLabelGenerator/1.0 (Node.js)'
      },
      timeout: 10000
    });

    let products = searchResponse.data?.products || [];
    
    if (products.length === 0) {
      const altResponse = await axios.get('https://world.openfoodfacts.org/cgi/search.pl', {
        params: {
          action: 'process',
          search_terms: cleanIngredient,
          page_size: 5,
          json: true,
          fields: 'product_name,allergens,allergens_tags,allergens_from_ingredients,ingredients_text'
        },
        headers: {
          'User-Agent': 'AllergenLabelGenerator/1.0 (Node.js)'
        },
        timeout: 10000
      });
      
      products = altResponse.data?.products || [];
    }

    let bestMatch = null;
    let bestScore = 0;

    for (const product of products) {
      if (!product.allergens_tags || product.allergens_tags.length === 0) {
        continue;
      }

      const productName = (product.product_name || '').toLowerCase();
      const ingredientsText = (product.ingredients_text || '').toLowerCase();
      let score = 0;

      if (productName.includes(cleanIngredient)) {
        score += 10;
      }
      
      if (ingredientsText.includes(cleanIngredient)) {
        score += 5;
      }

      score += product.allergens_tags.length;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = product;
      }
    }

    if (bestMatch && bestMatch.allergens_tags && bestMatch.allergens_tags.length > 0) {
      const allergens = normalizeAllergens(bestMatch.allergens_tags);
      return {
        allergens: allergens,
        source: 'openfoodfacts'
      };
    }

    if (products.length > 0 && products[0].allergens) {
      const allergensText = products[0].allergens.toLowerCase();
      const extractedAllergens = [];
      
      const allergenKeywords = {
        'gluten': ['gluten', 'wheat', 'barley', 'rye'],
        'milk': ['milk', 'dairy', 'lactose', 'cheese', 'butter', 'cream'],
        'egg': ['egg'],
        'fish': ['fish'],
        'soy': ['soy', 'soya'],
        'peanuts': ['peanut'],
        'tree nuts': ['almond', 'walnut', 'cashew', 'pistachio', 'hazelnut'],
        'sesame': ['sesame'],
        'sulphites': ['sulphite', 'sulfite'],
        'mustard': ['mustard'],
        'celery': ['celery'],
        'crustaceans': ['crustacean', 'shrimp', 'crab', 'lobster'],
        'molluscs': ['mollusc', 'mussel', 'oyster', 'clam']
      };

      Object.entries(allergenKeywords).forEach(([allergen, keywords]) => {
        if (keywords.some(keyword => allergensText.includes(keyword))) {
          extractedAllergens.push(allergen);
        }
      });

      if (extractedAllergens.length > 0) {
        return {
          allergens: extractedAllergens,
          source: 'extracted'
        };
      }
    }

    return null;
  } catch (error) {
    // Handle specific error cases
    if (error.code === 'ECONNABORTED') {
      console.warn(`Timeout while fetching allergen info for: ${ingredient}`);
    } else if (error.response) {
      console.warn(`API error for ingredient ${ingredient}: ${error.response.status}`);
    } else {
      console.warn(`Error fetching allergen info for ${ingredient}: ${error.message}`);
    }
    return null;
  }
}

/**
 * Batch process multiple ingredients with rate limiting
 * @param {Array<string>} ingredients - Array of ingredient names
 * @param {number} delayMs - Delay between API calls in milliseconds
 * @returns {Promise<Map>} Map of ingredient -> allergen info
 */
export async function batchGetAllergenInfo(ingredients, delayMs = 500) {
  const results = new Map();
  
  for (const ingredient of ingredients) {
    const allergenInfo = await getAllergenInfo(ingredient);
    results.set(ingredient, allergenInfo);
    
    if (delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  
  return results;
}

