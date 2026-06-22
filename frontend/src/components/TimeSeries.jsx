import { useEffect, useState } from "react";
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { api } from "../api.js";
import { COLORS, fmt } from "../format.js";

export default function TimeSeries({ datasetId, numericColumns, dateColumn }) {
  const [column, setColumn] = useState(numericColumns[0] || "");
  const [windows, setWindows] = useState("20,50");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => setColumn(numericColumns[0] || ""), [numericColumns]);

  useEffect(() => {
    if (!column) return;
    let active = true;
    setData(null);
    setError(null);
    api
      .timeseries(datasetId, { column, windows, date_column: dateColumn || undefined })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [datasetId, column, windows, dateColumn]);

  const chartData = data
    ? data.labels.map((label, i) => {
        const point = { label, value: data.values[i] };
        for (const key of Object.keys(data.moving_averages)) {
          point[key] = data.moving_averages[key][i];
        }
        return point;
      })
    : [];

  const maKeys = data ? Object.keys(data.moving_averages) : [];

  return (
    <div className="card">
      <h3>Price &amp; moving averages</h3>
      <div className="controls">
        <label>
          Column
          <select value={column} onChange={(e) => setColumn(e.target.value)}>
            {numericColumns.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>
          MA windows
          <select value={windows} onChange={(e) => setWindows(e.target.value)}>
            <option value="20,50">20, 50</option>
            <option value="10,30">10, 30</option>
            <option value="50,200">50, 200</option>
            <option value="5,20,60">5, 20, 60</option>
          </select>
        </label>
      </div>

      {error && <div className="error">{error}</div>}
      {!data && !error && <div className="spinner">Loading…</div>}

      {data && (
        <ResponsiveContainer width="100%" height={420}>
          <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
            <CartesianGrid stroke="#2a3344" strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke="#8b97a7" tick={{ fontSize: 11 }} minTickGap={40} />
            <YAxis stroke="#8b97a7" tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{ background: "#161b22", border: "1px solid #2a3344" }}
              formatter={(v) => fmt(v)}
            />
            <Legend />
            <Line type="monotone" dataKey="value" name={column} stroke={COLORS[0]} dot={false} strokeWidth={2} />
            {maKeys.map((key, i) => (
              <Line key={key} type="monotone" dataKey={key} stroke={COLORS[(i + 1) % COLORS.length]} dot={false} strokeWidth={1.5} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
