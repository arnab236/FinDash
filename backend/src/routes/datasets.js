import { Router } from "express";
import multer from "multer";
import { analysis, toHttpError } from "../analysisClient.js";

const router = Router();

// Keep uploads in memory (max 25 MB); we immediately forward them to Python.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

/** Wrap an async handler so proxy errors become clean HTTP responses. */
const proxy = (handler) => async (req, res) => {
  try {
    const data = await handler(req);
    res.json(data);
  } catch (error) {
    const { status, message } = toHttpError(error);
    res.status(status).json({ error: message });
  }
};

router.post(
  "/",
  upload.single("file"),
  proxy((req) => {
    if (!req.file) throw { message: "No file uploaded", response: { status: 400 } };
    return analysis.uploadDataset(req.file.buffer, req.file.originalname);
  })
);

router.get("/", proxy(() => analysis.listDatasets()));
router.delete("/:id", proxy((req) => analysis.deleteDataset(req.params.id)));
router.get("/:id/summary", proxy((req) => analysis.summary(req.params.id)));
router.get("/:id/preview", proxy((req) => analysis.preview(req.params.id, req.query.limit)));
router.get("/:id/correlation", proxy((req) => analysis.correlation(req.params.id, req.query)));
router.get("/:id/timeseries", proxy((req) => analysis.timeseries(req.params.id, req.query)));
router.get("/:id/returns", proxy((req) => analysis.returns(req.params.id, req.query)));
router.get("/:id/volatility", proxy((req) => analysis.volatility(req.params.id, req.query)));
router.get("/:id/distribution", proxy((req) => analysis.distribution(req.params.id, req.query)));

export default router;
