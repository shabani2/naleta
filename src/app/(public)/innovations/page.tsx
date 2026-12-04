import { redirect } from "next/navigation";
import { db } from "@/lib/db";
export default async function Innovations(): Promise<never> {
  const category = await db.category.findFirst({ where: { slug: { in: ["innovations", "innovation"] }, isActive: true }, orderBy: { slug: "asc" }, select: { slug: true } });
  redirect(category ? `/recherche?categorie=${encodeURIComponent(category.slug)}` : "/recherche");
}
