import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 10000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(root, "public")));

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, app: "REALITY AI", mode: "free-community-video" });
});

app.post("/api/chat", (req, res) => {
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Message required" });
  }
  res.json({
    reply: req.body.language === "en"
      ? "Your prompt is ready. Open a free community video generator to render it."
      : "وصفك جاهز. افتح مولّد فيديو مجانياً من المجتمع لإنشاء المقطع.",
    prompt: message.trim()
  });
});

app.listen(PORT, "0.0.0.0", () => console.log("REALITY AI ready (free community mode)"));
