import "dotenv/config";

export const config = {
  port: Number(process.env.PORT) || 4000,
  analysisServiceUrl: process.env.ANALYSIS_SERVICE_URL || "http://127.0.0.1:8000",
  corsOrigin: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim()),
};
