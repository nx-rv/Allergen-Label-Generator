import { parseExcelFile } from './utils/excelParser.js';
import { getAllergenInfo } from './utils/apiClient.js';

/**
 * Processes recipes from Excel file and generates allergen labels
 * @param {string} filePath - Path to the Excel file
 * @returns {Promise<Object>} Structured JSON object with allergen details for each recipe
 */
export async function processRecipes(filePath) {
  try {
    const recipes = await parseExcelFile(filePath);

    if (!recipes || recipes.length === 0) {
      throw new Error('No recipes found in the Excel file');
    }

    const results = {
      recipes: []
    };

    for (const recipe of recipes) {
      const recipeName = recipe.recipe_name;
      const ingredients = recipe.ingredients;

      if (!ingredients || ingredients.length === 0) {
        results.recipes.push({
          recipe_name: recipeName,
          allergens: [],
          flagged_ingredients: {},
          unrecognized_ingredients: [],
          message: 'No ingredients found for this recipe.'
        });
        continue;
      }

      const allergensSet = new Set();
      const flaggedIngredients = {};
      const unrecognizedIngredients = [];

      for (const ingredient of ingredients) {
        const allergenInfo = await getAllergenInfo(ingredient);
        
        if (allergenInfo && allergenInfo.allergens && allergenInfo.allergens.length > 0) {
          flaggedIngredients[ingredient] = allergenInfo.allergens;

          allergenInfo.allergens.forEach(allergen => allergensSet.add(allergen));
        } else {
          unrecognizedIngredients.push(ingredient);
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      let message = 'Processed successfully.';
      if (unrecognizedIngredients.length > 0) {
        if (unrecognizedIngredients.length === ingredients.length) {
          message = 'No allergens were found for any ingredients.';
        } else {
          message = 'Some ingredients were not recognized.';
        }
      }

      results.recipes.push({
        recipe_name: recipeName,
        allergens: Array.from(allergensSet).sort(),
        flagged_ingredients: flaggedIngredients,
        unrecognized_ingredients: unrecognizedIngredients,
        message: message
      });
    }

    return results;
  } catch (error) {
    throw new Error(`Error processing recipes: ${error.message}`);
  }
}

