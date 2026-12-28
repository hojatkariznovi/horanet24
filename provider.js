(()=>{"use strict";
const URL="https://iqrgqkluuhbyphtihsls.supabase.co",KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf",API=URL+"/functions/v1/horanet-marketplace";
const db=window.supabase.createClient(URL,KEY),root=document.getElementById("providerApp");
let session=null,user=null,provider=null,catalog=[];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const alert=(m,err=false)=>'<div class="market-alert'+(err?' error':'')+'">'+esc(m)+'</div>';
function loginView(){root.innerHTML='<section class="market-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 class="market-title text-xl font-black text-slate-900">برای مدیریت مرکز وارد شوید</h2><p class="market-muted text-sm leading-7 text-slate-500">ابتدا با حساب کاربری خود وارد شوید؛ سپس می‌توانید درخواست ثبت مرکز بدهید.</p><a class="market-btn inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-xs font-black text-white transition hover:bg-slate-900" href="./login.html?next=provider.html">ورود یا ساخت حساب</a></section>';}
function registerView(message=""){root.innerHTML='<section class="market-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 class="market-title text-xl font-black text-slate-900">ثبت مرکز جدید</h2><p class="market-muted text-sm leading-7 text-slate-500">اطلاعات اولیه را ثبت کنید. مرکز پس از بررسی مدیر حورانت منتشر می‌شود.</p>'+message+'<form id="providerRegister"><div class="market-grid grid gap-4 md:grid-cols-2"><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>نام مرکز / دفتر</label><input name="display_name" maxlength="120" required></div><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>شهر</label><input name="city" maxlength="80" required placeholder="مثلاً نیشابور"></div><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>شماره تماس عمومی</label><input name="phone_public" inputmode="tel" maxlength="20" required></div><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>استان</label><input name="province" value="خراسان رضوی" required></div></div><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>نشانی</label><input name="address" maxlength="300"></div><div class="market-field grid gap-2 text-xs font-bold text-slate-600"><label>معرفی کوتاه مرکز</label><textarea name="description" maxlength="1000"></textarea></div><button class="market-btn inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-xs font-black text-white transition hover:bg-slate-900" type="submit">ارسال برای بررسی</button></form></section>';
document.getElementById("providerRegister").addEventListener("submit",createProvider);}
async function createProvider(e){e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;const v=Object.fromEntries(new FormData(f).entries());const slug="markaz-"+crypto.randomUUID().replace(/-/g,"").slice(0,10);const {data,error}=await db.from("providers").insert({owner_user_id:user.id,slug,display_name:v.display_name.trim(),city:v.city.trim(),province:v.province.trim(),phone_public:v.phone_public.trim(),address:v.address.trim()||null,description:v.description.trim()||null}).select("*").single();b.disabled=false;if(error){registerView("ثبت مرکز انجام نشد: "+error.message);return;}provider=data;dashboard();}
async function dashboard(message=""){
 const verified=provider.verification_status==="verified";
 const stateLabel=verified?"تأیید و فعال":provider.verification_status==="rejected"?"نیازمند اصلاح":provider.verification_status==="suspended"?"تعلیق‌شده":"در انتظار بررسی";
 root.innerHTML=`
 <div class="provider-dashboard">
  <section class="provider-welcome" id="overview">
   <div class="provider-welcome-top"><div><span class="provider-eyebrow">HORANET24 · PARTNER WORKSPACE</span><h1>${esc(provider.display_name)}</h1><p>${esc(provider.city||"")} · ${esc(provider.address||"نشانی ثبت نشده")}</p></div><span class="provider-state ${verified?"is-good":"is-wait"}">${stateLabel}</span></div>
   <div class="provider-welcome-actions"><a class="provider-btn provider-btn-gold" href="./center.html?slug=${encodeURIComponent(provider.slug)}" target="_blank" rel="noopener">مشاهده صفحه عمومی مرکز ↗</a><button class="provider-btn provider-btn-glass" id="refreshProvider" type="button">به‌روزرسانی اطلاعات</button></div>
   ${message}
  </section>
  <nav class="provider-shortcuts" aria-label="دسترسی سریع">
   <a href="#orders"><span>۰۱</span> سفارش‌ها</a><a href="#services"><span>۰۲</span> خدمات من</a><a href="#notifications"><span>۰۳</span> اعلان‌ها</a><a href="#wallet"><span>۰۴</span> امور مالی</a><a href="#profile"><span>۰۵</span> پروفایل مرکز</a>
  </nav>
  <section class="provider-metrics" id="providerMetrics" aria-label="خلاصه عملکرد"><div class="provider-metric"><small>در انتظار بررسی</small><strong>—</strong></div><div class="provider-metric"><small>در حال انجام</small><strong>—</strong></div><div class="provider-metric"><small>تکمیل‌شده</small><strong>—</strong></div><div class="provider-metric"><small>کل سفارش‌ها</small><strong>—</strong></div></section>
  <section class="provider-panel-card" id="orders">
   <div class="provider-section-head"><div><span class="provider-eyebrow">ORDER MANAGEMENT</span><h2>مدیریت سفارش‌ها</h2><p>درخواست‌ها را بررسی کن و مرحله انجام هر سفارش را به‌روزرسانی کن.</p></div><span class="provider-section-icon">01</span></div>
   <div class="provider-order-tools"><label class="provider-search"><span>⌕</span><input id="providerOrderSearch" type="search" placeholder="جست‌وجوی کد سفارش، نام یا شماره مشتری"></label><div class="provider-filter-row" id="providerOrderFilters"><button type="button" class="is-active" data-order-filter="all">همه</button><button type="button" data-order-filter="pending">جدید و در انتظار</button><button type="button" data-order-filter="accepted">پذیرفته‌شده</button><button type="button" data-order-filter="in_progress">در حال انجام</button><button type="button" data-order-filter="completed">تکمیل‌شده</button></div></div>
   <div id="providerOrders" class="provider-orders-list"><div class="market-empty">در حال دریافت سفارش‌ها…</div></div>
   <div class="provider-load-more-wrap"><button id="providerLoadMore" class="provider-btn provider-btn-outline" type="button" hidden>نمایش سفارش‌های بیشتر</button></div>
  </section>
  <section class="provider-panel-card" id="services">
   <div class="provider-section-head"><div><span class="provider-eyebrow">SERVICE CATALOG</span><h2>خدمات مرکز</h2><p>خدمات فعال و قیمت‌هایی که در صفحه عمومی مرکز نمایش داده می‌شوند.</p></div><span class="provider-section-icon">02</span></div>
   <form id="addService" class="provider-add-service"><div class="provider-form-grid">
    <div class="market-field"><label>انتخاب خدمت</label><select name="service_id" required><option value="">انتخاب از فهرست حورانت…</option>${catalog.map(s=>'<option value="'+s.id+'">'+esc(s.title)+'</option>').join("")}</select></div>
    <div class="market-field"><label>شیوه ارائه خدمت</label><select name="delivery_mode" required><option value="">انتخاب شیوه ارائه…</option><option value="in_person">حضوری</option><option value="online">آنلاین</option><option value="both">حضوری و آنلاین</option></select></div><div class="market-field"><label>نحوه اعلام قیمت</label><select name="price_mode"><option value="quote">استعلام قیمت</option><option value="fixed">قیمت ثابت</option><option value="from">شروع از</option></select></div>
    <div class="market-field"><label>مبلغ فعلی (تومان)</label><input name="price_toman" type="number" min="1" step="1" placeholder="مثلاً ۲۵۰۰۰۰"></div>
    <div class="market-field"><label>قیمت قبل از تخفیف (تومان)</label><input name="original_price_toman" type="number" min="1" step="1" placeholder="اختیاری"></div>
    <div class="market-field provider-field-wide"><label>توضیح کوتاه قیمت</label><input name="price_note" maxlength="180" placeholder="مثلاً هزینه نهایی پس از بررسی مدارک مشخص می‌شود"></div>
   </div><button class="provider-btn provider-btn-primary" type="submit">افزودن خدمت به فهرست مرکز</button></form>
   <div id="providerServices" class="provider-services-list"><div class="market-empty">در حال دریافت خدمات…</div></div>
  </section>
  <section class="provider-panel-card" id="notifications">
   <div class="provider-section-head"><div><span class="provider-eyebrow">ACTIVITY CENTER</span><h2>اعلان‌ها و رویدادها</h2><p>تغییر وضعیت سفارش‌ها و اتفاق‌های اخیر مرکز.</p></div><span class="provider-section-icon">03</span></div>
   <div id="providerNotifications" class="provider-notifications-list"><div class="market-empty">در حال دریافت اعلان‌ها…</div></div>
  </section>
  <section class="provider-panel-card" id="wallet">
   <div class="provider-section-head"><div><span class="provider-eyebrow">FINANCE</span><h2>کیف پول و گردش اعتبار</h2><p>موجودی و ریز رویدادهای مالی ثبت‌شده برای مرکز.</p></div><span class="provider-section-icon">04</span></div>
   <div id="providerWallet" class="provider-wallet-list"><div class="market-empty">در حال دریافت اطلاعات کیف پول…</div></div>
   <p class="provider-finance-note">هرگونه هزینه یا تسویه، فقط بر اساس رویدادهای ثبت‌شده در حساب مرکز نمایش داده می‌شود.</p>
  </section>
  <section class="provider-panel-card" id="profile">
   <div class="provider-section-head"><div><span class="provider-eyebrow">BUSINESS PROFILE</span><h2>اطلاعات و مشخصات مرکز</h2><p>اطلاعات عمومی مرکز را به‌روز نگه دار تا مشتری راحت‌تر انتخاب کند.</p></div><span class="provider-section-icon">05</span></div>
   <form id="profileEdit"><div class="provider-form-grid">
    <div class="market-field"><label>نام مرکز</label><input name="display_name" maxlength="120" value="${esc(provider.display_name)}" required></div>
    <div class="market-field"><label>شهر</label><input name="city" maxlength="80" value="${esc(provider.city)}" required></div>
    <div class="market-field"><label>شماره تماس عمومی</label><input name="phone_public" maxlength="20" value="${esc(provider.phone_public||"")}"></div>
    <div class="market-field provider-field-wide"><label>نشانی</label><input name="address" maxlength="300" value="${esc(provider.address||"")}"></div>
    <div class="market-field provider-field-wide"><label>معرفی مرکز</label><textarea name="description" maxlength="1000">${esc(provider.description||"")}</textarea></div>
   </div><button class="provider-btn provider-btn-primary" type="submit">ذخیره تغییرات پروفایل</button></form>
  </section>
 </div>`;
 document.getElementById("refreshProvider").onclick=()=>init();
 document.getElementById("profileEdit").onsubmit=saveProfile;
 document.getElementById("addService").onsubmit=addService;
 document.getElementById("providerOrderSearch").addEventListener("input",renderOrders);
 document.querySelectorAll("[data-order-filter]").forEach(b=>b.onclick=()=>{activeOrderFilter=b.dataset.orderFilter;document.querySelectorAll("[data-order-filter]").forEach(x=>x.classList.toggle("is-active",x===b));renderOrders();});
 document.getElementById("providerLoadMore").onclick=()=>loadOrders(true);
 loadDashboardMetrics();loadProviderServices();loadOrders();loadProviderSignals();
}
async function saveProfile(e){e.preventDefault();const f=e.currentTarget,b=f.querySelector("button"),v=Object.fromEntries(new FormData(f).entries());b.disabled=true;const {data,error}=await db.from("providers").update({display_name:v.display_name.trim(),city:v.city.trim(),phone_public:v.phone_public.trim()||null,address:v.address.trim()||null,description:v.description.trim()||null}).eq("id",provider.id).select("*").single();b.disabled=false;if(error){alert("ذخیره اطلاعات انجام نشد.",true);return;}provider=data;dashboard(alert("اطلاعات مرکز ذخیره شد."));}
async function loadProviderServices(){
 const el=document.getElementById("providerServices");
 const {data,error}=await db.from("provider_services").select("id,delivery_mode,price_mode,price_riyal,original_price_riyal,price_note,is_active,services(title)").eq("provider_id",provider.id).order("created_at",{ascending:false});
 if(error){el.innerHTML=alert("دریافت خدمات انجام نشد.",true);return;}
 if(!data.length){el.innerHTML='<div class="provider-empty-state">هنوز خدمتی به مرکز اضافه نکرده‌ای. از فرم بالا شروع کن.</div>';return;}
 const fmt=n=>new Intl.NumberFormat("fa-IR").format(Math.round((n||0)/10));
 el.innerHTML=data.map(s=>'<article class="provider-service-item '+(s.is_active?"":"is-disabled")+'"><div class="provider-service-top"><div><b>'+esc(s.services?.title||"خدمت")+'</b><small>'+(s.is_active?"نمایش در صفحه عمومی":"فعلاً از صفحه عمومی پنهان است")+" · "+(s.delivery_mode==="in_person"?"حضوری":s.delivery_mode==="online"?"آنلاین":s.delivery_mode==="both"?"حضوری و آنلاین":"شیوه ارائه ثبت نشده")+' · '+(s.price_mode==="quote"?"استعلام قیمت":(s.price_mode==="from"?"شروع از ":"قیمت ثابت ")+fmt(s.price_riyal)+" تومان")+(s.original_price_riyal&&s.price_riyal&&s.original_price_riyal>s.price_riyal?" · تخفیف "+Math.round((1-s.price_riyal/s.original_price_riyal)*100).toLocaleString("fa-IR")+"٪":"")+'</small></div><button type="button" class="provider-btn provider-btn-small '+(s.is_active?"provider-btn-outline":"provider-btn-primary")+'" data-toggle-service="'+s.id+'" data-active="'+s.is_active+'">'+(s.is_active?"غیرفعال‌کردن موقت":"فعال‌سازی")+'</button></div><details class="provider-edit-details"><summary>ویرایش قیمت و توضیحات</summary><form class="provider-service-edit" data-edit-service="'+s.id+'"><div class="provider-form-grid"><div class="market-field"><label>شیوه ارائه خدمت</label><select name="delivery_mode" required><option value="">انتخاب شیوه ارائه…</option><option value="in_person" '+(s.delivery_mode==="in_person"?"selected":"")+'>حضوری</option><option value="online" '+(s.delivery_mode==="online"?"selected":"")+'>آنلاین</option><option value="both" '+(s.delivery_mode==="both"?"selected":"")+'>حضوری و آنلاین</option></select></div><div class="market-field"><label>نحوه قیمت‌گذاری</label><select name="price_mode"><option value="quote" '+(s.price_mode==="quote"?"selected":"")+'>استعلام قیمت</option><option value="fixed" '+(s.price_mode==="fixed"?"selected":"")+'>قیمت ثابت</option><option value="from" '+(s.price_mode==="from"?"selected":"")+'>شروع از</option></select></div><div class="market-field"><label>مبلغ فعلی (تومان)</label><input name="price_toman" type="number" min="1" value="'+(s.price_riyal?Math.round(s.price_riyal/10):"")+'"></div><div class="market-field"><label>قیمت قبل از تخفیف (تومان)</label><input name="original_price_toman" type="number" min="1" value="'+(s.original_price_riyal?Math.round(s.original_price_riyal/10):"")+'"></div><div class="market-field"><label>توضیح قیمت</label><input name="price_note" maxlength="180" value="'+esc(s.price_note||"")+'"></div></div><button type="submit" class="provider-btn provider-btn-primary provider-btn-small">ذخیره قیمت</button></form></details></article>').join("");
 el.querySelectorAll("[data-toggle-service]").forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await db.from("provider_services").update({is_active:b.dataset.active!=="true"}).eq("id",b.dataset.toggleService).eq("provider_id",provider.id);if(error){alert("تغییر وضعیت خدمت انجام نشد.",true);b.disabled=false;return;}loadProviderServices();});
 el.querySelectorAll("[data-edit-service]").forEach(f=>f.onsubmit=saveProviderService);
}
async function saveProviderService(e){
 e.preventDefault();const f=e.currentTarget,b=f.querySelector("button"),v=Object.fromEntries(new FormData(f).entries()),amount=Number(v.price_toman),original=Number(v.original_price_toman);
 if(!v.delivery_mode){alert("شیوه ارائه خدمت را انتخاب کن.",true);return;}
 if(v.price_mode!=="quote"&&(!Number.isFinite(amount)||amount<=0)){alert("مبلغ معتبر وارد کن یا استعلام قیمت را انتخاب کن.",true);return;}
 if(v.original_price_toman&&(!Number.isFinite(original)||original<=amount||v.price_mode==="quote")){alert("قیمت قبل از تخفیف باید بیشتر از قیمت فعلی باشد.",true);return;}
 b.disabled=true;const {error}=await db.from("provider_services").update({delivery_mode:v.delivery_mode,price_mode:v.price_mode,price_riyal:v.price_mode==="quote"?null:Math.round(amount*10),original_price_riyal:v.original_price_toman?Math.round(original*10):null,price_note:v.price_note.trim()||null}).eq("id",f.dataset.editService).eq("provider_id",provider.id);
 b.disabled=false;if(error){alert("ذخیره قیمت انجام نشد.",true);return;}loadProviderServices();
}
async function addService(e){e.preventDefault();const f=e.currentTarget,b=f.querySelector("button"),v=Object.fromEntries(new FormData(f).entries());const amount=Number(v.price_toman),original=Number(v.original_price_toman);if(v.original_price_toman&&(!Number.isFinite(original)||original<=amount||v.price_mode==="quote")){alert("قیمت قبل از تخفیف باید از مبلغ فعلی بیشتر باشد و فقط برای قیمت ثابت یا شروع از ثبت شود.",true);return;}if(v.price_mode!=="quote"&&(!Number.isFinite(amount)||amount<=0)){alert("برای این نوع قیمت، مبلغ معتبر وارد کنید.",true);return;}if(!v.delivery_mode){alert("شیوه ارائه خدمت را انتخاب کن.",true);return;}b.disabled=true;const {error}=await db.from("provider_services").insert({provider_id:provider.id,service_id:v.service_id,delivery_mode:v.delivery_mode,price_mode:v.price_mode,price_riyal:v.price_mode==="quote"?null:Math.round(amount*10),original_price_riyal:v.original_price_toman?Math.round(original*10):null,price_note:v.price_note.trim()||null});b.disabled=false;if(error){alert("افزودن خدمت انجام نشد. ممکن است این خدمت قبلاً ثبت شده باشد.",true);return;}f.reset();loadProviderServices();}
const statusText={new:"جدید",pending_confirmation:"در انتظار تأیید",accepted:"پذیرفته‌شده",in_progress:"در حال انجام",completed:"تکمیل‌شده",cancelled:"لغوشده",rejected:"ردشده"};
let providerOrders=[],activeOrderFilter="all",orderOffset=0,orderHasMore=false,ordersLoading=false;
async function loadDashboardMetrics(){
 const [total,pending,progress,completed]=await Promise.all([
  db.from("marketplace_orders").select("id",{count:"exact",head:true}).eq("provider_id",provider.id),
  db.from("marketplace_orders").select("id",{count:"exact",head:true}).eq("provider_id",provider.id).in("status",["new","pending_confirmation"]),
  db.from("marketplace_orders").select("id",{count:"exact",head:true}).eq("provider_id",provider.id).eq("status","in_progress"),
  db.from("marketplace_orders").select("id",{count:"exact",head:true}).eq("provider_id",provider.id).eq("status","completed")
 ]);
 const vals=[pending.count||0,progress.count||0,completed.count||0,total.count||0];
 const labels=["در انتظار بررسی","در حال انجام","تکمیل‌شده","کل سفارش‌ها"];
 document.getElementById("providerMetrics").innerHTML=vals.map((n,i)=>'<div class="provider-metric"><small>'+labels[i]+'</small><strong>'+new Intl.NumberFormat("fa-IR").format(n)+'</strong></div>').join("");
}
async function loadOrders(append=false){
 if(ordersLoading)return;ordersLoading=true;
 const el=document.getElementById("providerOrders"),more=document.getElementById("providerLoadMore");
 if(!append){orderOffset=0;providerOrders=[];el.innerHTML='<div class="market-empty">در حال دریافت سفارش‌ها…</div>';}
 const from=orderOffset,to=orderOffset+39;
 const {data,error}=await db.from("marketplace_orders").select("id,order_number,status,created_at,customer_note,provider_note,marketplace_leads(customer_name,customer_phone,city,description),marketplace_order_items(service_title_snapshot)").eq("provider_id",provider.id).order("created_at",{ascending:false}).range(from,to);
 ordersLoading=false;
 if(error){el.innerHTML='<div class="provider-empty-state">دریافت سفارش‌ها انجام نشد. دوباره به‌روزرسانی کن.</div>';more.hidden=true;return;}
 providerOrders=providerOrders.concat(data||[]);orderOffset+=data.length;orderHasMore=data.length===40;renderOrders();more.hidden=!orderHasMore;
}
function renderOrders(){
 const el=document.getElementById("providerOrders"),q=(document.getElementById("providerOrderSearch")?.value||"").trim().toLocaleLowerCase("fa-IR");
 const filtered=providerOrders.filter(o=>{
  const statusOK=activeOrderFilter==="all"||(activeOrderFilter==="pending"?["new","pending_confirmation"].includes(o.status):o.status===activeOrderFilter);
  const lead=o.marketplace_leads||{},items=(o.marketplace_order_items||[]).map(i=>i.service_title_snapshot).join(" ");
  const hay=[o.order_number,lead.customer_name,lead.customer_phone,lead.city,items].join(" ").toLocaleLowerCase("fa-IR");
  return statusOK&&(!q||hay.includes(q));
 });
 if(!providerOrders.length){el.innerHTML='<div class="provider-empty-state"><b>هنوز سفارشی دریافت نکرده‌ای</b><span>با فعال‌کردن خدمات و کامل‌کردن صفحه مرکز، درخواست‌های مشتریان در همین بخش نمایش داده می‌شوند.</span></div>';return;}
 if(!filtered.length){el.innerHTML='<div class="provider-empty-state">سفارشی با این جست‌وجو یا فیلتر پیدا نشد.</div>';return;}
 const date=v=>v?new Date(v).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short"}):"—";
 el.innerHTML=filtered.map(o=>{
  const l=o.marketplace_leads||{},items=o.marketplace_order_items||[],status=o.status;
  const actions=(status==="pending_confirmation"||status==="new"?'<button class="provider-btn provider-btn-primary provider-btn-small" data-status="accepted" data-id="'+o.id+'">پذیرش سفارش</button><button class="provider-btn provider-btn-danger provider-btn-small" data-status="rejected" data-id="'+o.id+'">رد درخواست</button>':"")+(status==="accepted"?'<button class="provider-btn provider-btn-primary provider-btn-small" data-status="in_progress" data-id="'+o.id+'">شروع انجام خدمت</button>':"")+(status==="in_progress"?'<button class="provider-btn provider-btn-gold provider-btn-small" data-status="completed" data-id="'+o.id+'">ثبت تکمیل سفارش</button>':"");
  return '<article class="provider-order-card"><div class="provider-order-head"><div><span class="provider-order-code">'+esc(o.order_number)+'</span><small>'+date(o.created_at)+'</small></div><span class="provider-order-status status-'+status+'">'+esc(statusText[status]||status)+'</span></div><div class="provider-order-main"><div><small>نام مشتری</small><b>'+esc(l.customer_name||"ثبت نشده")+'</b></div><div><small>شماره تماس</small><b>'+(l.customer_phone?'<a href="tel:'+esc(l.customer_phone)+'">'+esc(l.customer_phone)+'</a>':"ثبت نشده")+'</b></div><div><small>شهر</small><b>'+esc(l.city||"—")+'</b></div></div><div class="provider-order-services">'+items.map(i=>'<span>'+esc(i.service_title_snapshot)+'</span>').join("")+'</div><details class="provider-order-details"><summary>مشاهده توضیحات و جزئیات درخواست</summary><p>'+esc(l.description||o.customer_note||"مشتری توضیحی ثبت نکرده است.")+'</p>'+(o.provider_note?'<p><b>یادداشت مرکز:</b> '+esc(o.provider_note)+'</p>':"")+'</details><div class="provider-order-actions">'+(actions||'<span class="provider-muted-note">اقدام دیگری برای این وضعیت در دسترس نیست.</span>')+'</div></article>';
 }).join("");
 el.querySelectorAll("[data-status]").forEach(b=>b.onclick=()=>changeStatus(b.dataset.id,b.dataset.status,b));
}
async function changeStatus(id,status,btn){
 btn.disabled=true;btn.textContent="در حال ثبت…";
 const {data:{session:s}}=await db.auth.getSession();
 const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","apikey":KEY,"Authorization":"Bearer "+s.access_token},body:JSON.stringify({action:"update_order_status",order_id:id,status})});
 let d={};try{d=await r.json();}catch{}
 btn.disabled=false;
 if(!r.ok){alert(d.message||"تغییر وضعیت انجام نشد.",true);renderOrders();return;}
 await Promise.all([loadOrders(false),loadDashboardMetrics(),loadProviderSignals()]);
}
async function loadProviderSignals(){
 const box=document.getElementById("providerNotifications"),wallet=document.getElementById("providerWallet");
 const [events,orders,balance,transactions]=await Promise.all([
  db.from("marketplace_order_events").select("id,to_status,from_status,note,created_at,marketplace_orders!inner(order_number,provider_id)").eq("marketplace_orders.provider_id",provider.id).order("created_at",{ascending:false}).limit(12),
  db.from("marketplace_orders").select("id,order_number,status,created_at").eq("provider_id",provider.id).order("created_at",{ascending:false}).limit(8),
  db.from("provider_wallets").select("balance_riyal,updated_at").eq("provider_id",provider.id).maybeSingle(),
  db.from("provider_wallet_transactions").select("amount_riyal,transaction_type,description,created_at").eq("provider_id",provider.id).order("created_at",{ascending:false}).limit(8)
 ]);
 const fmt=n=>new Intl.NumberFormat("fa-IR").format(Math.round((n||0)/10))+" تومان";
 const statusName={new:"سفارش جدید",pending_confirmation:"در انتظار تأیید",accepted:"پذیرفته‌شده",in_progress:"در حال انجام",completed:"تکمیل‌شده",cancelled:"لغوشده",rejected:"ردشده"};
 const notes=[];
 if(!events.error&&(events.data||[]).length){events.data.forEach(e=>notes.push({time:e.created_at,title:"سفارش "+(e.marketplace_orders?.order_number||""),body:(statusName[e.from_status]||"ثبت اولیه")+" ← "+(statusName[e.to_status]||e.to_status)+(e.note?" · "+e.note:"")}));}
 if(!orders.error){(orders.data||[]).filter(o=>["new","pending_confirmation"].includes(o.status)).forEach(o=>notes.push({time:o.created_at,title:"نیاز به بررسی سفارش "+o.order_number,body:"این درخواست هنوز نیازمند پاسخ مرکز است."}));}
 notes.sort((a,b)=>new Date(b.time)-new Date(a.time));
 box.innerHTML=notes.length?notes.slice(0,12).map(n=>'<article class="market-row flex items-center justify-between gap-4 border-b border-slate-100 py-3"><div><b>'+esc(n.title)+'</b><small>'+esc(n.body)+' · '+new Date(n.time).toLocaleString("fa-IR")+'</small></div><span class="market-chip">اعلان</span></article>').join(""):'<div class="market-empty">اعلان تازه‌ای وجود ندارد. با دریافت درخواست یا تغییر وضعیت سفارش، رویدادها اینجا نمایش داده می‌شوند.</div>';
 if(balance.error&&transactions.error){wallet.innerHTML='<div class="market-empty">گزارش کیف پول در حال حاضر در دسترس نیست.</div>';return;}
 const amount=balance.data?.balance_riyal||0;
 wallet.innerHTML='<div class="market-row flex items-center justify-between gap-4 border-b border-slate-100 py-3"><div><b>موجودی اعتبار مرکز</b><small>آخرین بروزرسانی: '+(balance.data?.updated_at?new Date(balance.data.updated_at).toLocaleString("fa-IR"):"هنوز ثبت نشده")+'</small></div><strong>'+fmt(amount)+'</strong></div>'+
 ((transactions.data||[]).length?transactions.data.map(t=>'<div class="market-row flex items-center justify-between gap-4 border-b border-slate-100 py-3"><div><b>'+esc(t.description||({top_up:"شارژ اعتبار",lead_charge:"هزینه سرنخ",refund:"بازگشت اعتبار",manual_adjustment:"اصلاح حساب"}[t.transaction_type]||"تراکنش"))+'</b><small>'+new Date(t.created_at).toLocaleString("fa-IR")+'</small></div><strong>'+((t.amount_riyal||0)>0?"+":"")+fmt(t.amount_riyal)+'</strong></div>').join(""):'<div class="market-empty">هنوز تراکنشی برای این مرکز ثبت نشده است.</div>');
}

async function init(){const {data,error}=await db.auth.getSession();session=data.session;user=session?.user;if(!user){loginView();return;}const {data:p,error:pe}=await db.from("providers").select("*").eq("owner_user_id",user.id).maybeSingle();if(pe){root.innerHTML=alert("دریافت اطلاعات مرکز انجام نشد.",true);return;}if(!p){registerView();return;}provider=p;const {data:s}=await db.from("services").select("id,title").eq("is_active",true).order("sort_order");catalog=s||[];dashboard();}
init().catch(()=>root.innerHTML=alert("بارگذاری پنل با خطا روبه‌رو شد.",true));
})();