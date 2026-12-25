(()=>{"use strict";
const URL="https://iqrgqkluuhbyphtihsls.supabase.co",KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf";
const db=window.supabase.createClient(URL,KEY),root=document.getElementById("providerList"),count=document.getElementById("providerCount"),search=document.getElementById("providerSearch");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let entries=[];
function price(s){if(s.price_mode==="quote"||!s.price_riyal)return "استعلام قیمت";const n=new Intl.NumberFormat("fa-IR").format(Math.round(Number(s.price_riyal)/10));return (s.price_mode==="from"?"از ":"")+n+" تومان";}
function render(){
 const q=(search?.value||"").trim().toLocaleLowerCase("fa");
 const list=entries.filter(x=>!q||[x.service,x.center,x.city,x.province].join(" ").toLocaleLowerCase("fa").includes(q));
 count.textContent=list.length.toLocaleString("fa-IR")+" خدمت";
 if(!list.length){root.innerHTML='<div class="rounded-xl border border-dashed border-h24-border bg-white p-6 text-center text-xs leading-7 text-h24-muted">موردی با این جست‌وجو پیدا نشد. عبارت دیگری را امتحان کنید.</div>';return;}
 root.innerHTML=list.map(x=>'<a class="provider-result" href="../center.html?slug='+encodeURIComponent(x.slug)+'"><div class="provider-result-main"><div class="provider-result-title">'+esc(x.service)+'</div><div class="provider-result-meta">'+esc(x.center)+' · '+esc(x.city)+(x.province?'، '+esc(x.province):'')+'</div>'+(x.note?'<div class="provider-result-services">'+esc(x.note)+'</div>':'')+'<div class="provider-result-action">جزئیات و ثبت درخواست در مرکز ←</div></div><div class="provider-result-price">'+esc(x.price)+'</div></a>').join("");
}
async function init(){
 const [catRes,providerRes]=await Promise.all([
  db.from("service_categories").select("id,slug").eq("is_active",true),
  db.from("providers").select("id,slug,display_name,city,province,provider_services!inner(id,service_id,price_mode,price_riyal,price_note,services!inner(title,category_id))").eq("verification_status","verified").eq("is_published",true).eq("provider_services.is_active",true).limit(100)
 ]);
 if(providerRes.error){count.textContent="خطا در دریافت فهرست";root.innerHTML='<div class="rounded-xl border border-h24-border bg-white p-5 text-center text-xs text-h24-muted">در حال حاضر دریافت فهرست مراکز ممکن نیست.</div>';return;}
 const cats=catRes.data||[],digital=cats.find(x=>x.slug==="digital");
 (providerRes.data||[]).forEach(p=>(p.provider_services||[]).forEach(s=>{
  if(digital&&s.services?.category_id!==digital.id)return;
  entries.push({slug:p.slug,center:p.display_name,city:p.city,province:p.province,service:s.services?.title||"خدمت",note:s.price_note||"",price:price(s)});
 }));
 entries.sort((a,b)=>a.service.localeCompare(b.service,"fa"));
 if(!entries.length){root.innerHTML='<div class="rounded-xl border border-dashed border-h24-border bg-white p-6 text-center text-xs leading-7 text-h24-muted">هنوز مرکز تأییدشده‌ای خدمات این دسته را در حورانت منتشر نکرده است.</div>';count.textContent="۰ خدمت";return;}
 render();
}
search?.addEventListener("input",render);
init().catch(()=>{count.textContent="خطا";root.innerHTML='<div class="rounded-xl border border-h24-border bg-white p-5 text-center text-xs text-h24-muted">بارگذاری فهرست با مشکل روبه‌رو شد.</div>';});
})();