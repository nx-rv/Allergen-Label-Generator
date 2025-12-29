import ExcelJS from 'exceljs';
import fs from 'fs';

/**
 * Parses an Excel file and extracts recipes with their ingredients
 * @param {string} filePath - Path to the Excel file
 * @returns {Promise<Array>} Array of recipe objects with name and ingredients
 */
export async function parseExcelFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Excel file not found at path: ${filePath}`);
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error('Excel file does not contain any worksheets');
    }

    const recipes = {};
    let headers = [];
    let isFirstRow = true;
    let productColumnIndex = -1;
    let ingredientColumnIndex = -1;

    worksheet.eachRow((row, rowNumber) => {
      if (isFirstRow) {
        headers = row.values.slice(1).map(cell => 
          cell && cell.toString ? cell.toString().toLowerCase().trim() : ''
        );
        
        headers.forEach((header, index) => {
          if (header.includes('product') || header.includes('recipe') || header.includes('name')) {
            productColumnIndex = index;
          } else if (header.includes('ingredient')) {
            ingredientColumnIndex = index;
          }
        });
        
        if (productColumnIndex === -1) productColumnIndex = 0;
        if (ingredientColumnIndex === -1) ingredientColumnIndex = 1;
        
        isFirstRow = false;
        return;
      }

      const rowValues = row.values.slice(1);
      const recipeName = rowValues[productColumnIndex] && rowValues[productColumnIndex].toString 
        ? rowValues[productColumnIndex].toString().trim() 
        : '';
      const ingredient = rowValues[ingredientColumnIndex] && rowValues[ingredientColumnIndex].toString 
        ? rowValues[ingredientColumnIndex].toString().trim() 
        : '';

      if (recipeName && ingredient) {
        if (!recipes[recipeName]) {
          recipes[recipeName] = [];
        }

        const ingredients = ingredient.split(',').map(ing => ing.trim()).filter(ing => ing);
        recipes[recipeName].push(...ingredients);
      }
    });

    const recipeArray = Object.entries(recipes).map(([name, ingredients]) => ({
      recipe_name: name,
      ingredients: [...new Set(ingredients)]
    }));

    if (recipeArray.length === 0) {
      throw new Error('No recipes found in the Excel file. Please check the file format.');
    }

    return recipeArray;
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('does not contain')) {
      throw error;
    }
    throw new Error(`Error parsing Excel file: ${error.message}`);
  }
}

