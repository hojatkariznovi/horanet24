(()=>{"use strict";
const SUPABASE_URL="https://iqrgqkluuhbyphtihsls.supabase.co",KEY="sb_publishable_jJeR9OBKSiQU4dBnQrGILA_I56-Npbf",
params=new URLSearchParams(location.search),next=params.get("next"),
HOME=(()=>{try{const u=new window.URL(next||"./",location.href);return u.origin===location.origin?u.href:new window.URL("./",location.href).href}catch{return new window.URL("./",location.href).href}})(),
$=id=>document.getElementById(id),db=window.supabase.createClient(SUPABASE_URL,KEY),
area=$("loginFormArea"),state=$("loginState"),message=$("loginMessage");
let phone="",redirecting=false,recoveryMode=params.get("recovery")==="1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const show=(m,bad=true)=>{message.textContent=m;message.className=bad?"login-message":"login-message success";message.hidden=false},
clear=()=>{message.hidden=true;message.textContent=""},
busy=(b,t)=>{b.disabled=true;b.dataset.old=b.textContent;b.textContent=t},
restore=b=>{b.disabled=false;b.textContent=b.dataset.old||"ادامه"};
function renderRecovery(){
 recoveryMode=true;redirecting=false;area.hidden=true;state.hidden=false;
 state.innerHTML='<h3>تعیین رمز عبور جدید</h3><p>رمز تازه‌ای برای حساب خود انتخاب کن.</p><form id="newPasswordForm" class="grid gap-3"><input id="newPassword" type="password" minlength="8" autocomplete="new-password" required class="auth-field" placeholder="رمز جدید؛ حداقل ۸ نویسه"><input id="confirmPassword" type="password" minlength="8" autocomplete="new-password" required class="auth-field" placeholder="تکرار رمز جدید"><button id="saveNewPassword" type="submit" class="rounded-xl bg-teal-700 px-4 py-3 text-xs font-black text-white">ذخیره رمز جدید</button></form>';
 $("newPasswordForm").addEventListener("submit",async e=>{
  e.preventDefault();clear();const p=$("newPassword").value,c=$("confirmPassword").value;
  if(p.length<8){show("رمز عبور باید دست‌کم ۸ نویسه باشد.");return}
  if(p!==c){show("تکرار رمز با رمز جدید یکسان نیست.");return}
  const b=$("saveNewPassword");busy(b,"در حال ذخیره…");
  const {data,error}=await db.auth.updateUser({password:p});restore(b);
  if(error){show("ذخیره رمز انجام نشد: "+error.message);return}
  recoveryMode=false;show("رمز عبور با موفقیت تغییر کرد. اکنون می‌توانی وارد حساب شوی.",false);
  state.innerHTML='<h3>رمز جدید ذخیره شد</h3><p>برای ورود از همان ایمیل مدیریت و مرکز استفاده کن.</p><button id="continueLogin" type="button">ادامه و ورود به حساب</button>';
  $("continueLogin").onclick=()=>{const u=new URL("./login.html",location.href);if(next)u.searchParams.set("next",next);location.replace(u.href)};
 });
}
async function signed(user){
 if(redirecting||recoveryMode)return;redirecting=true;area.hidden=true;state.hidden=false;
 state.innerHTML='<h3>ورود موفق</h3><p>'+esc(user?.phone||user?.email||"حساب کاربری شما")+'<br>در حال انتقال به پنل حساب…</p>';
 try{const {data:owned}=await db.from("providers").select("id").eq("owner_user_id",user.id).limit(1).maybeSingle();if(owned){location.replace(new URL("./provider.html",location.href).href);return}}catch{}
 const centerMode=params.get("type")==="center"||next==="provider.html";if(centerMode){location.replace(new URL("./join-centers.html",location.href).href);return}
 location.replace(HOME);
}
function normalize(v){let n=String(v||"").replace(/[\s()-]/g,"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));if(/^09\d{9}$/.test(n))n="+98"+n.slice(1);else if(/^9\d{9}$/.test(n))n="+98"+n;return n}
function phoneError(e){const raw=String(e?.message||"").toLowerCase();if(/sms provider|provider.*not configured|phone.*disabled|unsupported phone/i.test(raw))return "ارسال پیامک هنوز در تنظیمات احراز هویت Supabase فعال نشده است. از ورود ایمیلی استفاده کن.";if(/rate limit|too many requests/i.test(raw))return "درخواست‌های زیادی ثبت شده است. کمی بعد دوباره تلاش کن.";if(/invalid phone/i.test(raw))return "شماره همراه معتبر نیست. شماره را با ۰۹ وارد کن.";return "ارسال یا تأیید کد انجام نشد. اتصال و شماره را بررسی کن و دوباره تلاش کن."}
async function sendCode(){clear();show("ورود پیامکی هنوز فعال نشده است؛ این روش به‌زودی در دسترس قرار می‌گیرد.");}
async function verify(){clear();const token=$("otp").value.replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));if(!/^\d{6}$/.test(token)){show("کد شش‌رقمی را کامل وارد کن.");return}const b=$("verifySubmit");busy(b,"در حال بررسی کد…");const {data,error}=await db.auth.verifyOtp({phone,token,type:"sms"});restore(b);if(error){show(phoneError(error));return}signed(data.user)}
async function emailLogin(e){e.preventDefault();clear();const email=$("email").value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){show("یک ایمیل معتبر وارد کن.");return}const b=$("emailSubmit");busy(b,"در حال ارسال…");const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:new URL("./login.html",location.href).href}});restore(b);if(error){show("ارسال لینک ورود انجام نشد: "+error.message);return}area.hidden=true;state.hidden=false;state.innerHTML='<h3>درخواست ورود ثبت شد</h3><p>اگر ایمیل در سامانه ثبت شده باشد، لینک ورود برای آن ارسال می‌شود. پوشه هرزنامه را هم بررسی کن.</p>'}
async function passwordLogin(e){e.preventDefault();clear();const identity=$("loginIdentity").value.trim(),password=$("loginPassword").value;if(!password){show("رمز عبور را وارد کن.");return}const credentials=identity.includes("@")?{email:identity,password}:{phone:normalize(identity),password};if(credentials.phone&&!/^\+[1-9]\d{7,14}$/.test(credentials.phone)){show("شماره همراه معتبر نیست.");return}const b=e.currentTarget.querySelector('button[type="submit"]');busy(b,"در حال ورود…");const {data,error}=await db.auth.signInWithPassword(credentials);restore(b);if(error){show("ورود انجام نشد: "+error.message);return}await signed(data.user)}
async function resetPasswordRequest(){
 clear();const email=($("loginIdentity").value.trim().includes("@")?$("loginIdentity").value.trim():$("email")?.value.trim())||"";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){show("ابتدا ایمیل حساب خود را در کادر «ایمیل یا شماره همراه» وارد کن.");$("loginIdentity").focus();return}
 const b=$("forgotPassword");busy(b,"در حال ارسال درخواست…");
 const redirect=new URL("./login.html?recovery=1",location.href);
 const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});restore(b);
 if(error){show("درخواست بازیابی ارسال نشد: "+error.message);return}
 show("درخواست بازیابی ثبت شد. اگر تنظیمات ارسال ایمیل درست باشد، لینک تغییر رمز به "+email+" ارسال می‌شود. پوشه هرزنامه را هم بررسی کن.",false);
}
async function init(){
 if(recoveryMode){renderRecovery()}
 const authError=params.get("error_description")||params.get("error");
 if(authError){show("بازگشت از سرویس ورود ناموفق بود: "+authError);history.replaceState({},document.title,location.pathname+location.search.replace(/([?&])error(_description)?=[^&]*/g,"").replace(/^\\?&/,"?").replace(/[?&]$/,""))}
 $("phoneForm").addEventListener("submit",e=>{e.preventDefault();sendCode()});$("verifySubmit").addEventListener("click",verify);$("resendCode").addEventListener("click",sendCode);
 $("emailForm").addEventListener("submit",emailLogin);$("passwordForm")?.addEventListener("submit",passwordLogin);
 $("forgotPassword")?.addEventListener("click",resetPasswordRequest);
 $("googleLogin")?.addEventListener("click",async e=>{const b=e.currentTarget;clear();busy(b,"در حال انتقال به گوگل…");try{const {data,error}=await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:new URL("./login.html"+location.search,location.origin).href,queryParams:{prompt:"select_account"}}});if(error){restore(b);show("ورود گوگل انجام نشد: "+error.message);return}if(!data?.url){restore(b);show("نشانی ورود گوگل دریافت نشد. تنظیمات ارائه‌دهنده گوگل در Supabase را بررسی کن.");return}location.assign(data.url)}catch(err){restore(b);show("ارتباط با سرویس ورود گوگل برقرار نشد: "+(err?.message||"خطای نامشخص"))}});
 db.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){renderRecovery();return}if(session&&event==="SIGNED_IN"&&!recoveryMode)signed(session.user)});
 const {data,error}=await db.auth.getSession();if(error)console.warn("Auth session check:",error.message);
 if(recoveryMode){if(!data?.session)show("نشست بازیابی رمز پیدا نشد. لینک ایمیل ممکن است منقضی یا قبلاً استفاده شده باشد؛ دوباره درخواست بازیابی بده.");return}
 if(data?.session)signed(data.session.user);
}
init().catch(err=>show("بارگذاری صفحه ورود با مشکل روبه‌رو شد: "+(err?.message||"خطای نامشخص")));
})();