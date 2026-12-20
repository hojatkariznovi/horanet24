import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const cors={"Access-Control-Allow-Origin":"https://horanet24.ir","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json; charset=utf-8"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const rateBuckets=new Map<string,{count:number;start:number}>();
const supabaseUrl=Deno.env.get("SUPABASE_URL")!;
function secretKey(){const packed=Deno.env.get("SUPABASE_SECRET_KEYS");if(packed){try{const parsed=JSON.parse(packed);if(parsed.default)return parsed.default;}catch{}}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";}
async function loadServices(key:string){const url=new URL("/rest/v1/services",supabaseUrl);url.searchParams.set("select","id,title,slug,category_id,summary,description,required_documents,steps,is_active");url.searchParams.set("is_active","eq.true");url.searchParams.set("order","sort_order.asc");const r=await fetch(url,{headers:{apikey:key,Authorization:"Bearer "+key}});if(!r.ok)throw new Error("service_context_unavailable");return await r.json();}
async function loadProviders(key:string){
 const url=new URL("/rest/v1/providers",supabaseUrl);
 url.searchParams.set("select","id,slug,display_name,city,province,provider_services!inner(id,service_id,price_mode,price_riyal,price_note,is_active,services(id,title,slug,category_id))");
 url.searchParams.set("verification_status","eq.verified");url.searchParams.set("is_published","eq.true");
 url.searchParams.set("provider_services.is_active","eq.true");url.searchParams.set("limit","150");
 const r=await fetch(url,{headers:{apikey:key,Authorization:"Bearer "+key}});
 if(!r.ok)throw new Error("provider_context_unavailable");return await r.json();
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 const origin=req.headers.get("origin");if(origin&&origin!=="https://horanet24.ir")return json({error:"origin_not_allowed"},403);
 const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]||"unknown";
 const now=Date.now();let bucket=rateBuckets.get(ip);if(!bucket||now-bucket.start>600000){bucket={count:0,start:now};rateBuckets.set(ip,bucket);}if(bucket.count>=15)return json({error:"rate_limited",message:"تعداد پیام‌ها زیاد است. چند دقیقه دیگر دوباره تلاش کنید."},429);bucket.count++;
 if(rateBuckets.size>5000){for(const [k,v] of rateBuckets)if(now-v.start>600000)rateBuckets.delete(k);}
 let body:any;try{body=await req.json();}catch{return json({error:"invalid_json"},400);}
 const key=secretKey();if(!key)return json({error:"server_not_configured",message:"اتصال امن پایگاه داده هنوز آماده نشده است."},503);
 if(body?.action==="handoff"){
  const message=String(body.message||"").trim().slice(0,1500);if(!message)return json({error:"message_required"},400);
  const transcript=Array.isArray(body.transcript)?body.transcript.slice(-12).map((m:any)=>({role:m?.role==="assistant"?"assistant":"user",content:String(m?.content||"").slice(0,1200)})):[{role:"user",content:message}];
  const row={guest_name:String(body.name||"").trim().slice(0,80)||null,guest_phone:String(body.phone||"").replace(/[^0-9+]/g,"").slice(0,20)||null,topic:String(body.service||"درخواست پشتیبانی از دستیار").trim().slice(0,120),transcript:[...transcript,{role:"user",content:message}],source:"horanet24_ai_chat",status:"new"};
  const r=await fetch(new URL("/rest/v1/assistant_leads",supabaseUrl),{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(row)});
  if(!r.ok){console.error("lead_insert_failed",r.status);return json({error:"handoff_save_failed"},500);}
  return json({ok:true,message:"درخواست شما برای پیگیری در پنل مدیریت ثبت شد."});
 }
 const messages=Array.isArray(body?.messages)?body.messages.slice(-12):[];if(!messages.length)return json({error:"message_required"},400);
 const normalized=messages.map((m:any)=>({role:m?.role==="assistant"?"assistant":"user",content:String(m?.content||"").slice(0,1800)})).filter((m:any)=>m.content);
 if(!normalized.length||normalized[normalized.length-1].role!=="user")return json({error:"invalid_messages"},400);
 const openAiKey=Deno.env.get("OPENAI_API_KEY");if(!openAiKey)return json({error:"api_key_missing",message:"دستیار در حال راه‌اندازی است. فعلاً از راه ارتباط انسانی استفاده کنید."},503);
 try{
  const services=await loadServices(key);const providers=await loadProviders(key);const context=JSON.stringify(services.map((s:any)=>({slug:s.slug,title:s.title,summary:s.summary,description:s.description,category_id:s.category_id,required_documents:s.required_documents,steps:s.steps}))).slice(0,18000);
  const instructions=`تو دستیار رسمی بازار خدمات حورانت۲۴ هستی. فقط فارسی، مؤدب، روشن و کوتاه پاسخ بده.
از متن کاربر نیازها را استخراج کن و اگر لازم است چند خدمت مستقل را هم‌زمان تشخیص بده. فقط از slugهای موجود در فهرست خدمات استفاده کن؛ slug یا خدمت جدید نساز.
پاسخ را فقط به شکل JSON معتبر و بدون markdown با این کلیدها بده:
{"reply":"متن فارسی پاسخ یا سؤال تکمیلی","service_slugs":["slug موجود"],"city":null}
service_slugs حداکثر ۵ مورد و فقط از فهرست زیر باشد. اگر درخواست مبهم است سؤال تکمیلی کوتاه بپرس و آرایه را خالی بگذار. اگر کاربر فقط اطلاعات عمومی می‌خواهد، پاسخ راهنمایی بده و خدمت مرتبط را فقط در صورت اطمینان اضافه کن.
اگر کاربر خواست مرکز پیدا کند یا درخواست ثبت کند و شهرش مشخص نیست، نام شهر را بپرس و city را null بگذار. هرگز نام مرکز، قیمت مرکز، رتبه یا زمان پاسخگویی نساز و هیچ مرکزی را در متن reply معرفی نکن؛ سرور فقط مراکز تأییدشده و منتشرشده را جداگانه اضافه می‌کند.
فقط از اطلاعات کاتالوگ پاسخ بده. قوانین، مهلت‌ها و قیمت‌های متغیر را حدس نزن. رمز، OTP، کد پیامک، اطلاعات کارت بانکی یا تصویر مدارک هویتی درخواست نکن.
اگر جزئیات در داده‌ها نیست، صریح بگو اطلاعات تأییدشده کافی نیست و ارجاع به پشتیبان را پیشنهاد بده.
فهرست خدمات فعال:
${context}`;
  const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+openAiKey,"Content-Type":"application/json"},body:JSON.stringify({model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",instructions,input:normalized,max_output_tokens:500,store:false})});
  const result=await r.json();if(!r.ok){console.error("openai_failed",r.status,result?.error?.code||"unknown");return json({error:"ai_provider_error",message:"در دریافت پاسخ مشکلی پیش آمد. کمی بعد دوباره تلاش کنید."},502);}
  const answer=(result.output||[]).flatMap((item:any)=>item.content||[]).filter((item:any)=>item.type==="output_text").map((item:any)=>item.text).join("\n").trim();
  if(!answer)return json({error:"empty_response",message:"پاسخی دریافت نشد. لطفاً با پشتیبان ارتباط بگیرید."},502);
  let parsedAnswer:any=null;
  try{const match=answer.match(/\{[\s\S]*\}/);if(match)parsedAnswer=JSON.parse(match[0]);}catch{}
  if(!parsedAnswer||typeof parsedAnswer!=="object")return json({reply:answer,centers:[],matched_services:[]});
  const validSlugs=new Set(services.map((s:any)=>s.slug));
  const selectedSlugs=Array.isArray(parsedAnswer.service_slugs)?parsedAnswer.service_slugs.filter((slug:string)=>validSlugs.has(slug)).slice(0,5):[];
  const matchedServices=services.filter((s:any)=>selectedSlugs.includes(s.slug)).map((s:any)=>({slug:s.slug,title:s.title,id:s.id}));
  const wantedCity=String(parsedAnswer.city||"").trim().toLocaleLowerCase("fa");
  let candidates=providers.map((p:any)=>{
   const offered=(p.provider_services||[]).filter((ps:any)=>matchedServices.some((s:any)=>s.id===ps.service_id));
   return {provider:p,offered,coverage:new Set(offered.map((x:any)=>x.service_id)).size};
  }).filter((x:any)=>x.coverage>0);
  if(wantedCity)candidates=candidates.filter((x:any)=>String(x.provider.city||"").toLocaleLowerCase("fa").includes(wantedCity));else candidates=[];
  candidates.sort((a:any,b:any)=>b.coverage-a.coverage);
  const centers=candidates.slice(0,5).map((x:any)=>({slug:x.provider.slug,name:x.provider.display_name,city:x.provider.city,services:x.offered.map((ps:any)=>ps.services?.title).filter(Boolean)}));
  let reply=String(parsedAnswer.reply||"").trim().slice(0,2500);
  if(matchedServices.length)reply+="\n\nخدمات شناسایی‌شده: "+matchedServices.map((s:any)=>s.title).join("، ");
  if(matchedServices.length){
   if(!wantedCity)reply+="\n\nبرای معرفی مراکز واقعی، لطفاً نام شهر را هم بفرمایید.";
   else if(centers.length)reply+="\n\nمراکز تأییدشده منطبق:";
   else reply+="\n\nدر حال حاضر مرکز تأییدشده و منتشرشده‌ای برای این خدمت در شهر "+String(parsedAnswer.city)+" در فهرست حورانت پیدا نشد.";
  }
  return json({reply,centers,matched_services:matchedServices});
 }catch(error){console.error("assistant_error",String(error));return json({error:"internal_error",message:"فعلاً امکان پاسخ‌گویی وجود ندارد."},500);}
});