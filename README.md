# Allergen Label Generator

A simple Node.js script that reads recipes from an Excel file and figures out which allergens should be listed on the product label using the Open Food Facts API.

## Setup

First, install the dependencies:

```bash
npm install
```

Then download the Excel file (or just put your own `Recipes.xlsx` file in the project folder):

```bash
curl -L "https://docs.google.com/spreadsheets/d/19kBqaSd2V-Q0PtFhM3wyfQ3R_gE7UMmW/export?format=xlsx" -o Recipes.xlsx
```

## Running

Just run:

```bash
npm start
```

Or if you have a different Excel file:

```bash
node index.js path/to/your/file.xlsx
```

The script will process all recipes, look up allergens for each ingredient, and output the results as JSON. It also saves everything to `output.json`.

## Output Format

The output looks something like this:

```json
{
  "recipes": [
    {
      "recipe_name": "Margherita",
      "allergens": ["gluten", "milk"],
      "flagged_ingredients": {
        "dough": ["gluten"],
        "mozzarella cheese": ["milk"]
      },
      "unrecognized_ingredients": ["tomato sauce", "basil"],
      "message": "Some ingredients were not recognized."
    }
  ]
}
```

## How It Works

The script does a few things:

1. **Reads the Excel file** - Parses recipes and their ingredients from the spreadsheet
2. **Looks up allergens** - For each ingredient, it checks a built-in knowledge base first (for common stuff like cheese, eggs, etc.), then falls back to the Open Food Facts API
3. **Handles missing data** - If an ingredient isn't found, it gets marked as "unrecognized" but doesn't break the whole process
4. **Returns results** - Combines everything into a structured JSON output

There's a 500ms delay between API calls to avoid hitting rate limits. This means it might take a minute or two to process a lot of recipes.

## Notes

- The Excel file should have "Product" and "Ingredients" columns (or similar names)
- Some ingredients might not be found in the Open Food Facts database - that's okay, they'll just show up as unrecognized
- If you get timeout errors, the API might be slow or your internet connection might be having issues. Just try again.

## Project Structure

```
.
├── index.js              # Main entry point
├── processor.js          # Processes recipes and looks up allergens
├── utils/
│   ├── excelParser.js   # Reads the Excel file
│   └── apiClient.js     # Talks to Open Food Facts API
└── package.json
```

## Potential Improvements

If I had more time, here's what I'd add:

- **Caching** - Store allergen lookups in a local cache to avoid repeated API calls for the same ingredients
- **Parallel processing** - Process multiple ingredients at once (with rate limiting) to speed things up
- **Better matching** - Improve ingredient name matching to handle variations like "cheese" vs "cheddar cheese"
- **Multiple data sources** - Add support for other allergen databases to improve coverage
- **API endpoint** - Wrap this in a simple Express server so it can be called via HTTP
- **Tests** - Add some unit tests to make sure everything works correctly
- **Better error messages** - More helpful feedback when things go wrong

For production use, I'd probably add a database to store ingredient-allergen mappings, implement proper logging, and maybe build a simple web interface for uploading files.

## Credits

Uses the [Open Food Facts API](https://world.openfoodfacts.org/) for allergen data. Built with Node.js, ExcelJS for parsing, and Axios for API calls.
