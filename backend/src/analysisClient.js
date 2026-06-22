import axios from "axios";
import FormData from "form-data";
import { config } from "./config.js";

// Thin client around the Python analysis engine. All requests are proxied
// here so the React app only ever talks to this Node gateway.
const http = axios.create({
  baseURL: config.analysisServiceUrl,
  timeout: 30000,
});

/** Normalise an axios error into an Express-friendly { status, message }. */
export function toHttpError(error) {
  if (error.response) {
    const detail = error.response.data?.detail || error.response.statusText;
    return { status: error.response.status, message: detail };
  }
  if (error.code === "ECONNREFUSED" || error.code === "ECONNABORTED") {
    return {
      status: 503,
      message: "Analysis engine is unavailable. Is the Python service running?",
    };
  }
  return { status: 500, message: error.message || "Unknown gateway error" };
}

export const analysis = {
  health: () => http.get("/health").then((r) => r.data),

  uploadDataset: (buffer, filename) => {
    const form = new FormData();
    form.append("file", buffer, { filename, contentType: "text/csv" });
    return http
      .post("/datasets", form, { headers: form.getHeaders() })
      .then((r) => r.data);
  },

  listDatasets: () => http.get("/datasets").then((r) => r.data),
  deleteDataset: (id) => http.delete(`/datasets/${id}`).then((r) => r.data),
  summary: (id) => http.get(`/datasets/${id}/summary`).then((r) => r.data),
  preview: (id, limit) =>
    http.get(`/datasets/${id}/preview`, { params: { limit } }).then((r) => r.data),
  correlation: (id, params) =>
    http.get(`/datasets/${id}/correlation`, { params }).then((r) => r.data),
  timeseries: (id, params) =>
    http.get(`/datasets/${id}/timeseries`, { params }).then((r) => r.data),
  returns: (id, params) =>
    http.get(`/datasets/${id}/returns`, { params }).then((r) => r.data),
  volatility: (id, params) =>
    http.get(`/datasets/${id}/volatility`, { params }).then((r) => r.data),
  distribution: (id, params) =>
    http.get(`/datasets/${id}/distribution`, { params }).then((r) => r.data),
};
