// Cloudflare Worker: recibe el formulario y lo manda a Telegram.
// El token NUNCA está en la web: vive como secreto del Worker.
// Variables (Settings > Variables and Secrets):
//   TELEGRAM_TOKEN (Secret) · TELEGRAM_CHAT_ID · ALLOWED_ORIGINS (ej: https://tudominio.com,https://www.tudominio.com)
const esc = s => String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const ok = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).includes(origin);
    const cors = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
    if (!ok) return new Response("Forbidden", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    let b; try { b = await req.json(); } catch { return new Response("Bad request", { status: 400, headers: cors }); }
    const tel = String(b.tel || ""); const dg = tel.replace(/\D/g, "");
    if (!/^\+\d{9,15}$/.test(tel)) return new Response("Bad phone", { status: 400, headers: cors });
    const text = `📞 <b>Nuevo contacto myCRM</b>\nWhatsApp: <a href="https://wa.me/${dg}">${esc(tel)}</a>\nNombre: ${esc(String(b.nom || "—").slice(0, 60))}\nNegocio: ${esc(String(b.tipo || "—").slice(0, 40))}`;
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: "HTML", disable_web_page_preview: true })
    });
    return new Response(r.ok ? "ok" : "error", { status: r.ok ? 200 : 502, headers: cors });
  }
};
