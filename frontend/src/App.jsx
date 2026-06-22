import { useEffect, useState } from "react";
import { api } from "./api.js";
import Uploader from "./components/Uploader.jsx";
import Overview from "./components/Overview.jsx";
import Correlation from "./components/Correlation.jsx";
import TimeSeries from "./components/TimeSeries.jsx";
import Returns from "./components/Returns.jsx";
import Distribution from "./components/Distribution.jsx";

const TABS = ["Overview", "Time Series", "Returns", "Correlation", "Distribution"];

export default function App() {
  const [datasets, setDatasets] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [meta, setMeta] = useState(null); // { numeric_columns, date_column }
  const [tab, setTab] = useState("Overview");
  const [health, setHealth] = useState(null);

  function refreshDatasets() {
    api.listDatasets().then(setDatasets).catch(() => setDatasets([]));
  }

  useEffect(() => {
    refreshDatasets();
    api.health().then(setHealth).catch(() => setHealth({ engine: { status: "down" } }));
  }, []);

  // Load column metadata whenever the active dataset changes.
  useEffect(() => {
    if (!activeId) {
      setMeta(null);
      return;
    }
    let active = true;
    api
      .summary(activeId)
      .then((s) => active && setMeta(s))
      .catch(() => active && setMeta(null));
    return () => {
      active = false;
    };
  }, [activeId]);

  function handleUploaded(dataset) {
    refreshDatasets();
    setActiveId(dataset.id);
    setTab("Overview");
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    await api.deleteDataset(id).catch(() => {});
    if (activeId === id) setActiveId(null);
    refreshDatasets();
  }

  const numericColumns = meta?.numeric_columns || [];
  const dateColumn = meta?.date_column || "";
  const engineUp = health?.engine?.status === "ok";

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          Fin<span>Dash</span>
          <small>Financial Data Analysis</small>
        </div>

        <Uploader onUploaded={handleUploaded} />

        <div>
          <div className="section-title">Datasets</div>
          {datasets.length === 0 && (
            <div style={{ color: "var(--muted)", fontSize: 13 }}>No datasets yet.</div>
          )}
          {datasets.map((d) => (
            <div
              key={d.id}
              className={`dataset-item ${activeId === d.id ? "active" : ""}`}
              onClick={() => setActiveId(d.id)}
            >
              <div>
                {d.name}
                <div className="meta">{d.rows} rows · {d.columns.length} cols</div>
              </div>
              <button className="del" title="Delete" onClick={(e) => handleDelete(d.id, e)}>✕</button>
            </div>
          ))}
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <h1>{activeId ? datasets.find((d) => d.id === activeId)?.name : "Dashboard"}</h1>
          <div className="health">
            <span className={`dot ${engineUp ? "ok" : "down"}`} />
            Analysis engine {engineUp ? "online" : "offline"}
          </div>
        </div>

        {!activeId ? (
          <div className="card">
            <div className="empty">
              Upload a CSV or pick a dataset from the sidebar to start analysing.
            </div>
          </div>
        ) : (
          <>
            <div className="tabs">
              {TABS.map((t) => (
                <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
                  {t}
                </button>
              ))}
            </div>

            {tab === "Overview" && <Overview datasetId={activeId} />}
            {tab === "Time Series" && (
              <TimeSeries datasetId={activeId} numericColumns={numericColumns} dateColumn={dateColumn} />
            )}
            {tab === "Returns" && (
              <Returns datasetId={activeId} numericColumns={numericColumns} dateColumn={dateColumn} />
            )}
            {tab === "Correlation" && <Correlation datasetId={activeId} />}
            {tab === "Distribution" && (
              <Distribution datasetId={activeId} numericColumns={numericColumns} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
