// Tous les services doivent utiliser la même base isolée que les fixtures.
const url = process.env["TEST_DATABASE_URL"];
if (url) {
  const parsed = new URL(url);
  if (!/^naleta_test(?:_|$)/.test(parsed.pathname.slice(1))) {
    throw new Error("La base d’intégration doit porter le préfixe naleta_test.");
  }
  process.env["DATABASE_URL"] = url;
}
process.env["AUTH_SECRET"] ??= "integration-only-secret-never-use-in-production";
