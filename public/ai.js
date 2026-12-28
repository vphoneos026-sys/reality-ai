const $=s=>document.querySelector(s);
const form=$("#chatForm"),input=$("#chatInput"),fileInput=$("#chatFile"),messagesEl=$("#messages"),sendButton=$("#sendButton");
const ar=()=>document.documentElement.lang!=="en";
const history=[];
let cloudConfigured=false,localModule=null,localReady=false,busy=false;
const words={
 ar:{load:"تفعيل الذكاء المحلي",loading:"جارٍ تحميل النموذج...",ready:"الذكاء المحلي جاهز على جهازك",cloud:"الخدمة السحابية الاحتياطية مهيأة",localOnly:"الوضع المحلي متاح · لا توجد خدمة سحابية",noEngine:"لا يوجد محرك سحابي مهيأ. فعّل الذكاء المحلي أولاً.",download:"تنزيل أولي يقارب 500 ميغابايت. يعمل النموذج على جهازك وقد يحتاج إلى ذاكرة كافية.",failed:"تعذر تحميل النموذج. تحقق من الإنترنت وذاكرة الجهاز ثم أعد المحاولة.",thinking:"يفكر...",empty:"اكتب رسالة أو أرفق صورة أولاً.",unsupported:"يمكن إرفاق الصور فقط في المحادثة حالياً. الأنواع الأخرى متاحة في قسم ملفاتي.",localImage:"ملاحظة: النموذج المحلي الحالي لا يحلل الصور، ولم يتم إرسال صورتك إلى أي خدمة خارجية.",noImageCloud:"لا توجد خدمة سحابية مهيأة لتحليل الصور. النموذج المحلي نصي فقط.",error:"تعذر تنفيذ الطلب. حاول مرة أخرى.",retry:"إعادة محاولة تحميل النموذج",privacy:"المحادثات النصية تبقى على جهازك عند استخدام النموذج المحلي."},
 en:{load:"Enable local AI",loading:"Loading model...",ready:"Local AI is ready on this device",cloud:"Optional cloud fallback is configured",localOnly:"Local mode available · no cloud provider",noEngine:"No cloud engine is configured. Enable local AI first.",download:"First download is about 500 MB. It runs on your device and needs enough memory.",failed:"Could not load the model. Check your connection and device memory, then retry.",thinking:"Thinking...",empty:"Write a message or attach an image first.",unsupported:"Only images can be attached to chat right now. Other files are available in My Files.",localImage:"Note: this local model cannot analyze images. Your image was not sent to an external service.",noImageCloud:"No cloud provider is configured for image analysis. The local model is text-only.",error:"The request failed. Please try again.",retry:"Retry loading model",privacy:"Text conversations stay on your device when using the local model."}
};
const t=k=>words[ar()?"ar":"en"][k];
const bar=document.createElement("div");
bar.className="ai-engine-bar";
bar.innerHTML='<div class="ai-engine-copy"><strong>REALITY AI</strong><span id="aiEngineStatus"></span><small id="aiEngineDetail"></small></div><button type="button" id="loadLocalAI" class="ai-load-button"></button>';
$(".composer-area").insertBefore(bar,$("#chatAttachment"));
const status=$("#aiEngineStatus"),detail=$("#aiEngineDetail"),loadButton=$("#loadLocalAI");
loadButton.textContent=t("load");detail.textContent=t("download")+" · Qwen 2.5 0.5B";
function setStatus(s,d=""){status.textContent=s;if(d)detail.textContent=d;}
function addMessage(text,role="assistant",imageUrl=null){
 const article=document.createElement("article");article.className="message "+role;
 if(imageUrl){const img=document.createElement("img");img.className="message-image";img.src=imageUrl;img.alt="Attached image";article.append(img);}
 if(text){const p=document.createElement("p");p.textContent=text;article.append(p);}
 messagesEl.append(article);article.scrollIntoView({behavior:"smooth",block:"end"});return article;
}
async function refreshStatus(){
 try{const response=await fetch("/api/status",{cache:"no-store"});const data=await response.json();cloudConfigured=Boolean(data.cloudConfigured);}
 catch{cloudConfigured=false;}
 if(localReady)setStatus(t("ready"),t("privacy"));
 else if(cloudConfigured)setStatus(t("cloud"),t("download"));
 else setStatus(t("localOnly"),t("download"));
}
refreshStatus();
loadButton.addEventListener("click",async()=>{
 if(busy||localReady)return;
 busy=true;loadButton.disabled=true;loadButton.textContent=t("loading");setStatus(t("loading"),t("download"));
 try{
  localModule=localModule||await import("/local-ai.js");
  await localModule.loadLocalAI(message=>setStatus(t("loading"),message));
  localReady=true;loadButton.textContent=t("ready");loadButton.classList.add("is-ready");setStatus(t("ready"),t("privacy"));
 }catch(error){
  console.error("Local model initialization failed:",error);
  loadButton.disabled=false;loadButton.textContent=t("retry");setStatus(t("failed"),error?.message||"");
 }finally{busy=false;}
});
function fileAsDataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
async function askCloud(message,image){const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,language:ar()?"ar":"en",image:image||null})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.reply||data.error||t("error"));return data.reply||t("error");}
async function askLocal(message,imageAttached){
 if(!localModule||!localReady)throw new Error(t("noEngine"));
 const prompt=imageAttached?message+"\n\n"+t("localImage"):message;
 const conversation=[{role:"system",content:ar()?"أنت REALITY AI، مساعد عربي مفيد. أجب بدقة ووضوح. لا تدّعِ رؤية صور أو تنفيذ أفعال لا تستطيعها.":"You are REALITY AI, a helpful assistant. Be accurate and clear. Never claim to see images or perform actions you cannot."},...history.slice(-8),{role:"user",content:prompt}];
 return localModule.generateLocalReply(conversation,message=>setStatus(t("ready"),message));
}
form.onsubmit=null;
form.addEventListener("submit",async event=>{
 event.preventDefault();if(busy)return;
 const message=input.value.trim(),file=fileInput.files?.[0]||null;
 if(!message&&!file){addMessage(t("empty"));return;}
 if(file&&!file.type.startsWith("image/")){addMessage(t("unsupported"));return;}
 if(file&&file.size>7*1024*1024){addMessage(ar()?"حجم الصورة أكبر من 7 ميغابايت.":"Image exceeds 7 MB.");return;}
 let image=null;if(file)image=await fileAsDataURL(file);
 $("#welcome").hidden=true;addMessage(message,"user",image);input.value="";
 const pending=addMessage(t("thinking"));busy=true;sendButton.disabled=true;
 try{
  let reply;
  if(file&&cloudConfigured)reply=await askCloud(message,image);
  else if(localReady){
   reply=await askLocal(message||(ar()?"أرفقت صورة. ماذا يمكنك أن تخبرني؟":"I attached an image. What can you tell me?"),Boolean(file));
   if(file)reply=t("noImageCloud")+"\n\n"+reply;
   history.push({role:"user",content:message||(ar()?"أرفقت صورة.":"I attached an image.")});
   history.push({role:"assistant",content:reply});
  }else if(cloudConfigured)reply=await askCloud(message,null);
  else throw new Error(t("noEngine"));
  pending.remove();addMessage(reply);
  if(!file){history.push({role:"user",content:message});history.push({role:"assistant",content:reply});}
 }catch(error){pending.remove();addMessage(error?.message||t("error"));}
 finally{
  fileInput.value="";const attachment=$("#chatAttachment");if(attachment)attachment.hidden=true;
  busy=false;sendButton.disabled=false;refreshStatus();
 }
});
const voice=$("#voiceInput");
if(voice)voice.addEventListener("click",()=>{
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){addMessage(ar()?"الإملاء الصوتي غير مدعوم هنا. جرّب Chrome.":"Speech recognition is not supported here. Try Chrome.");return;}
 const recognition=new Recognition();recognition.lang=ar()?"ar-TN":"en-US";
 recognition.onresult=event=>{let transcript="";for(let i=event.resultIndex;i<event.results.length;i++)transcript+=event.results[i][0].transcript;input.value=(input.value+" "+transcript).trim();input.focus();};
 recognition.start();
});
$("#newChat")?.addEventListener("click",()=>history.splice(0,history.length));
$("#language")?.addEventListener("click",()=>setTimeout(()=>{loadButton.textContent=localReady?t("ready"):t("load");setStatus(localReady?t("ready"):cloudConfigured?t("cloud"):t("localOnly"),localReady?t("privacy"):t("download"));},0));
