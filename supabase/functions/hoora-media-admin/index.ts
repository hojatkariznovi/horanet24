import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const allowedOrigins = new Set([
  "https://horanet24.ir",
  "https://www.horanet24.ir",
  "https://hoora-media.vercel.app",
  "http://localhost:3000",
  "http://127.0.0.1:5500",
]);

function response(body: unknown, status = 200, origin = "") {
  const corsOrigin = allowedOrigins.has(origin) ? origin : "https://horanet24.ir";
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return response({ ok: true }, 200, origin);
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, origin);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return response({ error: "Authentication required" }, 401, origin);

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) return response({ error: "Invalid session" }, 401, origin);

    const { data: adminRow, error: adminError } = await supabase
      .schema("public")
      .from("site_admins")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (adminError || !adminRow) return response({ error: "Admin access required" }, 403, origin);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");
    const media = supabase.schema("hoora_media");

    if (action === "overview") {
      const [news, content, members, coupons] = await Promise.all([
        media.from("news_items").select("id", { count: "exact", head: true }),
        media.from("content_items").select("id", { count: "exact", head: true }),
        media.from("telegram_members").select("id", { count: "exact", head: true }),
        media.from("coupons").select("id", { count: "exact", head: true }),
      ]);
      return response({
        news_count: news.count ?? 0,
        content_count: content.count ?? 0,
        member_count: members.count ?? 0,
        coupon_count: coupons.count ?? 0,
      }, 200, origin);
    }

    if (action === "list_news") {
      const { data, error } = await media.from("news_items").select("*")
        .order("detected_at", { ascending: false }).limit(100);
      if (error) throw error;
      return response({ items: data || [] }, 200, origin);
    }

    if (action === "create_news") {
      const title = String(body.title || "").trim().slice(0, 250);
      const summary = String(body.summary || "").trim().slice(0, 3000);
      const category = String(body.category || "");
      const allowedCategories = ["loans", "jobs", "government", "agri", "business", "vehicle", "education", "support"];
      const sourceUrl = body.source_url ? String(body.source_url).trim().slice(0, 1500) : null;
      if (!title || !allowedCategories.includes(category)) {
        return response({ error: "عنوان و حوزه اطلاع‌رسانی معتبر الزامی است." }, 400, origin);
      }
      if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) {
        return response({ error: "پیوند منبع باید با https شروع شود." }, 400, origin);
      }
      const publishedAt = body.source_published_at ? new Date(String(body.source_published_at)) : null;
      if (publishedAt && !Number.isFinite(publishedAt.getTime())) {
        return response({ error: "زمان انتشار منبع معتبر نیست." }, 400, origin);
      }
      const { data, error } = await media.from("news_items").insert({
        title, summary: summary || null, category, source_url: sourceUrl,
        source_published_at: publishedAt ? publishedAt.toISOString() : null,
        status: "needs_review", official_confirmation: false,
        evidence: sourceUrl ? [{ type: "manual_source", url: sourceUrl }] : [],
      }).select().single();
      if (error) throw error;
      return response({ item: data }, 201, origin);
    }

    if (action === "review_news") {
      const id = String(body.id || "");
      const status = String(body.status || "");
      if (!id || !["verified", "rejected", "needs_review"].includes(status)) {
        return response({ error: "Invalid review request" }, 400, origin);
      }
      const { data, error } = await media.from("news_items").update({
        status, review_note: String(body.note || "").slice(0, 2000), reviewed_at: new Date().toISOString(),
      }).eq("id", id).select().single();
      if (error) throw error;
      return response({ item: data }, 200, origin);
    }

    if (action === "list_content") {
      const { data, error } = await media.from("content_items").select("*")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return response({ items: data || [] }, 200, origin);
    }

    if (action === "save_content") {
      const allowedChannels = ["instagram", "telegram_public", "telegram_vip"];
      const allowedFormats = ["reel", "story", "carousel", "post", "text", "video"];
      const allowedPillars = ["news", "humor", "education", "service_promotion", "vip", "campaign"];
      const payload = {
        channel: String(body.channel || ""),
        format: String(body.format || ""),
        content_pillar: String(body.content_pillar || ""),
        title: String(body.title || "").slice(0, 250),
        caption: String(body.caption || ""),
        script: String(body.script || ""),
        hashtags: Array.isArray(body.hashtags) ? body.hashtags.map((x: unknown) => String(x).slice(0, 80)).slice(0, 30) : [],
        status: "pending_approval",
      };
      if (!payload.title || !allowedChannels.includes(payload.channel) ||
          !allowedFormats.includes(payload.format) || !allowedPillars.includes(payload.content_pillar)) {
        return response({ error: "Invalid content fields" }, 400, origin);
      }
      const query = body.id
        ? media.from("content_items").update(payload).eq("id", String(body.id))
        : media.from("content_items").insert(payload);
      const { data, error } = await query.select().single();
      if (error) throw error;
      return response({ item: data }, 200, origin);
    }

    if (action === "approve_content") {
      const id = String(body.id || "");
      if (!id) return response({ error: "Content ID required" }, 400, origin);
      const { data, error } = await media.from("content_items").update({
        status: "approved", approved_at: new Date().toISOString(), approved_by: authData.user.email || authData.user.id,
      }).eq("id", id).eq("status", "pending_approval").select().single();
      if (error) throw error;
      return response({ item: data }, 200, origin);
    }

    if (action === "list_members") {
      const { data, error } = await media.from("telegram_members").select("id,telegram_user_id,username,display_name,joined_public_at,joined_vip_at,is_blocked,created_at")
        .order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return response({ items: data || [] }, 200, origin);
    }

    if (action === "list_coupons") {
      const { data, error } = await media.from("coupons").select("*")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return response({ items: data || [] }, 200, origin);
    }

    if (action === "create_coupon") {
      const code = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 40);
      const title = String(body.title || "").trim().slice(0, 200);
      const type = String(body.discount_type || "");
      if (!code || !title || !["fixed", "percent", "gift", "priority"].includes(type)) {
        return response({ error: "Invalid coupon fields" }, 400, origin);
      }
      const { data, error } = await media.from("coupons").insert({
        code, title, description: String(body.description || "").slice(0, 1000),
        discount_type: type, discount_value: body.discount_value ?? null,
        max_redemptions: body.max_redemptions ?? null, max_per_member: Math.max(1, Number(body.max_per_member || 1)),
        starts_at: body.starts_at || new Date().toISOString(), ends_at: body.ends_at || null,
        is_active: false,
      }).select().single();
      if (error) throw error;
      return response({ item: data }, 200, origin);
    }

    if (action === "toggle_coupon") {
      const id = String(body.id || "");
      if (!id) return response({ error: "Coupon ID required" }, 400, origin);
      const { data, error } = await media.from("coupons").update({ is_active: Boolean(body.is_active) })
        .eq("id", id).select().single();
      if (error) throw error;
      return response({ item: data }, 200, origin);
    }

    return response({ error: "Unknown action" }, 400, origin);
  } catch (error) {
    console.error("hoora-media-admin:", error);
    return response({ error: "Internal operation failed" }, 500, origin);
  }
});