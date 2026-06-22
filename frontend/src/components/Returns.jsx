import { useEffect, useState } from "react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { api } from "../api.js";
import { fmt, pct } from "../format.js";

export default function Returns({ datasetId, numericColumns, dateColumn }) {
  const [column, setColumn] = useState(numericColumns[0] || "");
  const [kind, setKind] = useState("simple");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => setColumn(numericColumns[0] || ""), [numericColumns]);

  useEffect(() => {
    if (!column) return;
    let active = true;
    setData(null);
    setError(null);
    api
      .returns(datasetId, { column, kind, date_column: dateColumn || undefined })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [datasetId, column, kind, dateColumn]);

  const m = data?.metrics;
  const cumData = data
    ? data.labels.map((label, i) => ({
        label,
        cumulative: data.cumulative_returns[i],
        drawdown: data.drawdown[i],
      }))
    : [];

  return (
    <div>
      <div className="card">
        <h3>Returns analysis</h3>
        <div className="controls">
          <label>
            Column
            <select value={column} onChange={(e) => setColumn(e.target.value)}>
              {numericColumns.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Return type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="simple">Simple</option>
              <option value="log">Log</option>
            </select>
          </label>
        </div>
        {error && <div className="error">{error}</div>}
      </div>

      {m && (
        <div className="grid cols-4">
          <Metric label="Annualized return" value={pct(m.annualized_return)} signed={m.annualized_return} />
          <Metric label="Annualized volatility" value={pct(m.annualized_volatility)} />
          <Metric label="Sharpe ratio" value={fmt(m.sharpe_ratio)} signed={m.sharpe_ratio} />
          <Metric label="Max drawdown" value={pct(m.max_drawdown)} signed={m.max_drawdown} />
          <Metric label="Best day" value={pct(m.best_day)} signed={m.best_day} />
          <Metric label="Worst day" value={pct(m.worst_day)} signed={m.worst_day} />
          <Metric label="Skew" value={fmt(m.skew)} />
          <Metric label="Kurtosis" value={fmt(m.kurtosis)} />
        </div>
      )}

      {data && (
        <div className="card">
          <h3>Cumulative return &amp; drawdown</h3>
          <ResponsiveContainer width="100%" height={360}>
            <AreaChart data={cumData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <defs>
                <linearGradient id="cum" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2ecc8f" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#2ecc8f" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="dd" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f0616d" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#f0616d" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#2a3344" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#8b97a7" tick={{ fontSize: 11 }} minTickGap={40} />
              <YAxis stroke="#8b97a7" tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
              <Tooltip
                contentStyle={{ background: "#161b22", border: "1px solid #2a3344" }}
                formatter={(v, name) => [pct(v), name === "cumulative" ? "Cumulative" : "Drawdown"]}
              />
              <Area type="monotone" dataKey="cumulative" stroke="#2ecc8f" fill="url(#cum)" strokeWidth={2} />
              <Area type="monotone" dataKey="drawdown" stroke="#f0616d" fill="url(#dd)" strokeWidth={1.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, signed }) {
  const cls = signed === undefined ? "" : signed >= 0 ? "pos" : "neg";
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className={`value ${cls}`}>{value}</div>
    </div>
  );
}
