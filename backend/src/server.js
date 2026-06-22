import express from "express";
import cors from "cors";
import morgan from "morgan";
import { config } from "./config.js";
import { analysis, toHttpError } from "./analysisClient.js";
import datasetsRouter from "./routes/datasets.js";

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use(morgan("dev"));

// Gateway health: reports its own status plus the analysis engine's.
app.get("/api/health", async (_req, res) => {
  try {
    const engine = await analysis.health();
    res.json({ gateway: "ok", engine });
  } catch (error) {
    const { message } = toHttpError(error);
    res.status(200).json({ gateway: "ok", engine: { status: "down", message } });
  }
});

app.use("/api/datasets", datasetsRouter);

// Fallback error handler (e.g. multer file-size errors).
app.use((err, _req, res, _next) => {
  const { status, message } = toHttpError(err);
  res.status(status || 500).json({ error: message });
});

app.listen(config.port, () => {
  console.log(`FinDash gateway listening on http://localhost:${config.port}`);
  console.log(`Proxying analysis engine at ${config.analysisServiceUrl}`);
});
