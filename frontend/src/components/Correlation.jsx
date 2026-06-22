import { useEffect, useState } from "react";
import { api } from "../api.js";
import { fmt } from "../format.js";

// Blue (negative) -> grey (0) -> green (positive).
function heatColor(v) {
  if (v === null || v === undefined) return "#2a3344";
  const t = Math.max(-1, Math.min(1, v));
  if (t >= 0) {
    const g = Math.round(46 + (255 - 46) * (1 - t));
    return `rgb(${Math.round(120 * (1 - t))}, ${g + (204 - g) * 0}, ${Math.round(143 * (1 - t) + 100 * t)})`;
  }
  const a = -t;
  return `rgb(${Math.round(79 * a + 200 * (1 - a))}, ${Math.round(156 * a + 200 * (1 - a))}, ${Math.round(249 * a + 200 * (1 - a))})`;
}

export default function Correlation({ datasetId }) {
  const [method, setMethod] = useState("pearson");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setData(null);
    setError(null);
    api
      .correlation(datasetId, method)
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [datasetId, method]);

  return (
    <div className="card">
      <h3>Correlation matrix</h3>
      <div className="controls">
        <label>
          Method
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="pearson">Pearson</option>
            <option value="spearman">Spearman</option>
            <option value="kendall">Kendall</option>
          </select>
        </label>
      </div>

      {error && <div className="error">{error}</div>}
      {!data && !error && <div className="spinner">Computing…</div>}

      {data && (
        <div
          className="heatmap"
          style={{ gridTemplateColumns: `120px repeat(${data.columns.length}, 1fr)` }}
        >
          <div />
          {data.columns.map((c) => (
            <div key={`h-${c}`} className="heat-label col">{c}</div>
          ))}
          {data.matrix.map((row, i) => (
            <Row key={data.columns[i]} label={data.columns[i]} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, row }) {
  return (
    <>
      <div className="heat-label">{label}</div>
      {row.map((v, j) => (
        <div key={j} className="heat-cell" style={{ background: heatColor(v) }}>
          {fmt(v)}
        </div>
      ))}
    </>
  );
}
