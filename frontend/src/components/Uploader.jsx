import { useRef, useState } from "react";
import { api } from "../api.js";

export default function Uploader({ onUploaded }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataset = await api.uploadDataset(file);
      onUploaded(dataset);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h3>Upload a dataset (CSV)</h3>
      {error && <div className="error">{error}</div>}
      <div
        className={`dropzone ${drag ? "drag" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        {busy ? "Uploading & analysing…" : "Click to browse or drop a .csv file here"}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>
      <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 0 }}>
        Tip: a sample file ships at <code>analysis-service/sample_data/sample_stocks.csv</code>.
        It expects a date column plus one or more numeric price/volume columns.
      </p>
    </div>
  );
}
