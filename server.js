import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
const app=express();
const root=path.dirname(fileURLToPath(import.meta.url));
const PORT=process.env.PORT||10000;
app.use(express.json({limit:"12mb"}));
app.use(express.static(path.join(root,"public")));
app.get("/healthz",(_req,res)=>res.json({ok:true,app:"REALITY AI",mode:"hybrid-local-first"}));
app.get("/api/status",(_req,res)=>{
 const cloudConfigured=Boolean(process.env.POLLINATIONS_API_KEY&&process.env.POLLINATIONS_MODEL);
 res.json({ok:true,localModel:"onnx-community/Qwen2.5-0.5B-Instruct",cloudConfigured,cloudProvider:cloudConfigured?"Pollinations":null});
});
app.post("/api/chat",async(req,res)=>{
 const message=typeof req.body?.message==="string"?req.body.message.trim():"";
 const image=typeof req.body?.image==="string"?req.body.image:null;
 const language=req.body?.language==="en"?"en":"ar";
 if(!message&&!image)return res.status(400).json({error:"Message or image required"});
 const apiKey=process.env.POLLINATIONS_API_KEY;
 const model=process.env.POLLINATIONS_MODEL;
 if(!apiKey||!model)return res.status(503).json({ok:false,providerConnected:false,error:"cloud_not_configured",reply:language==="en"?"No cloud AI provider is configured. Load the local model in this browser to chat without an API key.":"لم يتم إعداد محرك سحابي. حمّل النموذج المحلي من هذه الصفحة للمحادثة دون مفتاح API."});
 try{
  const content=[];
  if(message)content.push({type:"text",text:message});
  if(image)content.push({type:"image_url",image_url:{url:image}});
  const upstream=await fetch("https://gen.pollinations.ai/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({model,messages:[{role:"system",content:language==="en"?"You are REALITY AI, a helpful creative assistant. Reply clearly and be honest about capabilities.":"أنت REALITY AI، مساعد إبداعي مفيد. أجب بالعربية بوضوح وكن صادقاً بشأن قدراتك."},{role:"user",content:content.length===1&&content[0].type==="text"?message:content}],max_tokens:900})});
  const data=await upstream.json().catch(()=>({}));
  if(!upstream.ok){console.error("Cloud AI provider error:",upstream.status);return res.status(502).json({error:"AI provider unavailable",reply:language==="en"?"The selected cloud model is unavailable or its free allowance is exhausted. Try the local model instead.":"النموذج السحابي غير متاح أو انتهت حصته المجانية. جرّب النموذج المحلي."});}
  const reply=data.choices?.[0]?.message?.content;
  return res.json({ok:true,providerConnected:true,reply:typeof reply==="string"?reply:language==="en"?"I couldn't read the provider response.":"لم أتمكن من قراءة ردّ المزوّد."});
 }catch(error){console.error("Cloud AI request failed:",error?.message||"unknown error");return res.status(502).json({error:"AI request failed",reply:language==="en"?"The cloud AI request failed. Try the local model.":"تعذر تنفيذ الطلب السحابي. جرّب النموذج المحلي."});}
});
app.listen(PORT,"0.0.0.0",()=>console.log("REALITY AI ready (local-first hybrid mode)"));
