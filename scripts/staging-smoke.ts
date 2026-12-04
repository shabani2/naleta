export {};

async function main() {
  const raw = process.argv[2]; if (!raw) throw new Error("URL requise.");
  const base = new URL(raw);
  if (base.protocol !== "https:" || !base.hostname.endsWith(".vercel.app")) throw new Error("Déploiement Vercel attendu.");
  const headers: Record<string, string> = {};
  if (process.env["VERCEL_AUTOMATION_BYPASS_SECRET"]) headers["x-vercel-protection-bypass"] = process.env["VERCEL_AUTOMATION_BYPASS_SECRET"];
  for (const [route, status] of [["/api/health",200],["/recherche",200],["/histoires/staging-absent",404],["/admin",307],["/robots.txt",200]] as const) {
    const response = await fetch(new URL(route,base), { headers, redirect:"manual", signal:AbortSignal.timeout(30000) });
    if (response.status !== status || !response.headers.get("x-robots-tag")?.includes("noindex")) throw new Error(`Échec de la route ${route}.`);
    if (route === "/robots.txt" && !(await response.text()).includes("Disallow: /")) throw new Error("Robots staging incorrect.");
    console.log(`${route} : ${status}`);
  }
}
main().catch(() => { console.error("Smoke staging échoué. Le domaine stable ne doit pas être basculé."); process.exitCode=1; });
