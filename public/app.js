let lang = "ar";
const $ = (s) => document.querySelector(s);
const form = $("#form");
const prompt = $("#prompt");
const chat = $("#chat");
const samples = document.querySelectorAll(".samples button");

// Public ZeroGPU directory: users open the Space directly so their own
// Hugging Face daily quota is applied instead of a shared server token.
const FREE_VIDEO_SPACES = "https://huggingface.co/spaces?category=video-generation&hardware=zerogpu";

function message(text, kind = "msg") {
  const el = document.createElement("div");
  el.className = kind;
  el.textContent = text;
  chat.append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function setLanguage() {
  const ar = lang === "ar";
  document.documentElement.lang = lang;
  document.documentElement.dir = ar ? "rtl" : "ltr";
  $("#headline").textContent = ar ? "تخيّل المشهد. صفه. شاهده." : "Imagine it. Describe it. See it.";
  $("#sub").textContent = ar ? "محادثة واحدة لصناعة فيديوهات سينمائية من أفكارك." : "One conversation for cinematic videos made from your ideas.";
  prompt.placeholder = ar ? "صف الفيديو الواقعي الذي تريد صنعه..." : "Describe the realistic video you want to create...";
  $("#hint").textContent = ar ? "اكتب وصفاً واضحاً للمشهد والحركة والكاميرا." : "Describe the scene, movement and camera clearly.";
  form.querySelector('button[type="submit"]').textContent = ar ? "افتح مولّد فيديو مجاني ↑" : "Open free video generator ↑";
  $("#notice").textContent = ar
    ? "وضع مجاني: نفتح مولدات المجتمع على Hugging Face. سجّل الدخول للاستفادة من حصة ZeroGPU المجانية؛ التوفر والانتظار يختلفان."
    : "Free mode: opens community generators on Hugging Face. Sign in to use your free ZeroGPU quota; availability and wait times vary.";
  $("#tag").textContent = ar ? "حوّل أفكارك إلى مشاهد سينمائية." : "Turn your ideas into cinematic scenes.";
}

$("#language").onclick = () => {
  lang = lang === "ar" ? "en" : "ar";
  setLanguage();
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
  if (text.length < 8) {
    message(lang === "ar" ? "اكتب وصفاً أطول قليلاً للمشهد." : "Please enter a slightly longer scene description.", "status");
    return;
  }

  message((lang === "ar" ? "وصفك: " : "Your prompt: ") + text);

  // Open synchronously from the submit gesture to avoid popup blocking.
  const generatorTab = window.open(FREE_VIDEO_SPACES, "_blank", "noopener");
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (_) {
    copied = false;
  }

  if (generatorTab) {
    message(copied
      ? (lang === "ar"
          ? "نسخت وصفك. اختر مساحة Text-to-Video تعمل بـ ZeroGPU في الصفحة الجديدة، ثم الصق الوصف واضغط Generate."
          : "Your prompt is copied. Choose a running ZeroGPU Text-to-Video Space in the new tab, paste the prompt, and press Generate.")
      : (lang === "ar"
          ? "اختر مساحة Text-to-Video تعمل بـ ZeroGPU في الصفحة الجديدة. انسخ وصفك من الرسالة أعلاه والصقه هناك."
          : "Choose a running ZeroGPU Text-to-Video Space in the new tab. Copy your prompt from the message above and paste it there."),
      "status");
  } else {
    message(lang === "ar"
      ? "تعذّر فتح نافذة جديدة. افتح رابط مولدات Hugging Face المجانية من زر الصفحة أو اسمح بالنوافذ المنبثقة، ثم الصق وصفك."
      : "The new tab was blocked. Allow pop-ups or open the free Hugging Face generators link, then paste your prompt.",
      "status");
  }
  prompt.value = "";
};

setLanguage();
