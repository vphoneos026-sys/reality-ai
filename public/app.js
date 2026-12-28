let lang = "ar";
const $ = (selector) => document.querySelector(selector);
const form = $("#chatForm");
const input = $("#messageInput");
const messages = $("#messages");
const welcome = $("#welcome");
const imageInput = $("#imageInput");
const preview = $("#attachmentPreview");
let selectedImage = null;
let busy = false;

const copy = {
  ar: {
    model: "مساعد REALITY", headline: "مرحباً بك في REALITY AI",
    sub: "مساعدك الإبداعي. تحدث معي، أرسل صورة، أو أخبرني بما تريد صنعه.",
    placeholder: "اكتب رسالتك إلى REALITY AI...",
    note: "يمكنك إرفاق صورة. بعض ميزات الذكاء الاصطناعي تحتاج إلى ربط مزوّد مجاني أو مفتاح API.",
    footer: "REALITY AI · مساحة إبداعية واحدة للمحادثة والصور والأفكار",
    suggestions: ["حلّل صورة واقترح تعديلات", "اكتب فكرة فيديو واقعي", "حسّن صورة قديمة"],
    prompts: ["حلّل هذه الصورة واقترح تعديلات احترافية عليها", "ساعدني في كتابة وصف لفيديو واقعي سينمائي", "أريد تحسين صورة قديمة مع الحفاظ على ملامحها"],
    attach: "إرفاق صورة", remove: "إزالة الصورة", sending: "يفكر...",
    imageReady: "تم إرفاق الصورة", needText: "اكتب رسالة أو أرفق صورة أولاً.",
    failed: "تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجدداً.",
    noProvider: "واجهة المحادثة وإرفاق الصور جاهزة، لكن لم يتم ربط محرك ذكاء اصطناعي بعد. لتعمل الإجابات الذكية وتحليل الصور فعلياً، يجب إعداد مزوّد AI ومفتاحه على الخادم. لن أدّعي أنني حللت الصورة أو أنشأت الفيديو قبل تفعيل ذلك.",
    generic: "وصلت رسالتك. هذه النسخة تعرض واجهة المحادثة وتستقبل الصور؛ تنفيذ الطلبات بالذكاء الاصطناعي يحتاج إلى تفعيل مزوّد الخدمة على الخادم.",
    language: "EN"
  },
  en: {
    model: "REALITY Assistant", headline: "Welcome to REALITY AI",
    sub: "Your creative assistant. Chat, attach an image, or tell me what you want to make.",
    placeholder: "Message REALITY AI...",
    note: "You can attach an image. Some AI features require connecting a free provider or API key.",
    footer: "REALITY AI · One creative space for chat, images and ideas",
    suggestions: ["Analyze an image and suggest edits", "Write a realistic video idea", "Improve an old photo"],
    prompts: ["Analyze this image and suggest professional edits", "Help me write a prompt for a realistic cinematic video", "I want to restore an old photo while preserving the features"],
    attach: "Attach image", remove: "Remove image", sending: "Thinking...",
    imageReady: "Image attached", needText: "Write a message or attach an image first.",
    failed: "Could not reach the server. Check your connection and try again.",
    noProvider: "The chat interface and image attachments are ready, but no AI engine is connected yet. Real AI replies and image analysis require configuring a provider and API key on the server. I won't pretend to have analyzed an image or created a video before that is enabled.",
    generic: "Your message was received. This version provides the chat interface and image upload; AI task execution requires enabling a provider on the server.",
    language: "العربية"
  }
};

function addMessage(text, role = "assistant", imageUrl = null) {
  const wrap = document.createElement("article");
  wrap.className = "message " + role;
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl; img.alt = lang === "ar" ? "الصورة المرفقة" : "Attached image";
    img.className = "message-image";
    wrap.append(img);
  }
  if (text) {
    const body = document.createElement("p");
    body.textContent = text;
    wrap.append(body);
  }
  messages.append(wrap);
  wrap.scrollIntoView({behavior:"smooth",block:"end"});
  return wrap;
}

function updateLanguage() {
  const t = copy[lang], ar = lang === "ar";
  document.documentElement.lang = lang;
  document.documentElement.dir = ar ? "rtl" : "ltr";
  $("#modelLabel").textContent = t.model;
  $("#headline").textContent = t.headline;
  $("#subhead").textContent = t.sub;
  input.placeholder = t.placeholder;
  $("#composerNote").textContent = t.note;
  $("#footerNote").textContent = t.footer;
  $("#language").textContent = t.language;
  $("#attachButton").title = t.attach;
  $("#attachButton").setAttribute("aria-label", t.attach);
  [...document.querySelectorAll("#suggestions button")].forEach((b,i)=>b.querySelector("span").textContent=t.suggestions[i]);
  if (selectedImage) renderPreview();
}

function renderPreview() {
  preview.hidden = !selectedImage;
  preview.replaceChildren();
  if (!selectedImage) return;
  const img = document.createElement("img");
  img.src = selectedImage.data; img.alt = copy[lang].imageReady;
  const info = document.createElement("span"); info.textContent = selectedImage.name;
  const remove = document.createElement("button"); remove.type="button"; remove.textContent="×";
  remove.title=copy[lang].remove; remove.onclick=()=>{selectedImage=null;imageInput.value="";renderPreview();};
  preview.append(img,info,remove);
}

$("#language").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";updateLanguage();});
$("#attachButton").addEventListener("click",()=>imageInput.click());
imageInput.addEventListener("change",()=>{
  const file=imageInput.files?.[0]; if(!file)return;
  if(!file.type.startsWith("image/"))return;
  if(file.size>8*1024*1024){addMessage(lang==="ar"?"حجم الصورة أكبر من 8 ميغابايت. اختر صورة أصغر.":"Image is larger than 8 MB. Choose a smaller one.","assistant");imageInput.value="";return;}
  const reader=new FileReader();
  reader.onload=()=>{selectedImage={name:file.name,data:reader.result};renderPreview();};
  reader.readAsDataURL(file);
});
document.querySelectorAll("#suggestions button").forEach((button,i)=>button.addEventListener("click",()=>{input.value=copy[lang].prompts[i];input.focus();}));

form.addEventListener("submit",async(event)=>{
  event.preventDefault(); if(busy)return;
  const text=input.value.trim(), image=selectedImage;
  if(!text&&!image){addMessage(copy[lang].needText);return;}
  welcome.hidden=true;
  addMessage(text || (lang==="ar"?"أرجو فحص هذه الصورة.":"Please inspect this image."),"user",image?.data||null);
  input.value=""; selectedImage=null; imageInput.value=""; renderPreview();
  busy=true; $("#sendButton").disabled=true;
  const pending=addMessage(copy[lang].sending,"assistant");
  try{
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,language:lang,image:image?.data||null,imageName:image?.name||null})});
    const data=await response.json();
    pending.remove();
    addMessage(data.reply || copy[lang].generic);
  }catch(error){pending.remove();addMessage(copy[lang].failed);}
  finally{busy=false;$("#sendButton").disabled=false;input.focus();}
});
updateLanguage();