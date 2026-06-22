import { useEffect, useState } from "react";
import { api } from "../api.js";
import { fmt } from "../format.js";

export default function Overview({ datasetId }) {
  const [summary, setSummary] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setSummary(null);
    setPreview(null);
    setError(null);
    Promise.all([api.summary(datasetId), api.preview(datasetId, 25)])
      .then(([s, p]) => {
        if (!active) return;
        setSummary(s);
        setPreview(p);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [datasetId]);

  if (error) return <div className="error">{error}</div>;
  if (!summary || !preview) return <div className="spinner">Loading overview…</div>;

  return (
    <div>
      <div className="grid cols-4">
        <Stat label="Rows" value={summary.rows.toLocaleString()} />
        <Stat label="Columns" value={summary.columns} />
        <Stat label="Numeric columns" value={summary.numeric_columns.length} />
        <Stat label="Date column" value={summary.date_column || "none detected"} />
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <h3>Column profile</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Column</th><th>Kind</th><th>Type</th><th>Non-null</th>
                <th>Nulls</th><th>Unique</th><th>Mean</th><th>Std</th><th>Min</th><th>Max</th>
              </tr>
            </thead>
            <tbody>
              {summary.profile.map((c) => (
                <tr key={c.name}>
                  <td>{c.name}</td><td>{c.kind}</td><td>{c.dtype}</td>
                  <td>{c.non_null}</td><td>{c.nulls}</td><td>{c.unique}</td>
                  <td>{c.kind === "numeric" ? fmt(c.mean) : "—"}</td>
                  <td>{c.kind === "numeric" ? fmt(c.std) : "—"}</td>
                  <td>{c.kind === "numeric" ? fmt(c.min) : "—"}</td>
                  <td>{c.kind === "numeric" ? fmt(c.max) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Data preview (first {preview.rows.length} rows)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{preview.columns.map((c) => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {preview.rows.map((row, i) => (
                <tr key={i}>
                  {preview.columns.map((c) => (
                    <td key={c}>{typeof row[c] === "number" ? fmt(row[c]) : String(row[c] ?? "—")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}
