import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
function serviceKey() {
  const packed = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (packed) { try { const parsed = JSON.parse(packed); if (parsed.default) return parsed.default; } catch {} }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const SERVICE_KEY = serviceKey();
const allowedOrigins = new Set(["https://horanet24.ir","https://www.horanet24.ir","https://hojatkariznovi.github.io","http://localhost:5173","http://127.0.0.1:5500"]);
const json = (body: unknown, status = 200, origin = "") => new Response(JSON.stringify(body), {status,headers:{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origin||"https://horanet24.ir","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"}});
const clean = (v: unknown, max = 500) => String(v ?? "").trim().slice(0,max);
function normalizeIranPhone(value: unknown) {
 let digits=String(value??"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g,"");
 if(digits.startsWith("0098"))digits="0"+digits.slice(4);
 else if(digits.startsWith("98")&&digits.length===12)digits="0"+digits.slice(2);
 else if(digits.length===10&&digits.startsWith("9"))digits="0"+digits;
 return /^09\d{9}$/.test(digits)?digits:"";
}
function errorMessage(code:string) {
 const messages:Record<string,string>={consent_required:"برای ثبت سفارش باید با ارسال درخواست به این مرکز موافقت کنید.",customer_name_required:"نام و نام خانوادگی را وارد کنید.",valid_phone_required:"شماره تلفن همراه معتبر وارد کنید.",invalid_order_items:"خدمت انتخاب‌شده معتبر نیست.",provider_not_available:"این مرکز در حال حاضر امکان دریافت سفارش ندارد.",service_not_offered_by_provider:"یکی از خدمات انتخاب‌شده توسط این مرکز ارائه نمی‌شود.",customer_transition_not_allowed:"در این مرحله امکان لغو سفارش وجود ندارد.",invalid_status_transition:"تغییر وضعیت انتخاب‌شده مجاز نیست.",order_not_found:"سفارش پیدا نشد."};
 return messages[code]||"انجام درخواست با مشکل روبه‌رو شد. دوباره تلاش کنید.";
}
const limiter=new Map<string,{count:number;start:number}>();
function rateAllowed(key:string) {
 const now=Date.now();let b=limiter.get(key);
 if(!b||now-b.start>600000){b={count:0,start:now};limiter.set(key,b);}
 if(b.count>=8)return false;b.count++;
 if(limiter.size>4000)for(const [k,v] of limiter)if(now-v.start>600000)limiter.delete(k);
 return true;
}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin")??"";
 if(req.method==="OPTIONS"){if(origin&&!allowedOrigins.has(origin))return new Response("forbidden",{status:403});return json({ok:true},200,origin);}
 if(req.method!=="POST")return json({error:"method_not_allowed"},405,origin);
 if(origin&&!allowedOrigins.has(origin))return json({error:"origin_not_allowed"},403,origin);
 if(!URL||!ANON||!SERVICE_KEY)return json({error:"server_not_configured",message:"سرویس سفارش هنوز کامل پیکربندی نشده است."},503,origin);
 const token=(req.headers.get("authorization")??"").replace(/^Bearer\s+/i,"");
 if(!token)return json({error:"authentication_required",message:"برای ثبت یا پیگیری سفارش ابتدا وارد حساب کاربری شوید."},401,origin);
 const authResponse=await fetch(URL+"/auth/v1/user",{headers:{apikey:ANON,Authorization:"Bearer "+token}});
 if(!authResponse.ok)return json({error:"invalid_session",message:"نشست کاربری معتبر نیست؛ دوباره وارد شوید."},401,origin);
 const user=await authResponse.json();if(!user?.id)return json({error:"invalid_session"},401,origin);
 let body:any;try{body=await req.json();}catch{return json({error:"invalid_json"},400,origin);}
 const action=clean(body?.action,40);
 if(!["create_order","update_order_status","admin_list_providers","admin_review_provider","admin_list_orders","admin_dashboard_summary","admin_update_order_status"].includes(action))return json({error:"unknown_action"},400,origin);
 if(!rateAllowed(user.id+":"+action))return json({error:"rate_limited",message:"تعداد درخواست‌ها زیاد است. چند دقیقه دیگر دوباره تلاش کنید."},429,origin);
 const db=createClient(URL,SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  if(action.startsWith("admin_")){
   const {data:admin,error:adminError}=await db.from("site_admins").select("user_id").eq("user_id",user.id).maybeSingle();
   if(adminError||!admin)return json({error:"forbidden",message:"دسترسی مدیر تأیید نشد."},403,origin);

   if(action==="admin_dashboard_summary"){
    const count=async(table:string,filters:Array<[string,string|boolean]> = [])=>{
     let q=db.from(table).select("id",{count:"exact",head:true});
     for(const [column,value] of filters)q=q.eq(column,value);
     const {count,error}=await q;if(error)throw error;return count??0;
    };
    const [providersTotal,providersPending,providersVerified,providersPublished,providersSuspended,ordersTotal,ordersNew,ordersPending,ordersAccepted,ordersProgress,ordersCompleted,ordersCancelled,ordersRejected]=await Promise.all([
     count("providers"),count("providers",[["verification_status","pending"]]),count("providers",[["verification_status","verified"]]),count("providers",[["is_published",true]]),count("providers",[["verification_status","suspended"]]),
     count("marketplace_orders"),count("marketplace_orders",[["status","new"]]),count("marketplace_orders",[["status","pending_confirmation"]]),count("marketplace_orders",[["status","accepted"]]),count("marketplace_orders",[["status","in_progress"]]),count("marketplace_orders",[["status","completed"]]),count("marketplace_orders",[["status","cancelled"]]),count("marketplace_orders",[["status","rejected"]])
    ]);
    return json({ok:true,summary:{providers:{total:providersTotal,pending:providersPending,verified:providersVerified,published:providersPublished,suspended:providersSuspended},orders:{total:ordersTotal,new:ordersNew,pending:ordersPending,accepted:ordersAccepted,in_progress:ordersProgress,completed:ordersCompleted,cancelled:ordersCancelled,rejected:ordersRejected}}},200,origin);
   }
   if(action==="admin_list_providers"){
    const {data,error}=await db.from("providers").select("id,owner_user_id,slug,display_name,city,province,address,phone_public,verification_status,is_published,created_at").order("created_at",{ascending:false}).limit(150);
    if(error)throw error;return json({ok:true,providers:data||[]},200,origin);
   }
   if(action==="admin_list_orders"){
    const {data,error}=await db.from("marketplace_orders").select("id,order_number,status,created_at,updated_at,customer_note,accepted_at,completed_at,cancelled_at,providers(display_name,city,phone_public),marketplace_leads(customer_name,customer_phone,city,description),marketplace_order_items(service_title_snapshot,agreed_price_riyal,price_note),marketplace_order_events(from_status,to_status,note,actor_role,created_at)").order("created_at",{ascending:false}).limit(250);
    if(error)throw error;return json({ok:true,orders:data||[]},200,origin);
   }
   if(action==="admin_update_order_status"){
    const orderId=clean(body.order_id,50),toStatus=clean(body.to_status,30),note=clean(body.note,500);
    if(!orderId||!["accepted","in_progress","completed","cancelled","rejected"].includes(toStatus))return json({error:"invalid_input",message:"وضعیت مقصد معتبر نیست."},400,origin);
    const {data:order,error:orderError}=await db.from("marketplace_orders").select("id,order_number,status,customer_user_id,provider_id").eq("id",orderId).maybeSingle();
    if(orderError)throw orderError;if(!order)return json({error:"order_not_found",message:"سفارش پیدا نشد."},404,origin);
    const {data:updated,error:updateError}=await db.rpc("update_marketplace_order_status",{p_order_id:orderId,p_actor_user_id:user.id,p_actor_role:"admin",p_to_status:toStatus,p_note:note||null});
    if(updateError)throw updateError;
    const {error:auditError}=await db.from("admin_audit_logs").insert({admin_id:user.id,target_user_id:order.customer_user_id,action:"order_status_"+toStatus,details:{order_id:orderId,order_number:order.order_number,from_status:order.status,to_status:toStatus,note}});
    if(auditError)console.error("order_audit_failed",auditError.message);
    if(order.customer_user_id){
     const statusTitles:Record<string,string>={accepted:"سفارش تأیید شد",in_progress:"سفارش در حال انجام است",completed:"سفارش تکمیل شد",cancelled:"سفارش لغو شد",rejected:"درخواست سفارش پذیرفته نشد"};
     const {error:noticeError}=await db.from("notifications").insert({user_id:order.customer_user_id,title:statusTitles[toStatus],body:"وضعیت سفارش "+order.order_number+" به‌روزرسانی شد."+(note?" توضیح: "+note:""),link_url:"/orders.html"});
     if(noticeError)console.error("order_notice_failed",noticeError.message);
    }
    return json({ok:true,result:updated},200,origin);
   }
   if(action==="admin_review_provider"){
    const providerId=clean(body.provider_id,50),status=clean(body.status,20);
    if(!providerId||!["verified","rejected","suspended","pending"].includes(status))return json({error:"invalid_input"},400,origin);
    const publish=status==="verified"&&body.publish===true;
    const {data:updated,error}=await db.from("providers").update({verification_status:status,is_published:publish,updated_at:new Date().toISOString()}).eq("id",providerId).select("id,owner_user_id,slug,display_name,verification_status,is_published").single();
    if(error)throw error;
    if(status==="verified"){const {error:walletError}=await db.from("provider_wallets").upsert({provider_id:providerId,balance_riyal:0,updated_at:new Date().toISOString()},{onConflict:"provider_id",ignoreDuplicates:true});if(walletError)console.error("wallet_init_failed",walletError.message);}
    const {error:auditError}=await db.from("admin_audit_logs").insert({admin_id:user.id,target_user_id:updated.owner_user_id,action:"provider_"+status,details:{provider_id:providerId,is_published:publish}});
    if(auditError)console.error("provider_audit_failed",auditError.message);
    const {error:noticeError}=await db.from("notifications").insert({user_id:updated.owner_user_id,title:"وضعیت مرکز شما تغییر کرد",body:status==="verified"?(publish?"مرکز شما تأیید و منتشر شد.":"مرکز شما تأیید شد و منتظر انتشار است."):"وضعیت مرکز شما: "+status,link_url:"/provider.html"});
    if(noticeError)console.error("provider_notice_failed",noticeError.message);
    return json({ok:true,provider:updated},200,origin);
   }
  }
  if(action==="create_order"){
   const providerId=clean(body.provider_id,50),name=clean(body.customer_name,100),phone=normalizeIranPhone(body.customer_phone),city=clean(body.city,80),description=clean(body.description,1200),items=Array.isArray(body.items)?body.items.slice(0,5):[],consent=body.consent===true,idempotencyKey=clean(body.idempotency_key,100);
   if(!providerId||!name||!phone||!consent||items.length<1||!idempotencyKey)return json({error:"invalid_input",message:errorMessage(!consent?"consent_required":!name?"customer_name_required":!phone?"valid_phone_required":"invalid_order_items")},400,origin);
   const {count,error:rateError}=await db.from("marketplace_leads").select("id",{count:"exact",head:true}).eq("customer_user_id",user.id).gte("created_at",new Date(Date.now()-600000).toISOString());
   if(rateError)throw rateError;if((count??0)>=8)return json({error:"rate_limited",message:"در این مدت درخواست‌های زیادی ثبت کرده‌اید. کمی بعد دوباره تلاش کنید."},429,origin);
   const {data,error}=await db.rpc("create_marketplace_order",{p_provider_id:providerId,p_customer_user_id:user.id,p_customer_name:name,p_customer_phone:phone,p_city:city,p_description:description,p_consent:consent,p_items:items,p_idempotency_key:idempotencyKey});
   if(error){const code=String(error.message||"").split(":")[0].trim();return json({error:"order_creation_failed",message:errorMessage(code)},400,origin);}
   const {data:provider}=await db.from("providers").select("owner_user_id,display_name").eq("id",providerId).maybeSingle();
   const notices=[{user_id:user.id,title:"درخواست شما ثبت شد",body:"درخواست "+String(data.order_number||"")+" برای مرکز ارسال شد.",link_url:"/orders.html"}];
   if(provider?.owner_user_id)notices.push({user_id:provider.owner_user_id,title:"سفارش جدید",body:"یک درخواست جدید در حورانت برای مرکز "+clean(provider.display_name,80)+" ثبت شده است.",link_url:"/provider.html"});
   const {error:noticeError}=await db.from("notifications").insert(notices);if(noticeError)console.error("notification_insert_failed",noticeError.message);
   return json({ok:true,...data,message:"درخواست شما برای مرکز ارسال شد."},200,origin);
  }
  const orderId=clean(body.order_id,50),target=clean(body.status,30),note=clean(body.note,500);
  if(!orderId||!target)return json({error:"invalid_input"},400,origin);
  const {data:order,error:orderError}=await db.from("marketplace_orders").select("id,order_number,provider_id,customer_user_id,status").eq("id",orderId).maybeSingle();
  if(orderError)throw orderError;if(!order)return json({error:"order_not_found",message:errorMessage("order_not_found")},404,origin);
  let actorRole="";
  if(order.customer_user_id===user.id){if(target!=="cancelled")return json({error:"forbidden"},403,origin);actorRole="customer";}
  else{
   const {data:provider}=await db.from("providers").select("owner_user_id").eq("id",order.provider_id).maybeSingle();
   if(provider?.owner_user_id===user.id)actorRole="provider";
   else{const {data:admin}=await db.from("site_admins").select("user_id").eq("user_id",user.id).maybeSingle();if(admin)actorRole="admin";}
  }
  if(!actorRole)return json({error:"forbidden",message:"دسترسی لازم برای این سفارش را ندارید."},403,origin);
  const {data,error}=await db.rpc("update_marketplace_order_status",{p_order_id:order.id,p_actor_user_id:user.id,p_actor_role:actorRole,p_to_status:target,p_note:note});
  if(error){const code=String(error.message||"").split(":")[0].trim();return json({error:"status_update_failed",message:errorMessage(code)},400,origin);}
  const {data:provider}=await db.from("providers").select("owner_user_id").eq("id",order.provider_id).maybeSingle();
  const labels:Record<string,string>={accepted:"پذیرفته شد",in_progress:"در حال انجام",completed:"تکمیل شد",cancelled:"لغو شد",rejected:"رد شد"};
  const notices=[];
  if(order.customer_user_id)notices.push({user_id:order.customer_user_id,title:"به‌روزرسانی سفارش "+order.order_number,body:"وضعیت سفارش شما: "+(labels[target]||target),link_url:"/orders.html"});
  if(provider?.owner_user_id&&provider.owner_user_id!==user.id)notices.push({user_id:provider.owner_user_id,title:"به‌روزرسانی سفارش "+order.order_number,body:"وضعیت سفارش مرکز: "+(labels[target]||target),link_url:"/provider.html"});
  if(notices.length){const {error:noticeError}=await db.from("notifications").insert(notices);if(noticeError)console.error("notification_insert_failed",noticeError.message);}
  return json({ok:true,...data,message:"وضعیت سفارش به‌روزرسانی شد."},200,origin);
 }catch(error){console.error("horanet_marketplace_error",String(error));return json({error:"internal_error",message:"در پردازش درخواست خطایی رخ داد. کمی بعد دوباره تلاش کنید."},500,origin);}
});
