// Guarda e entrega os dados da rifa (configurações, vendidos e reservados).
// GET  /api/state  -> público, devolve os dados atuais
// POST /api/state  -> só com a senha do admin (cabeçalho x-admin-password), salva os dados
// POST /api/login  -> confere a senha
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const MAX_BYTES = 4_500_000;
const EMPTY = { cfg: {}, sold: [], reserved: [] };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const hash = (s) => createHash("sha256").update(String(s)).digest();
const samePassword = (a, b) => timingSafeEqual(hash(a), hash(b));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function cleanNums(list) {
  if (!Array.isArray(list)) return [];
  const out = new Set();
  for (const n of list) if (Number.isInteger(n) && n >= 0 && n <= 1000) out.add(n);
  return [...out].sort((a, b) => a - b);
}

export default async (req) => {
  const store = getStore({ name: "rifa", consistency: "strong" });
  const path = new URL(req.url).pathname;

  if (req.method === "GET" && path === "/api/state") {
    const data = await store.get("state", { type: "json" });
    return json(data || EMPTY);
  }

  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  const secret = (globalThis.Netlify?.env?.get?.("ADMIN_PASSWORD")) ?? process.env.ADMIN_PASSWORD;
  if (!secret) return json({ error: "Configure a variável ADMIN_PASSWORD no Netlify." }, 500);

  const given = req.headers.get("x-admin-password") || "";
  if (!given || !samePassword(given, secret)) {
    await sleep(700); // dificulta tentativas em sequência
    return json({ error: "Senha incorreta" }, 401);
  }

  if (path === "/api/login") return json({ ok: true });

  const text = await req.text();
  if (text.length > MAX_BYTES) return json({ error: "Dados grandes demais" }, 413);

  let body;
  try { body = JSON.parse(text); } catch { return json({ error: "JSON inválido" }, 400); }
  if (!body || typeof body.cfg !== "object" || Array.isArray(body.cfg)) return json({ error: "Formato inválido" }, 400);

  const sold = cleanNums(body.sold);
  const reserved = cleanNums(body.reserved).filter((n) => !sold.includes(n));
  const state = { cfg: body.cfg, sold, reserved, updatedAt: new Date().toISOString() };

  await store.setJSON("state", state);
  return json({ ok: true, updatedAt: state.updatedAt });
};

export const config = { path: ["/api/state", "/api/login"] };
