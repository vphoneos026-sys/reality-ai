import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 10000;

app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(root, "public")));

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, app: "REALITY AI", mode: "chat-ui-provider-pending" });
});

app.post("/api/chat", async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const image = typeof req.body?.image === "string" ? req.body.image : null;
  const language = req.body?.language === "en" ? "en" : "ar";
  if (!message && !image) return res.status(400).json({ error: "Message or image required" });

  const apiKey = process.env.POLLINATIONS_API_KEY;
  if (!apiKey) {
    return res.json({
      ok: true,
      providerConnected: false,
      reply: language === "en"
        ? "The chat interface and image upload are ready, but the AI engine is not connected yet. To enable real AI replies and image understanding, a provider API key must be configured securely on the server. No image analysis or video generation has been performed."
        : "واجهة المحادثة وإرفاق الصور جاهزة، لكن محرك الذكاء الاصطناعي غير مربوط بعد. لتفعيل الردود الذكية وفهم الصور فعلياً، يجب إعداد مفتاح مزوّد AI بشكل آمن على الخادم. لم يتم تحليل الصورة أو توليد فيديو في هذه الرسالة."
    });
  }

  try {
    const content = [];
    if (message) content.push({ type: "text", text: message });
    if (image) content.push({ type: "image_url", image_url: { url: image } });
    const upstream = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemini-fast",
        messages: [
          { role: "system", content: language === "en"
            ? "You are REALITY AI, a helpful creative assistant. Reply clearly. Be honest about capabilities. If an image is attached, analyze only what is visible. Do not claim to edit or generate files unless a tool actually did so."
            : "أنت REALITY AI، مساعد إبداعي مفيد. أجب بالعربية بوضوح. كن صادقاً بشأن قدراتك. إذا أُرفقت صورة فحلّل ما يظهر فيها فقط. لا تدّعِ تعديل ملفات أو توليدها ما لم تنفذ ذلك أداة فعلية." },
          { role: "user", content: content.length === 1 && content[0].type === "text" ? message : content }
        ],
        max_tokens: 900
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("AI provider error:", upstream.status, data);
      return res.status(502).json({ error: "AI provider unavailable", reply: language === "en"
        ? "The AI provider is temporarily unavailable or its free allowance is exhausted. Please try again later."
        : "مزوّد الذكاء الاصطناعي غير متاح مؤقتاً أو انتهت الحصة المجانية. حاول مرة أخرى لاحقاً." });
    }
    const reply = data.choices?.[0]?.message?.content;
    return res.json({ ok: true, providerConnected: true, reply: typeof reply === "string" ? reply : language === "en" ? "I couldn't read the provider response." : "لم أتمكن من قراءة ردّ المزوّد." });
  } catch (error) {
    console.error("Chat request failed:", error);
    return res.status(502).json({ error: "AI request failed", reply: language === "en" ? "The AI request failed. Please try again." : "تعذر تنفيذ طلب الذكاء الاصطناعي. حاول مرة أخرى." });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("REALITY AI ready (chat interface)"));
