(()=>{"use strict";
const URL="https://iqrgqkluuhbyphtihsls.supabase.co",KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf";
const db=window.supabase?.createClient?.(URL,KEY),root=document.getElementById("providerList");
if(!db||!root)return;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let providers=[],categories=[],activeCategory=null;
function render(list){if(!list.length){root.innerHTML='<div class="panel empty">هنوز مرکز تأییدشده‌ای در این فهرست منتشر نشده است.<br><a class="muted-link" href="./provider.html">درخواست معرفی مرکز</a></div>';return;}
root.innerHTML=list.map(p=>'<a class="feature" href="./center.html?slug='+encodeURIComponent(p.slug)+'"><span class="feature-icon">◎</span><b>'+esc(p.display_name)+'</b><p>'+esc(p.city)+' · '+(p.provider_services||[]).length+' خدمت فعال</p><p>'+esc((p.provider_services||[]).slice(0,3).map(x=>x.services?.title||"").filter(Boolean).join("، "))+'</p></a>').join("");}
function apply(){const q=(document.getElementById("serviceSearch")?.value||"").trim().toLocaleLowerCase("fa");let list=providers;
if(activeCategory){const ids=new Set([activeCategory,...categories.filter(c=>c.parent_id===activeCategory).map(c=>c.id)]);list=list.filter(p=>(p.provider_services||[]).some(x=>ids.has(x.services?.category_id)));}
if(q)list=list.filter(p=>(p.display_name+" "+p.city+" "+(p.provider_services||[]).map(x=>x.services?.title||"").join(" ")).toLocaleLowerCase("fa").includes(q));
render(list);}
async function init(){const [p,c]=await Promise.all([
db.from("providers").select("id,slug,display_name,city,province,address,provider_services!inner(id,service_id,price_mode,price_riyal,services(title,category_id))").eq("verification_status","verified").eq("is_published",true).eq("provider_services.is_active",true).limit(30),
db.from("service_categories").select("id,parent_id").eq("is_active",true)
]);
if(!p.error)providers=p.data||[];if(!c.error)categories=c.data||[];render(providers);
document.getElementById("searchButton")?.addEventListener("click",()=>{apply();document.getElementById("centers")?.scrollIntoView({behavior:"smooth"});});
document.getElementById("serviceSearch")?.addEventListener("keydown",e=>{if(e.key==="Enter"){apply();document.getElementById("centers")?.scrollIntoView({behavior:"smooth"});}});
document.getElementById("categoryGrid")?.addEventListener("click",e=>{const b=e.target.closest("[data-category-id]");if(!b)return;activeCategory=b.dataset.categoryId;apply();});
}
init().catch(()=>{root.innerHTML='<div class="panel empty">در حال حاضر دریافت فهرست مراکز ممکن نیست.</div>';});
})();