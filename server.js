import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 10000;
const RUNWAY_API = "https://api.dev.runwayml.com/v1";
const RUNWAY_VERSION = "2024-11-06";

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(root, "public")));

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, app: "REALITY AI" });
});

app.post("/api/chat", (req, res) => {
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Message required" });
  }
  res.json({
    reply: req.body.language === "en"
      ? "Your scene description is ready. Use Generate Video to create the clip."
      : "وصف المشهد جاهز. اضغط «توليد الفيديو» لإنشاء المقطع.",
    prompt: message.trim()
  });
});

function runwayHeaders() {
  return {
    Authorization: `Bearer ${process.env.RUNWAYML_API_SECRET}`,
    "X-Runway-Version": RUNWAY_VERSION,
    "Content-Type": "application/json"
  };
}

function validTaskId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

app.post("/api/video", async (req, res) => {
  const promptText = req.body?.prompt;
  if (typeof promptText !== "string" || promptText.trim().length < 8) {
    return res.status(400).json({ error: "اكتب وصفاً واضحاً للمشهد (8 أحرف على الأقل)." });
  }
  if (promptText.length > 1800) {
    return res.status(400).json({ error: "الوصف طويل جداً؛ اختصره إلى 1800 حرف." });
  }
  if (!process.env.RUNWAYML_API_SECRET) {
    return res.status(503).json({
      error: "محرك الفيديو جاهز للربط، لكن مفتاح Runway API غير مضاف إلى إعدادات الاستضافة."
    });
  }

  try {
    const response = await fetch(`${RUNWAY_API}/text_to_video`, {
      method: "POST",
      headers: runwayHeaders(),
      body: JSON.stringify({
        model: "seedance2_5",
        promptText: promptText.trim(),
        ratio: req.body.ratio === "9:16" ? "720:1280" : "1280:720",
        duration: [5, 10].includes(Number(req.body.duration)) ? Number(req.body.duration) : 5
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Runway generation error:", response.status, data);
      return res.status(response.status === 401 ? 502 : response.status).json({
        error: response.status === 401
          ? "مفتاح Runway API غير صحيح أو غير مفعّل."
          : (data.error || data.message || "تعذر بدء توليد الفيديو.")
      });
    }
    res.status(202).json({ taskId: data.id, status: data.status || "PENDING" });
  } catch (error) {
    console.error("Video request failed:", error);
    res.status(502).json({ error: "تعذر الاتصال بمحرك الفيديو. حاول مرة أخرى." });
  }
});

app.get("/api/video/:id", async (req, res) => {
  if (!validTaskId(req.params.id)) return res.status(400).json({ error: "Invalid task ID" });
  if (!process.env.RUNWAYML_API_SECRET) return res.status(503).json({ error: "Video engine is not configured." });

  try {
    const response = await fetch(`${RUNWAY_API}/tasks/${req.params.id}`, {
      headers: runwayHeaders()
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error || "تعذر جلب حالة الفيديو." });
    res.json({
      id: data.id,
      status: data.status,
      error: data.failure || data.error || null
    });
  } catch (error) {
    console.error("Task status error:", error);
    res.status(502).json({ error: "تعذر جلب حالة الفيديو." });
  }
});

// Proxy the temporary provider URL so its signed URL is never exposed in the page.
app.get("/api/video/:id/file", async (req, res) => {
  if (!validTaskId(req.params.id)) return res.status(400).send("Invalid task ID");
  if (!process.env.RUNWAYML_API_SECRET) return res.status(503).send("Video engine is not configured.");

  try {
    const taskResponse = await fetch(`${RUNWAY_API}/tasks/${req.params.id}`, {
      headers: runwayHeaders()
    });
    const task = await taskResponse.json();
    if (!taskResponse.ok || task.status !== "SUCCEEDED" || !Array.isArray(task.output) || !task.output[0]) {
      return res.status(409).send("Video is not ready yet.");
    }
    const videoResponse = await fetch(task.output[0]);
    if (!videoResponse.ok || !videoResponse.body) return res.status(502).send("Could not retrieve generated video.");
    res.setHeader("Content-Type", videoResponse.headers.get("content-type") || "video/mp4");
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("Content-Disposition", 'inline; filename="reality-ai-video.mp4"');
    videoResponse.body.pipeTo(new WritableStream({
      write(chunk) { res.write(Buffer.from(chunk)); },
      close() { res.end(); },
      abort() { res.end(); }
    })).catch((error) => {
      console.error("Video stream error:", error);
      if (!res.headersSent) res.status(502);
      res.end();
    });
  } catch (error) {
    console.error("Video proxy error:", error);
    if (!res.headersSent) res.status(502);
    res.end("تعذر عرض الفيديو.");
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("REALITY AI ready"));
