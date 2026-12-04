export {};

async function main() {
  const candidate = new URL(process.argv[2] ?? "");
  const stable = new URL(process.env["STAGING_URL"] ?? "");
  const project = process.env["VERCEL_PROJECT_ID"];
  const team = process.env["VERCEL_ORG_ID"];
  const token = process.env["VERCEL_TOKEN"];
  if (candidate.protocol !== "https:" || !candidate.hostname.endsWith(".vercel.app") || stable.origin !== "https://naleta-staging.vercel.app" || project !== "prj_eeaF5heabaf2mBxdEezha7vWhQKc" || team !== "team_ZChTZWQKJqAQHEFMzh4mzO9B" || !token) throw new Error("Cible inattendue.");
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const response = await fetch(`https://api.vercel.com/v13/deployments/${candidate.hostname}?teamId=${team}`, { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Candidat introuvable.");
  const deployment = await response.json() as { id: string; projectId: string; url: string; readyState: string; target?: string | null; meta?: { githubCommitRef?: string; githubCommitSha?: string } };
  if (deployment.projectId !== project || deployment.url !== candidate.hostname || deployment.readyState !== "READY" || deployment.target === "production" || deployment.meta?.githubCommitRef !== "staging" || deployment.meta.githubCommitSha !== process.env["GITHUB_SHA"]) throw new Error("Candidat non conforme.");
  const assigned = await fetch(`https://api.vercel.com/v2/deployments/${deployment.id}/aliases?teamId=${team}`, { method: "POST", headers, body: JSON.stringify({ alias: stable.hostname }), signal: AbortSignal.timeout(30000) });
  if (!assigned.ok) throw new Error("Alias refusé.");
  const result = await assigned.json() as { alias?: string; error?: unknown };
  if (result.error || result.alias !== stable.hostname) throw new Error("Alias non confirmé.");
  console.log(`Domaine staging rattaché au candidat vérifié : ${stable.origin}`);
}
main().catch(() => { console.error("Bascule staging refusée. Vérifiez les droits du jeton et le candidat."); process.exitCode = 1; });
