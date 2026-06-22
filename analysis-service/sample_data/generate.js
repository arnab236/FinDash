// Generates a synthetic daily stock price dataset (geometric random walk).
// Run: node generate.js  -> writes sample_stocks.csv next to this file.
const fs = require("fs");
const path = require("path");

const out = path.join(__dirname, "sample_stocks.csv");
const rows = ["Date,AAPL,MSFT,GOOGL,Volume"];
const price = { AAPL: 130, MSFT: 240, GOOGL: 90 };
const vol = { AAPL: 0.018, MSFT: 0.016, GOOGL: 0.02 };
const drift = { AAPL: 0.0006, MSFT: 0.0005, GOOGL: 0.0004 };

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

let d = new Date("2023-01-02");
for (let i = 0; i < 260; i++) {
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  for (const t of ["AAPL", "MSFT", "GOOGL"]) {
    price[t] = price[t] * (1 + drift[t] + vol[t] * gauss());
  }
  const v = Math.round(5e7 + 1e7 * gauss() + 5e6 * Math.sin(i / 10));
  const ds = d.toISOString().slice(0, 10);
  rows.push(
    `${ds},${price.AAPL.toFixed(2)},${price.MSFT.toFixed(2)},${price.GOOGL.toFixed(2)},${Math.max(v, 1e6)}`
  );
  d.setDate(d.getDate() + 1);
}

fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(`wrote ${rows.length - 1} rows to ${out}`);
