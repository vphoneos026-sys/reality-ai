let generatorPromise=null;
let generator=null;
export async function loadLocalAI(onProgress=()=>{}){
 if(generator)return true;
 if(generatorPromise)return generatorPromise;
 generatorPromise=(async()=>{
  onProgress("تحميل مكتبة الذكاء الاصطناعي...");
  const {pipeline}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1");
  const model="onnx-community/Qwen2.5-0.5B-Instruct";
  const options={dtype:"q4f16",progress_callback:event=>{
   const name=event?.file||event?.name||"ملفات النموذج";
   const pct=Number.isFinite(event?.progress)?Math.round(event.progress):null;
   onProgress(pct===null?"تحميل "+name:"تحميل "+name+" · "+pct+"%");
  }};
  if(navigator.gpu){
   try{onProgress("تهيئة النموذج على GPU...");generator=await pipeline("text-generation",model,{...options,device:"webgpu"});}
   catch(error){console.warn("WebGPU unavailable; falling back to WASM.",error);generator=null;onProgress("تعذر استخدام GPU؛ جارٍ التبديل إلى CPU...");}
  }
  if(!generator){onProgress("تحميل النموذج لوضع CPU...");generator=await pipeline("text-generation",model,{...options,dtype:"q4"});}
  onProgress("النموذج المحلي جاهز.");return true;
 })().catch(error=>{generatorPromise=null;generator=null;throw error;});
 return generatorPromise;
}
export async function generateLocalReply(messages,onProgress=()=>{}){
 if(!generator)throw new Error("Local model has not been loaded.");
 onProgress("النموذج المحلي يكتب الرد...");
 const output=await generator(messages,{max_new_tokens:180,temperature:0.7,do_sample:true,repetition_penalty:1.08});
 const generated=output?.[0]?.generated_text;
 let reply="";
 if(Array.isArray(generated)){const last=generated[generated.length-1];reply=typeof last==="string"?last:last?.content||"";}
 else if(typeof generated==="string")reply=generated;
 if(!reply.trim())throw new Error("The local model returned an empty response.");
 return reply.trim();
}
export function isLocalAIReady(){return Boolean(generator);}
