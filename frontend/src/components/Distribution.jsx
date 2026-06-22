import { useEffect, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { api } from "../api.js";
import { fmt } from "../format.js";

export default function Distribution({ datasetId, numericColumns }) {
  const [column, setColumn] = useState(numericColumns[0] || "");
  const [bins, setBins] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => setColumn(numericColumns[0] || ""), [numericColumns]);

  useEffect(() => {
    if (!column) return;
    let active = true;
    setData(null);
    setError(null);
    api
      .distribution(datasetId, { column, bins })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [datasetId, column, bins]);

  const chartData = data
    ? data.bins.map((b) => ({ label: fmt(b.start, 1), count: b.count }))
    : [];
  const s = data?.stats;

  return (
    <div>
      <div className="card">
        <h3>Distribution</h3>
        <div className="controls">
          <label>
            Column
            <select value={column} onChange={(e) => setColumn(e.target.value)}>
              {numericColumns.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Bins
            <input type="number" min="5" max="100" value={bins} onChange={(e) => setBins(Number(e.target.value))} />
          </label>
        </div>
        {error && <div className="error">{error}</div>}
      </div>

      {s && (
        <div className="grid cols-4">
          <Stat label="Mean" value={fmt(s.mean)} />
          <Stat label="Median" value={fmt(s.median)} />
          <Stat label="Std dev" value={fmt(s.std)} />
          <Stat label="Skew" value={fmt(s.skew)} />
          <Stat label="Min" value={fmt(s.min)} />
          <Stat label="P25" value={fmt(s.p25)} />
          <Stat label="P75" value={fmt(s.p75)} />
          <Stat label="Max" value={fmt(s.max)} />
        </div>
      )}

      {data && (
        <div className="card">
          <h3>Histogram · {data.column}</h3>
          <ResponsiveContainer width="100%" height={360}>
            <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid stroke="#2a3344" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#8b97a7" tick={{ fontSize: 10 }} minTickGap={20} />
              <YAxis stroke="#8b97a7" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: "#161b22", border: "1px solid #2a3344" }}
                cursor={{ fill: "rgba(79,156,249,0.1)" }}
              />
              <Bar dataKey="count" fill="#4f9cf9" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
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
