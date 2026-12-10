# When Cleaner Electricity Still Means More Fossil Power

CMSC471 Assignment 3 · Varun Kota and Anish Chidella · Group 35

**Live demo:** https://programlog.github.io/cmsc471-a3/

An interactive explainer about how a country's electricity can get cleaner while it still burns more fossil fuel. It's written for people who read energy news, see headlines about record clean shares, and want to know whether fossil power actually went down.

Pick a year and a country. Then:

- the scatterplot shows how all eight countries changed since 2000
- a short write-up explains what happened in the selected country
- an area chart shows that country's clean and fossil generation over time
- a break-even bar shows how clean the mix would have needed to be to keep fossil generation at its 2000 level

## Running it

It's plain HTML, CSS and JavaScript with no build step. Because the page loads a CSV, it needs a local server rather than opening the file directly:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Files

- `index.html`: page layout and explanatory text
- `css/styles.css`: styles
- `js/charts.js`: data loading, the three linked charts and the per-country write-ups (our code)
- `js/d3.v7.min.js`: D3 7.9.0, bundled so the page works offline (ISC license, see `js/d3-LICENSE.txt`)
- `data/electricity.csv`: the processed dataset

## Data

Source: [Ember Yearly Electricity Data](https://ember-energy.org/data/yearly-electricity-data/), global CSV, licensed CC BY 4.0.

From the full file we kept eight countries (Australia, Brazil, Germany, Mexico, South Africa, Türkiye, the UK and the US) and the years 2000 to 2024. For each country and year we took Ember's "Clean" and "Fossil" rows and joined them into one row. We kept Ember's published values as they are.

`data/electricity.csv` has 200 rows (8 countries × 25 years) and 5 columns:

| column | meaning |
|---|---|
| `country` | country name |
| `year` | year (integer) |
| `clean_share` | clean generation as a percent of total generation |
| `clean_twh` | clean generation (renewables plus nuclear), TWh |
| `fossil_twh` | fossil generation, TWh |

Calculations done in the browser:

- **Scatterplot:** the selected year's clean share and fossil generation minus their 2000 values.
- **Break-even share:** 1 − (2000 fossil generation ÷ selected year's clean plus fossil generation). This is the clean share that would have kept fossil generation at its 2000 level.

## Acknowledgements

- Data: Ember, Yearly Electricity Data (CC BY 4.0).
- Charts built with [D3.js](https://d3js.org/) (ISC license).
