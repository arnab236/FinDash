import axios from "axios";

// All calls go through the Node gateway under /api (proxied by Vite in dev).
const client = axios.create({ baseURL: "/api" });

function unwrap(promise) {
  return promise.then((r) => r.data).catch((err) => {
    const message = err.response?.data?.error || err.message || "Request failed";
    throw new Error(message);
  });
}

export const api = {
  health: () => unwrap(client.get("/health")),

  listDatasets: () => unwrap(client.get("/datasets")),

  uploadDataset: (file) => {
    const form = new FormData();
    form.append("file", file);
    return unwrap(
      client.post("/datasets", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
    );
  },

  deleteDataset: (id) => unwrap(client.delete(`/datasets/${id}`)),
  summary: (id) => unwrap(client.get(`/datasets/${id}/summary`)),
  preview: (id, limit = 25) => unwrap(client.get(`/datasets/${id}/preview`, { params: { limit } })),
  correlation: (id, method = "pearson") =>
    unwrap(client.get(`/datasets/${id}/correlation`, { params: { method } })),
  timeseries: (id, params) => unwrap(client.get(`/datasets/${id}/timeseries`, { params })),
  returns: (id, params) => unwrap(client.get(`/datasets/${id}/returns`, { params })),
  volatility: (id, params) => unwrap(client.get(`/datasets/${id}/volatility`, { params })),
  distribution: (id, params) => unwrap(client.get(`/datasets/${id}/distribution`, { params })),
};
