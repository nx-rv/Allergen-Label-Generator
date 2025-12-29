import { processRecipes } from './processor.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  try {
    const filePath = process.argv[2] || path.join(__dirname, 'Recipes.xlsx');

    console.error(`Processing recipes from: ${filePath}`);
    console.error('This may take a while as we fetch allergen data from Open Food Facts API...\n');

    const results = await processRecipes(filePath);

    console.log(JSON.stringify(results, null, 2));

    const outputPath = path.join(__dirname, 'output.json');
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf8');
    console.error(`\n✓ Results saved to: ${outputPath}`);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
}

// Run the main function
main();

