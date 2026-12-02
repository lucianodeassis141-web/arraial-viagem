// Guarda as escolhas de cada pessoa (Quero / Talvez / Não + comentário) no KV "arraial-votos".
// GET  /api/votos  -> { pessoas: { "Nome": { votos, notas, quando } } }
// POST /api/votos  -> { nome, votos, notas }  grava/atualiza a pessoa
const VALIDOS = new Set(["sim", "talvez", "nao"]);
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function ler(env) {
  return (await env.VOTOS.get("todos", "json")) || { pessoas: {} };
}

export async function onRequestGet({ env }) {
  return json(await ler(env));
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ erro: "corpo inválido" }, 400); }
  const nome = String(b.nome || "").trim().slice(0, 40);
  if (!nome) return json({ erro: "falta o nome" }, 400);
  const votos = {}, notas = {};
  for (const [k, v] of Object.entries(b.votos || {}).slice(0, 60)) {
    if (/^[a-z0-9]{1,30}$/.test(k) && VALIDOS.has(v)) votos[k] = v;
  }
  for (const [k, v] of Object.entries(b.notas || {}).slice(0, 60)) {
    const t = String(v || "").trim().slice(0, 500);
    if (/^[a-z0-9]{1,30}$/.test(k) && t) notas[k] = t;
  }
  const todos = await ler(env);
  if (!todos.pessoas[nome] && Object.keys(todos.pessoas).length >= 20) return json({ erro: "limite de pessoas" }, 429);
  todos.pessoas[nome] = { votos, notas, quando: new Date().toISOString() };
  await env.VOTOS.put("todos", JSON.stringify(todos));
  return json(todos);
}
