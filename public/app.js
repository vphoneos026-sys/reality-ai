let lang = "ar";
const $ = (s) => document.querySelector(s);
const form = $("#form");
const prompt = $("#prompt");
const chat = $("#chat");
const samples = document.querySelectorAll(".samples button");

function message(text, kind = "msg") {
  const el = document.createElement("div");
  el.className = kind;
  el.textContent = text;
  chat.append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

$("#language").onclick = () => {
  lang = lang === "ar" ? "en" : "ar";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  $("#headline").textContent = lang === "ar" ? "تخيّل المشهد. صفه. شاهده." : "Imagine it. Describe it. See it.";
  $("#sub").textContent = lang === "ar" ? "محادثة واحدة لصناعة فيديوهات سينمائية من أفكارك." : "One conversation for cinematic videos made from your ideas.";
  prompt.placeholder = lang === "ar" ? "صف الفيديو الواقعي الذي تريد صنعه..." : "Describe the realistic video you want to create...";
  $("#hint").textContent = lang === "ar" ? "اكتب وصفاً واضحاً للمشهد والحركة والكاميرا." : "Describe the scene, movement and camera clearly.";
  form.querySelector('button[type="submit"]').textContent = lang === "ar" ? "توليد الفيديو ↑" : "Generate video ↑";
  $("#notice").textContent = lang === "ar" ? "سيتم إنشاء مقطع فيديو فعلي عبر محرك التوليد بعد إضافة مفتاح API." : "Real video generation runs after the API key is configured.";
};

samples.forEach((button) => {
  button.onclick = () => {
    prompt.value = button.textContent;
    prompt.focus();
  };
});

form.onsubmit = async (event) => {
  event.preventDefault();
  const text = prompt.value.trim();
  if (!text) return;

  message((lang === "ar" ? "وصفك: " : "Your prompt: ") + text);
  prompt.value = "";
  const status = message(lang === "ar" ? "جارٍ إرسال طلب توليد الفيديو..." : "Submitting video generation...", "status");

  try {
    const started = await fetch("/api/video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: text, duration: 5, ratio: "16:9" })
    });
    const task = await started.json();
    if (!started.ok) throw new Error(task.error || "Generation could not start.");

    status.textContent = lang === "ar" ? "تم استلام الطلب. يجري إنشاء الفيديو..." : "Request accepted. Your video is being generated...";
    let finalTask = null;

    for (let attempt = 0; attempt < 90; attempt++) {
      await wait(5000);
      const check = await fetch(`/api/video/${encodeURIComponent(task.taskId)}`);
      const state = await check.json();
      if (!check.ok) throw new Error(state.error || "Could not check generation status.");
      if (state.status === "SUCCEEDED") {
        finalTask = state;
        break;
      }
      if (["FAILED", "CANCELED"].includes(state.status)) {
        throw new Error(lang === "ar" ? "لم يكتمل إنشاء الفيديو. جرّب وصفاً آخر." : "Video generation failed. Try another prompt.");
      }
      status.textContent = lang === "ar"
        ? "جاري إنشاء الفيديو... " + state.status
        : "Generating video... " + state.status;
    }

    if (!finalTask) throw new Error(lang === "ar" ? "استغرق التوليد وقتاً أطول من المتوقع. يمكنك المحاولة لاحقاً." : "Generation is taking longer than expected. Check again later.");

    status.textContent = lang === "ar" ? "اكتمل الفيديو!" : "Your video is ready!";
    const player = document.createElement("video");
    player.controls = true;
    player.playsInline = true;
    player.preload = "metadata";
    player.src = `/api/video/${encodeURIComponent(task.taskId)}/file`;
    player.className = "result-video";
    chat.append(player);
    player.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    status.textContent = (lang === "ar" ? "تعذر التوليد: " : "Generation error: ") + error.message;
  }
};
