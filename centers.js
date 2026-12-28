(()=>{"use strict";
const SUPABASE_URL="https://iqrgqkluuhbyphtihsls.supabase.co",SUPABASE_KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const root=document.getElementById("directory"),status=document.getElementById("directoryStatus"),service=document.getElementById("serviceFilter"),province=document.getElementById("provinceFilter"),city=document.getElementById("cityFilter"),delivery=document.getElementById("deliveryFilter"),category=document.getElementById("categoryFilter"),priceFilter=document.getElementById("priceFilter"),panel=document.getElementById("filterPanel"),count=document.getElementById("filterCount"),clear=document.getElementById("clearFilters"),sort=document.getElementById("sortOffers");
let providers=[],serviceCategories=[],serviceCatalog=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>Number(v/10).toLocaleString("fa-IR")+" تومان";
const unique=arr=>[...new Set(arr.filter(v=>typeof v==="string"&&v.trim()).map(v=>v.trim()))].sort((a,b)=>a.localeCompare(b,"fa"));
function matchingOffers(p){return (p.provider_services||[]).filter(o=>(!service.value||o.service_id===service.value)&&(!category.value||o.category_id===category.value)&&(!delivery.value||o.delivery_mode===delivery.value)&&(!priceFilter?.value||(priceFilter.value==="fixed"?(o.price_mode==="fixed"&&!!o.price_riyal):(o.price_mode!=="fixed"||!o.price_riyal))));}
function deliveryLabel(list){const modes=[...new Set(list.map(x=>x.delivery_mode).filter(Boolean))];if(modes.includes("both")||(modes.includes("in_person")&&modes.includes("online")))return "حضوری و آنلاین";if(modes.includes("in_person"))return "حضوری";if(modes.includes("online"))return "آنلاین";return "شیوه ارائه ثبت نشده";}
function render(){
 const vip=document.getElementById("h24VipOffer"),selected=service.options[service.selectedIndex],active=Number(!!province.value)+Number(!!city.value)+Number(!!delivery.value)+Number(!!service.value)+Number(!!category.value)+Number(!!priceFilter?.value),pr=province.value,q=city.value;
 count.textContent=active?active.toLocaleString("fa-IR")+" فیلتر فعال":"همه مراکز";clear.classList.toggle("hidden",!active);
 if(vip){if(service.value){vip.classList.remove("hidden");vip.innerHTML='<section class="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-gradient-to-l from-amber-50 to-white px-3 py-2.5"><div class="flex min-w-0 items-center gap-2"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-xs font-black text-amber-800">VIP</span><div class="min-w-0"><b class="block text-xs font-black text-slate-900">پیگیری ویژه حورانت</b><p class="mt-0.5 truncate text-[10px] text-slate-500">برای '+esc(selected?.textContent||"خدمت انتخابی")+'؛ تعرفه پیش از تأیید اعلام می‌شود.</p></div></div><button id="h24VipStart" type="button" class="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-[10px] font-black text-white">درخواست VIP</button></section>';document.getElementById("h24VipStart")?.addEventListener("click",()=>window.h24OpenAssistant?.("برای خدمت «"+(selected?.textContent||"خدمت انتخابی")+"» درخواست پیگیری ویژه VIP دارم. لطفاً مراحل و تعرفه را توضیح بده."));}else{vip.classList.add("hidden");vip.innerHTML="";}}
 const title=document.getElementById("pageServiceTitle"),intro=document.getElementById("pageServiceIntro");
 if(title)title.textContent="مراکز همکار حورانت";
 if(intro)intro.textContent=service.value?"فقط مراکزی نمایش داده می‌شوند که خدمت «"+(selected?.textContent||"انتخاب‌شده")+"» را ارائه می‌کنند. مرکز مناسب را انتخاب کن.":"استان، شهر، شیوه ارائه یا خدمت موردنیازت را فیلتر کن و سپس مرکز مناسب را انتخاب کن.";
 let list=providers.map(p=>({provider:p,offers:matchingOffers(p)})).filter(x=>x.offers.length&&(!pr||x.provider.province===pr)&&(!q||x.provider.city===q));
 const minPrice=x=>Math.min(...x.offers.map(o=>o.price_riyal||Number.MAX_SAFE_INTEGER));
 const discount=x=>Math.max(0,...x.offers.map(o=>o.original_price_riyal&&o.price_riyal&&o.original_price_riyal>o.price_riyal?1-o.price_riyal/o.original_price_riyal:0));
 if(sort?.value==="discount")list.sort((a,b)=>discount(b)-discount(a));
 else if(sort?.value==="low")list.sort((a,b)=>minPrice(a)-minPrice(b));
 else if(sort?.value==="high")list.sort((a,b)=>minPrice(b)-minPrice(a));
 else list.sort((a,b)=>(a.provider.display_name||"").localeCompare(b.provider.display_name||"","fa"));
 status.textContent=list.length.toLocaleString("fa-IR")+" مرکز تأییدشده";
 if(!list.length){root.innerHTML='<div class="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center"><i data-lucide="store" class="mx-auto h-8 w-8 text-slate-300"></i><p class="mt-3 text-sm font-black text-slate-700">مرکزی با این شرایط پیدا نشد</p><p class="mt-1 text-xs leading-6 text-slate-500">فیلترها را تغییر بده یا خدمت و شهر دیگری را انتخاب کن.</p><a href="./join-centers.html" class="mt-3 inline-flex text-xs font-black text-teal-700">عضویت مراکز ارائه‌دهنده ←</a></div>';window.lucide?.createIcons?.();return;}
 root.innerHTML=list.map(({provider:p,offers})=>{const logo=p.logo_url||p.cover_url,selectedSlug=serviceCatalog.find(x=>x.id===service.value)?.slug;return '<article class="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-teal-300 hover:shadow-lg"><div class="p-4 sm:p-5"><div class="flex items-start gap-3"><div class="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 text-teal-800">'+(logo?'<img src="'+esc(logo)+'" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover">':'<i data-lucide="store" class="h-6 w-6"></i>')+'</div><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><h2 class="text-sm font-black text-slate-900">'+esc(p.display_name||"مرکز همکار")+'</h2><span class="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">تأییدشده</span></div><p class="mt-1 text-[11px] text-slate-500">'+esc([p.city,p.province].filter(Boolean).join("، ")||"موقعیت ثبت نشده")+'</p><span class="mt-2 inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-600">'+deliveryLabel(offers)+'</span></div></div><p class="mt-4 text-[11px] leading-6 text-slate-500">'+esc(p.description||"اطلاعات مرکز و خدمات قابل ارائه را مشاهده کن و درخواستت را برای همین مرکز ثبت کن.")+'</p><div class="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3"><span class="text-[10px] text-slate-400">مرکز ارائه‌دهنده شرایط انتخاب‌شده</span><a href="./center.html?slug='+encodeURIComponent(p.slug)+(selectedSlug?'&service='+encodeURIComponent(selectedSlug):"") + '" class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-[10px] font-black text-white transition hover:bg-teal-800">مشاهده مرکز و انتخاب خدمت <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i></a></div></div></article>';}).join("");
 window.lucide?.createIcons?.();
}
async function init(){
 const [{data:s,error:se},{data:cats},{data:p,error}]=await Promise.all([
  db.from("services").select("id,title,slug,summary,cover_image,category_id").eq("is_active",true).order("sort_order"),
  db.from("service_categories").select("id,title,slug").eq("is_active",true).order("sort_order"),
  db.from("providers").select("id,slug,display_name,description,city,province,logo_url,cover_url,provider_services!inner(id,service_id,delivery_mode,price_mode,price_riyal,original_price_riyal,price_note,service_description,services(title,summary,category_id))").eq("verification_status","verified").eq("is_published",true).eq("provider_services.is_active",true).limit(100)
 ]);
 serviceCatalog=s||[];if(!se)(s||[]).forEach(x=>{const o=document.createElement("option");o.value=x.id;o.textContent=x.title;service.appendChild(o);});
 serviceCategories=cats||[];serviceCategories.forEach(x=>{const o=document.createElement("option");o.value=x.id;o.textContent=x.title;category.appendChild(o);});
 if(error){status.textContent="دریافت فهرست مراکز با مشکل روبه‌رو شد.";return;}
 const serviceMap=Object.fromEntries(serviceCatalog.map(x=>[x.id,x])),catMap=Object.fromEntries(serviceCategories.map(x=>[x.id,x]));
 providers=(p||[]).map(provider=>({...provider,provider_services:(provider.provider_services||[]).map(ps=>{const svc=serviceMap[ps.service_id]||ps.services||{};return {...ps,category_id:svc.category_id||ps.services?.category_id||null};})}));
 const provinces=unique(providers.map(p=>p.province));
 provinces.forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;province.appendChild(o);});
 function fillCities(selected=""){const current=province.value,available=unique(providers.filter(p=>!current||p.province===current).map(p=>p.city));city.innerHTML='<option value="">همه شهرها</option>'+available.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");if(available.includes(selected))city.value=selected;}
 fillCities();
 province.addEventListener("change",()=>{fillCities();render();});
 const params=new URLSearchParams(location.search),wanted=params.get("service");if(wanted){const found=serviceCatalog.find(x=>x.slug===wanted);if(found)service.value=found.id;}
 const pr=params.get("province");if(pr&&provinces.includes(pr))province.value=pr;
 const wantedCity=params.get("city");fillCities(wantedCity||"");if(wantedCity&&[...city.options].some(o=>o.value===wantedCity))city.value=wantedCity;
 const cat=params.get("category");if(cat){const found=serviceCategories.find(x=>x.slug===cat);if(found)category.value=found.id;}
 render();
}
document.getElementById("applyFilters").addEventListener("click",()=>{render();panel.open=false;});
clear.addEventListener("click",()=>{service.value="";category.value="";province.value="";fillCityReset();if(delivery)delivery.value="";if(priceFilter)priceFilter.value="";if(sort)sort.value="recommended";history.replaceState(null,"",location.pathname);render();panel.open=false;});
function fillCityReset(){city.innerHTML='<option value="">همه شهرها</option>';unique(providers.map(p=>p.city)).forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;city.appendChild(o);});}
city.addEventListener("change",render);service.addEventListener("change",render);delivery?.addEventListener("change",render);category.addEventListener("change",render);priceFilter?.addEventListener("change",render);sort?.addEventListener("change",render);
init().catch(err=>{console.error("Centers directory:",err);status.textContent="بارگذاری فهرست مراکز با خطا روبه‌رو شد.";});
})();