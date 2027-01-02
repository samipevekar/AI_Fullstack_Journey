import express from "express";
import multer from "multer";
import { answerQuestion, ingestDocument, ingestPdf } from "./rag.mjs";

const app = express();
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post("/ingest-pdf", upload.single("file"), async (req, res) => {
  if (!req.file || req.file.mimetype !== "application/pdf") {
    return res.status(400).json({ error: "a PDF file is required" });
  }

  try {
    res.json(await ingestPdf(req.file.originalname, req.file.buffer));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "something went wrong" });
  }
});

app.post("/chat", async (req, res) => {
  const question = req.body?.question;

  const source = req.body?.source ?? null;

  if (source !== null && typeof source !== "string") {
    return res.status(400).json({ error: "source must be a string" });
  }

  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).json({ error: "question is required" });
  }

  try {
    res.json(await answerQuestion(question.trim(), source));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "something went wrong" });
  }
});

app.post("/ingest", async (req, res) => {
  const { source, text } = req.body ?? {};

  if (typeof source !== "string" || !source.trim() || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "source and text are required" });
  }

  try {
    res.json(await ingestDocument(source.trim(), text));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "something went wrong" });
  }
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({
    error: err.status === 400 ? "invalid JSON" : "something went wrong",
  });
});

app.listen(3000, () => console.log("running on http://localhost:3000"));
