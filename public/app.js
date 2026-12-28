let lang = "ar";
const $ = (s) => document.querySelector(s);
const form = $("#form");
const prompt = $("#prompt");
const chat = $("#chat");
const samples = [...document.querySelectorAll(".samples button")];

const FREE_VIDEO_SPACES = "https://huggingface.co/spaces?category=video-generation&hardware=zerogpu";

const translations = {
  ar: {
    tag: "حوّل أفكارك إلى مشاهد سينمائية.",
    studio: "● الاستوديو المجاني",
    headline: "تخيّل المشهد. صفه. شاهده.",
    sub: "محادثة واحدة لصناعة فيديوهات سينمائية من أفكارك.",
    samples: ["مشهد وثائقي واقعي", "قصة قصيرة في مشهد واحد", "إعلان سينمائي"],
    placeholder: "صف الفيديو الواقعي الذي تريد صنعه...",
    hint: "اكتب وصفاً واضحاً للمشهد والحركة والكاميرا.",
    submit: "افتح مولّد فيديو مجاني ↑",
    notice: "وضع مجاني: نفتح مولدات الفيديو المجتمعية. سجّل الدخول للاستفادة من حصة ZeroGPU المجانية؛ التوفر والانتظار يختلفان.",
    language: "English",
    shortPrompt: "اكتب وصفاً أطول قليلاً للمشهد.",
    yourPrompt: "وصفك: ",
    copied: "تم نسخ وصفك. اختر مساحة لتوليد الفيديو من النص تعمل بـ ZeroGPU في الصفحة الجديدة، ثم الصق الوصف واضغط زر التوليد.",
    notCopied: "اختر مساحة لتوليد الفيديو من النص تعمل بـ ZeroGPU في الصفحة الجديدة. انسخ وصفك من الرسالة أعلاه والصقه هناك.",
    popupBlocked: "تعذّر فتح نافذة جديدة. اسمح بالنوافذ المنبثقة في المتصفح، ثم افتح مولدات الفيديو المجانية والصق وصفك.",
    external: "تنبيه: صفحة المولّد الخارجية قد تكون باللغة الإنجليزية؛ ترجمة واجهتها تتم من إعدادات ترجمة Chrome."
  },
  en: {
    tag: "Turn your ideas into cinematic scenes.",
    studio: "● Free Studio",
    headline: "Imagine it. Describe it. See it.",
    sub: "One conversation for cinematic videos made from your ideas.",
    samples: ["Realistic documentary scene", "A short story in one scene", "Cinematic advertisement"],
    placeholder: "Describe the realistic video you want to create...",
    hint: "Describe the scene, movement, lighting and camera clearly.",
    submit: "Open free video generator ↑",
    notice: "Free mode: opens community video generators. Sign in to use your free ZeroGPU quota; availability and wait times vary.",
    language: "العربية",
    shortPrompt: "Please enter a slightly longer scene description.",
    yourPrompt: "Your prompt: ",
    copied: "Your prompt is copied. Choose a Text-to-Video Space running on ZeroGPU in the new tab, paste your prompt, and press Generate.",
    notCopied: "Choose a Text-to-Video Space running on ZeroGPU in the new tab. Copy your prompt from the message above and paste it there.",
    popupBlocked: "The new tab was blocked. Allow pop-ups in your browser, then open the free video generators and paste your prompt.",
    external: "Note: the external generator page may be in English. Use Chrome's Translate option to translate it."
  }
};

function message(text, kind = "msg") {
  const el = document.createElement("div");
  el.className = kind;
  el.textContent = text;
  chat.append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function setLanguage() {
  const t = translations[lang];
  const ar = lang === "ar";
  document.documentElement.lang = lang;
  document.documentElement.dir = ar ? "rtl" : "ltr";
  document.title = "REALITY AI";
  $("#tag").textContent = t.tag;
  $("#studio").textContent = t.studio;
  $("#headline").textContent = t.headline;
  $("#sub").textContent = t.sub;
  $("#language").textContent = t.language;
  $("#hint").textContent = t.hint;
  $("#notice").textContent = t.notice;
  prompt.placeholder = t.placeholder;
  form.querySelector('button[type="submit"]').textContent = t.submit;
  samples.forEach((button, index) => {
    button.textContent = t.samples[index];
  });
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
  const t = translations[lang];
  if (text.length < 8) {
    message(t.shortPrompt, "status");
    return;
  }

  message(t.yourPrompt + text);
  const generatorTab = window.open(FREE_VIDEO_SPACES, "_blank", "noopener");
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (_) {}

  if (generatorTab) {
    message(copied ? t.copied : t.notCopied, "status");
    message(t.external, "status");
  } else {
    message(t.popupBlocked, "status");
  }
  prompt.value = "";
};

setLanguage();
