(()=>{"use strict";
if(document.getElementById("h24-global-nav"))return;
const BASE=new URL("./",document.currentScript.src).href;
const paths={
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
close:'<path d="m18 6-12 12M6 6l12 12"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
grid:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
store:'<path d="M3 10h18l-2-7H5zM5 10v11h14V10M9 21v-7h6v7"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
headset:'<path d="M3 13v-2a9 9 0 0 1 18 0v2M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z"/>',
users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7-7.5a4 4 0 0 1 0 7.8M20 21v-2a4 4 0 0 0-3-3.87"/>',clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6M9 10h6M9 14h6M9 18h3"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>';
const root=document.createElement("div");root.id="h24-global-nav";
root.innerHTML=`<style>
#h24-global-nav,#h24-global-nav *{box-sizing:border-box}
#h24-global-nav button,#h24-global-nav a{font-family:inherit}
#h24-global-nav svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
#h24-menu-toggle{position:fixed;top:max(12px,env(safe-area-inset-top));left:12px;z-index:101;display:grid;place-items:center;width:44px;height:44px;border:1px solid rgba(255,255,255,.2);border-radius:14px;background:#102b35;color:#fff;box-shadow:0 6px 22px rgba(16,43,53,.2);cursor:pointer}
#h24-bottom-nav{position:fixed;z-index:100;left:50%;right:auto;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,calc(100vw - 20px));min-height:62px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;gap:2px;padding:6px;border:1px solid #e2e8f0;border-radius:20px;background:rgba(255,255,255,.97);box-shadow:0 8px 30px rgba(15,35,45,.16);backdrop-filter:blur(14px)}
#h24-bottom-nav a,#h24-bottom-nav button{min-width:0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:13px;background:transparent;color:#64748b;text-decoration:none;font-size:10px;font-weight:800;line-height:1.25;cursor:pointer}
#h24-bottom-nav a.active{background:#f0fdfa;color:#0f766e}
#h24-bottom-nav button{color:#0f766e}
#h24-bottom-nav svg{width:19px;height:19px}
#h24-menu-overlay{position:fixed;inset:0;z-index:110;background:rgba(2,15,20,.48);backdrop-filter:blur(3px);opacity:0;visibility:hidden;transition:.2s}
#h24-menu-overlay.open{opacity:1;visibility:visible}
#h24-menu-panel{position:absolute;top:0;right:0;left:auto;width:min(330px,88vw);max-width:calc(100vw - 16px);height:100%;height:100dvh;overflow-y:auto;overflow-x:hidden;background:#fff;padding:calc(22px + env(safe-area-inset-top)) 18px calc(22px + env(safe-area-inset-bottom));transform:translateX(105%);transition:transform .24s;border-radius:0 0 0 22px;box-shadow:-12px 0 40px rgba(0,0,0,.16)}
#h24-menu-overlay.open #h24-menu-panel{transform:translateX(0)}
@media(max-width:767px){#h24-bottom-nav{left:10px;right:10px;transform:none;width:auto;max-width:none;min-height:64px;padding:5px}#h24-bottom-nav a,#h24-bottom-nav button{font-size:clamp(9px,2.7vw,11px);white-space:nowrap}#h24-menu-panel{width:min(310px,84vw);max-width:calc(100vw - 16px)}}
.h24-menu-link{display:flex;align-items:center;gap:12px;padding:13px 12px;border-radius:13px;color:#243746;text-decoration:none;font-size:13px;font-weight:700}
.h24-menu-link:hover{background:#f0fdfa;color:#0f766e}
.h24-menu-link svg{width:19px;height:19px;color:#0f766e}
#h24-account-modal{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,15,20,.55);backdrop-filter:blur(4px)}
#h24-account-modal.open{display:flex}
#h24-account-modal section{width:min(390px,100%);border-radius:24px;background:#fff;padding:22px;box-shadow:0 24px 70px rgba(0,0,0,.2)}
#h24-account-modal .h24-account-brand{display:flex;align-items:center;gap:10px;min-width:0}
#h24-account-modal .h24-account-brand img{display:block;width:34px;height:34px;max-width:34px;max-height:34px;object-fit:contain;flex:0 0 34px;border-radius:9px}
#h24-account-modal .h24-account-brand>div{min-width:0}
#h24-account-modal .h24-account-brand span{display:block;font-size:9px;letter-spacing:1.2px;font-weight:900;color:#0f766e}
#h24-account-modal .h24-account-brand h2{margin:3px 0 0;font-size:19px;font-weight:900;color:#102b35}

#h24-account-modal a{display:block;text-decoration:none}
#h24-account-modal .h24-account-option{margin-top:10px;padding:14px;border:1px solid #e2e8f0;border-radius:15px;color:#102b35}
#h24-account-modal .h24-account-option small{display:block;margin-top:4px;color:#64748b;font-size:11px}
header [data-h24-account]{display:none!important}
body{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important;overflow-x:hidden}
@media(min-width:900px){#h24-bottom-nav{bottom:18px}#h24-menu-toggle{top:18px;left:20px}body{padding-bottom:100px!important}}
</style>
<button id="h24-menu-toggle" type="button" aria-label="باز کردن منو" aria-expanded="false">${icon("menu")}</button>
<nav id="h24-bottom-nav" aria-label="ناوبری اصلی">
<a href="${BASE}" data-page="home">${icon("home")}<span>خانه</span></a>
<a href="${BASE}services.html" data-page="services">${icon("grid")}<span>خدمات</span></a>
<a href="${BASE}centers.html" data-page="centers">${icon("store")}<span>مراکز</span></a>
<a href="${BASE}alerts.html" data-page="alerts">${icon("bell")}<span>اطلاع‌رسانی</span></a>
<button id="h24-avatar-toggle" type="button" aria-label="ورود و عضویت">${icon("user")}<span>حساب کاربری</span></button>
</nav>
<div id="h24-menu-overlay"><aside id="h24-menu-panel" dir="rtl">
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:22px"><div><div style="font-size:10px;font-weight:900;color:#0f766e;letter-spacing:1px">HORANET24</div><div style="font-size:19px;font-weight:900;color:#102b35;margin-top:4px">منوی حورانت۲۴</div></div><button id="h24-menu-close" type="button" aria-label="بستن منو" style="border:0;background:#f1f5f9;border-radius:12px;width:38px;height:38px;color:#475569;display:grid;place-items:center">${icon("close")}</button></div>
<nav style="display:grid;gap:4px">
<a class="h24-menu-link" href="${BASE}">${icon("home")}خانه</a>
<a class="h24-menu-link" href="${BASE}services.html">${icon("grid")}دسته‌بندی خدمات</a>
<a class="h24-menu-link" href="${BASE}centers.html">${icon("store")}یافتن خدمت و مراکز همکار</a>\n<a class="h24-menu-link" href="${BASE}orders.html">${icon("clipboard")}پیگیری سفارش‌ها</a>\n<a class="h24-menu-link" href="${BASE}services/online-cafenet.html">${icon("grid")}کافی‌نت آنلاین</a>\n<a class="h24-menu-link" href="${BASE}services/administrative-services.html">${icon("grid")}خدمات اداری</a>\n<a class="h24-menu-link" href="${BASE}services/vehicle-services.html">${icon("grid")}خدمات خودرو</a>\n<a class="h24-menu-link" href="${BASE}services/insurance-services.html">${icon("grid")}بیمه</a>\n<a class="h24-menu-link" href="${BASE}services/business-services.html">${icon("grid")}خدمات کسب‌وکار</a>\n<a class="h24-menu-link" href="${BASE}services/tax-return.html">${icon("grid")}خدمات مالیاتی</a>\n<a class="h24-menu-link" href="${BASE}prime.html">${icon("grid")}خدمات ویژه حورانت</a>
<a class="h24-menu-link" href="${BASE}alerts.html">${icon("bell")}سامانه اطلاع‌رسانی</a>
<a class="h24-menu-link" href="${BASE}about.html">${icon("info")}درباره حورانت</a>
<a class="h24-menu-link" href="${BASE}founder.html">${icon("users")}معرفی مدیرعامل</a>
<button class="h24-menu-link" id="h24-support-link" type="button" style="border:0;background:transparent;text-align:right;cursor:pointer">${icon("headset")}راهنمایی و پشتیبانی</button>
<a class="h24-menu-link" href="${BASE}join-centers.html">${icon("store")}عضویت مرکز همکار</a>
</nav><div style="margin-top:22px;padding:14px;border-radius:16px;background:#f0fdfa;color:#0f766e;font-size:11px;line-height:2">برای راهنمایی درباره خدمات، از دستیار حورانت کمک بگیر.</div>
</aside></div>
<div id="h24-account-modal"><section dir="rtl" class="h24-account-panel"><div class="h24-account-head"><div class="h24-account-brand"><img src="${BASE}assets/horanet-mark.svg" alt=""><div><span>HORANET24 ACCOUNT</span><h2>ورود یا عضویت</h2></div></div><button type="button" id="h24-account-close" aria-label="بستن">×</button></div><p class="h24-account-intro">برای شروع، نوع حساب خود را انتخاب کنید.</p><a class="h24-account-option h24-customer-option" href="${BASE}login.html?type=customer"><span class="h24-account-icon">${icon("user")}</span><span class="h24-account-copy"><b>ورود کاربران</b><small>ثبت درخواست، سفارش و پیگیری خدمات</small></span><span class="h24-account-arrow">←</span></a><a class="h24-account-option h24-center-option" href="${BASE}login.html?next=provider.html&type=center"><span class="h24-account-icon">${icon("store")}</span><span class="h24-account-copy"><b>ورود مراکز همکار</b><small>ورود به پنل مرکز یا درخواست همکاری</small></span><span class="h24-account-arrow">←</span></a><div class="h24-account-signup"><span>هنوز حساب کاربری ندارید؟</span><a href="${BASE}register.html">ساخت حساب جدید</a></div></section></div>`;
document.body.appendChild(root);
const menu=root.querySelector("#h24-menu-overlay"),toggle=root.querySelector("#h24-menu-toggle"),account=root.querySelector("#h24-account-modal");
const closeMenu=()=>{menu.classList.remove("open");toggle.setAttribute("aria-expanded","false")};
toggle.addEventListener("click",()=>{menu.classList.add("open");toggle.setAttribute("aria-expanded","true")});
root.querySelector("#h24-menu-close").addEventListener("click",closeMenu);
menu.addEventListener("click",e=>{if(e.target===menu)closeMenu()});
menu.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));
const closeAccount=()=>account.classList.remove("open");
root.querySelector("#h24-avatar-toggle").addEventListener("click",()=>account.classList.add("open"));
root.querySelector("#h24-account-close").addEventListener("click",closeAccount);
account.addEventListener("click",e=>{if(e.target===account)closeAccount()});
function openAssistant(message){if(window.openHoranetAssistant){window.openHoranetAssistant(message);return;}const script=document.createElement("script");script.src=BASE+"assistant-chat.js";script.onload=()=>window.openHoranetAssistant?.(message);document.body.appendChild(script)}
root.querySelector("#h24-support-link").addEventListener("click",()=>{closeMenu();openAssistant("برای دریافت راهنمایی از حورانت، موضوع درخواستت را بنویس.")});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();closeAccount()}});

