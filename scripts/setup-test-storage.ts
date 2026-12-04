import { CreateBucketCommand, S3Client } from "@aws-sdk/client-s3";
async function main() {
  const endpoint = new URL(process.env["S3_ENDPOINT"] ?? "");
  const bucket = process.env["S3_BUCKET"] ?? "";
  if (!["localhost", "127.0.0.1"].includes(endpoint.hostname) || !bucket.startsWith("naleta-test-")) throw new Error("Stockage local de test requis.");
  const client = new S3Client({ region: "us-east-1", endpoint: endpoint.toString(), forcePathStyle: true, credentials: { accessKeyId: process.env["S3_ACCESS_KEY_ID"]!, secretAccessKey: process.env["S3_SECRET_ACCESS_KEY"]! } });
  try { await client.send(new CreateBucketCommand({ Bucket: bucket })); console.log("Bucket de test prêt."); }
  catch (error) { if (!(error instanceof Error && ["BucketAlreadyOwnedByYou", "BucketAlreadyExists"].includes(error.name))) throw error; }
  finally { client.destroy(); }
}
main().catch(() => { console.error("Préparation du stockage de test échouée."); process.exitCode=1; });
