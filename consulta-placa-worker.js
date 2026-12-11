// Cloudflare Worker (grátis): consulta modelo e ano pela placa.
// 1) Crie um Worker em dash.cloudflare.com e cole este código.
// 2) Opcional e mais estável: crie um token em wdapi2.com.br e salve como variável WDAPI_TOKEN.
// 3) No index.html, preencha: var PLACA_API="https://SEU-WORKER.workers.dev/?placa=";
export default {
  async fetch(req, env) {
    const h = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" };
    const p = (new URL(req.url).searchParams.get("placa") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(p)) return new Response('{"erro":"placa"}', { status: 400, headers: h });
    const out = (marca, modelo, ano) => new Response(JSON.stringify({ marca, modelo, ano }), { headers: h });
    try {
      if (env.WDAPI_TOKEN) {
        const j = await (await fetch(`https://wdapi2.com.br/consulta/${p}/${env.WDAPI_TOKEN}`)).json();
        if (j.MODELO) return out(j.MARCA, j.MODELO, j.anoModelo || j.ano);
      }
      const t = await (await fetch(`https://buscaplacas.com.br/placa/${p}`, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
      const g = (k) => (t.match(new RegExp(k + "[^<]*</[^>]+>\\s*<[^>]+>\\s*([^<]+)", "i")) || [])[1]?.trim() || "";
      const modelo = g("Modelo"), ano = g("Ano Modelo") || g("Ano");
      if (modelo) return out(g("Marca"), modelo, ano);
    } catch (e) {}
    return new Response('{"erro":"nao_encontrado"}', { status: 404, headers: h });
  }
};
