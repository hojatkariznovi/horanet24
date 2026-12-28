(()=>{"use strict";
const URL="https://iqrgqkluuhbyphtihsls.supabase.co",KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf",API=URL+"/functions/v1/horanet-marketplace";
const db=window.supabase.createClient(URL,KEY),root=document.getElementById("centerApp");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=v=>{try{const u=new window.URL(v);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}};
const money=v=>new Intl.NumberFormat("fa-IR").format(Math.round((Number(v)||0)/10));
let provider=null,services=[];
const params=new URLSearchParams(location.search);
const slug=params.get("slug")||location.pathname.match(/\/center\/([^/]+)/)?.[1];
const initials=n=>String(n||"ح").trim().slice(0,1);
function servicePrice(s){
 if(s.price_mode==="quote"||!s.price_riyal)return "استعلام قیمت";
 const amount=money(s.price_riyal)+" تومان";
 return (s.price_mode==="from"?"شروع از ":"")+amount;
}
function delivery(s){return s.delivery_mode==="online"?"آنلاین":s.delivery_mode==="in_person"?"حضوری":s.delivery_mode==="both"?"حضوری و آنلاین":""}
function render(){
 const cover=safeUrl(provider.cover_url),logo=safeUrl(provider.logo_url),site=safeUrl(provider.website_url);
 const serviceCards=services.length?services.map(s=>{
  const title=s.services?.title||"خدمت";
  const desc=s.service_description||s.services?.summary||"برای دریافت این خدمت، آن را انتخاب و درخواست خود را ثبت کنید.";
  return '<label class="center-public-service"><input type="checkbox" name="service" value="'+esc(s.id)+'" data-service="'+esc(s.service_id)+'"><span class="center-public-service-icon">خ</span><span class="center-public-service-main"><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p><small>'+esc(servicePrice(s))+(delivery(s)?" · "+esc(delivery(s)):"")+(s.price_note?" · "+esc(s.price_note):"")+'</small></span></label>';
 }).join(""):'<div class="center-public-empty">این مرکز هنوز خدمتی برای سفارش منتشر نکرده است.</div>';
 root.innerHTML='<div class="center-public-shell">'+
 '<header class="center-public-head"><a class="center-public-brand" href="./"><span class="center-public-brand-mark">ح۲۴</span><span>حورانت۲۴</span></a><a href="./centers.html">مشاهده سایر مراکز ←</a></header>'+(params.get("design_preview")==="1"?'<section class="center-theme-preview"><div><b>پیش‌نمایش هویت بصری مرکز</b><small>یکی از چهار تم را برای مشاهده انتخاب کنید؛ این انتخاب فعلاً ذخیره نمی‌شود.</small></div><div class="center-theme-options"><button type="button" data-theme-choice="teal" class="active">زمردی</button><button type="button" data-theme-choice="navy">سرمه‌ای</button><button type="button" data-theme-choice="sand">شن و خاک</button><button type="button" data-theme-choice="plum">یاقوتی</button></div></section>':'')+
 '<section class="center-public-hero">'+(cover?'<img class="center-public-cover" src="'+esc(cover)+'" alt="">':"")+
 '<div class="center-public-hero-content"><div class="center-public-logo">'+(logo?'<img src="'+esc(logo)+'" alt="نشان '+esc(provider.display_name)+'">':esc(initials(provider.display_name)))+'</div>'+
 '<div><span class="center-public-eyebrow">مرکز همکار تأییدشده حورانت۲۴</span><h1>'+esc(provider.display_name)+'</h1><p>'+esc(provider.description||"خدمات این مرکز را بررسی کنید و درخواست خود را به‌صورت آنلاین ثبت کنید.")+'</p>'+
 '<div class="center-public-meta"><span>⌖ '+esc([provider.city,provider.province].filter(Boolean).join("، ")||"موقعیت ثبت نشده")+'</span>'+(provider.address?'<span>⌖ '+esc(provider.address)+'</span>':'')+'<span>✓ مرکز تأییدشده</span><span>◈ '+new Intl.NumberFormat("fa-IR").format(services.length)+' خدمت فعال</span></div>'+'<div class="center-public-contact">'+(provider.phone_public?'<a href="tel:'+esc(provider.phone_public)+'">تماس با مرکز</a>':"")+(site?'<a class="secondary" href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">وب‌سایت مرکز ↗</a>':"")+'</div></div></div></section>'+
 '<div class="center-public-layout"><section class="center-public-panel"><div class="center-public-panel-head"><div><span class="center-public-kicker">خدمات مرکز</span><h2>چه خدمتی نیاز دارید؟</h2></div><p>برای ثبت درخواست، خدمت را انتخاب کنید.</p></div><div class="center-public-service-list" id="centerServices">'+serviceCards+'</div><div class="center-public-footnote">هزینه و زمان انجام خدمت بر اساس اطلاعات ثبت‌شده توسط مرکز نمایش داده می‌شود. در موارد استعلامی، مرکز پس از بررسی درخواست با شما هماهنگ می‌کند.</div></section>'+
 '<aside class="center-public-panel center-public-order"><span class="center-public-kicker">ثبت سفارش آنلاین</span><h2>درخواست خود را ارسال کنید</h2><p class="center-public-order-intro">خدمت موردنیاز را از فهرست انتخاب کنید و اطلاعات تماس را وارد کنید. درخواست برای همین مرکز ارسال می‌شود.</p>'+
 '<form id="orderForm" class="center-public-form"><div class="center-public-fields"><div class="center-public-field"><label>نام و نام خانوادگی</label><input name="customer_name" maxlength="100" autocomplete="name" required placeholder="نام شما"></div><div class="center-public-field"><label>شماره همراه</label><input name="customer_phone" inputmode="tel" autocomplete="tel" placeholder="09xxxxxxxxx" maxlength="16" required></div><div class="center-public-field full"><label>شهر</label><input name="city" maxlength="80" value="'+esc(provider.city||"")+'" autocomplete="address-level2"></div><div class="center-public-field full"><label>توضیحات تکمیلی</label><textarea name="description" maxlength="1200" placeholder="اگر نکته‌ای درباره درخواست دارید بنویسید."></textarea></div></div>'+
 '<label class="center-public-consent"><input type="checkbox" name="consent" required><span>موافقت می‌کنم اطلاعات تماس و توضیحاتم برای پیگیری این درخواست در اختیار همین مرکز قرار بگیرد.</span></label><p class="center-public-feedback" id="orderFeedback" role="status" aria-live="polite"></p><button class="center-public-submit" type="submit" '+(services.length?"":"disabled")+'>ارسال درخواست به مرکز</button></form></aside></div></div>';
 if(params.get("design_preview")==="1"){root.querySelectorAll("[data-theme-choice]").forEach(button=>button.addEventListener("click",()=>{root.querySelector(".center-public-shell").dataset.theme=button.dataset.themeChoice;root.querySelectorAll("[data-theme-choice]").forEach(x=>x.classList.toggle("active",x===button));}));}
 const requested=params.get("service");
 if(requested){const match=services.find(x=>x.services?.slug===requested);if(match){const checkbox=root.querySelector('input[name="service"][value="'+CSS.escape(match.id)+'"]');if(checkbox)checkbox.checked=true;}}
 root.querySelector("#orderForm").addEventListener("submit",submitOrder);
}
async function submitOrder(e){
 e.preventDefault();const form=e.currentTarget,btn=form.querySelector("button"),feedback=root.querySelector("#orderFeedback");
 const {data:{session}}=await db.auth.getSession();
 if(!session){location.href="./login.html?next="+encodeURIComponent("center.html?slug="+provider.slug);return;}
 const selected=[...root.querySelectorAll('input[name="service"]:checked')];
 if(!selected.length){feedback.textContent="ابتدا حداقل یک خدمت را انتخاب کنید.";return;}
 const v=Object.fromEntries(new FormData(form).entries());btn.disabled=true;feedback.textContent="در حال ارسال درخواست…";
 try{
  const response=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","apikey":KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action:"create_order",provider_id:provider.id,customer_name:v.customer_name,customer_phone:v.customer_phone,city:v.city,description:v.description,consent:v.consent==="on",idempotency_key:crypto.randomUUID(),items:selected.map(x=>({provider_service_id:x.value,service_id:x.dataset.service}))})});
  const data=await response.json();if(!response.ok)throw new Error(data.message||"ثبت درخواست انجام نشد.");
  feedback.textContent="درخواست شما با شماره "+data.order_number+" ثبت شد و برای مرکز ارسال گردید.";form.reset();
 }catch(err){feedback.textContent=err.message||"ثبت درخواست انجام نشد."}
 finally{btn.disabled=false}
}
async function init(){
 if(!slug){root.innerHTML='<div class="center-public-shell"><div class="center-public-empty">نشانی مرکز معتبر نیست.</div></div>';return;}
 const {data:p,error}=await db.from("providers").select("id,slug,display_name,description,city,province,address,phone_public,website_url,logo_url,cover_url").eq("slug",slug).eq("verification_status","verified").eq("is_published",true).maybeSingle();
 if(error||!p){root.innerHTML='<div class="center-public-shell"><section class="center-public-panel"><h1>مرکز پیدا نشد</h1><p>این صفحه وجود ندارد یا هنوز منتشر نشده است.</p><a href="./centers.html">بازگشت به فهرست مراکز</a></section></div>';return;}
 provider=p;
 const {data:s,error:se}=await db.from("provider_services").select("id,service_id,delivery_mode,price_mode,price_riyal,price_note,service_description,services(title,slug,summary)").eq("provider_id",p.id).eq("is_active",true);
 services=error||se?[]:(s||[]);
 render();
}
init().catch(()=>root.innerHTML='<div class="center-public-shell"><div class="center-public-empty">بارگذاری صفحه مرکز با خطا روبه‌رو شد. کمی بعد دوباره تلاش کنید.</div></div>');
})();