const privatePage=/admin|provider|media|orders/.test(location.pathname);
if(!privatePage&&!document.querySelector("footer")){
 const footer=document.createElement("footer");footer.id="h24-site-footer";footer.dir="rtl";
 footer.innerHTML=`<style>#h24-site-footer{margin-top:48px;padding:30px 18px 100px;background:#102b35;color:#e2e8f0}#h24-site-footer .h24-foot-inner{width:min(1120px,100%);margin:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}#h24-site-footer h3{margin:0 0 10px;color:#fff;font-size:13px;font-weight:900}#h24-site-footer a{display:block;padding:5px 0;color:#cbd5e1;text-decoration:none;font-size:11px}#h24-site-footer a:hover{color:#5eead4}#h24-site-footer .h24-foot-brand{font-size:19px;font-weight:900;color:#fff}#h24-site-footer .h24-foot-copy{grid-column:1/-1;border-top:1px solid #ffffff20;padding-top:14px;color:#94a3b8;font-size:10px}@media(max-width:640px){#h24-site-footer .h24-foot-inner{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}</style><div class="h24-foot-inner"><div><div class="h24-foot-brand">حورانت۲۴</div><p style="font-size:11px;line-height:2;color:#cbd5e1">هر کاری داری، اول از حورانت بپرس.</p></div><div><h3>دسترسی سریع</h3><a href="${BASE}">صفحه اصلی</a><a href="${BASE}services.html">همه خدمات</a><a href="${BASE}centers.html">جست‌وجوی مراکز همکار</a><a href="${BASE}orders.html">پیگیری سفارش</a><a href="${BASE}alerts.html">اطلاع‌رسانی و اشتراک‌ها</a></div><div><h3>لینک‌های مفید</h3><a href="${BASE}services.html">دسته‌بندی خدمات</a><a href="${BASE}centers.html">جست‌وجوی مراکز همکار</a><a href="${BASE}orders.html">پیگیری سفارش</a><a href="${BASE}alerts.html">سامانه اطلاع‌رسانی</a><a href="${BASE}about.html">درباره حورانت</a><a href="${BASE}founder.html">مدیرعامل و بنیان‌گذار</a><a href="${BASE}join-centers.html">عضویت مراکز همکار</a></div><div><h3>حساب و همکاری</h3><a href="${BASE}login.html">ورود کاربران</a><a href="${BASE}register.html">ثبت‌نام</a><a href="${BASE}join-centers.html">همکاری مراکز</a><a href="${BASE}about.html">درباره حورانت</a><a href="${BASE}founder.html">مدیرعامل و بنیان‌گذار</a></div><div class="h24-foot-copy">© ۱۴۰۵ حورانت۲۴ — تمامی حقوق محفوظ است.</div></div>`;
 document.body.appendChild(footer);
}

const path=location.pathname;
const active=path.endsWith("centers.html")?"centers":(path.endsWith("alerts.html")?"alerts":(path==="/"||path.endsWith("index.html")?"home":""));
if(active)root.querySelector('[data-page="'+active+'"]')?.classList.add("active");
})();