import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { resolveContributionMailRoute } from "@/features/notifications/routing";
import { listActiveCategories } from "@/features/categories/service";
import { getContributionById } from "@/features/contributions/service";
import { getSessionUser, requireStaff } from "@/lib/session";
import { ContributionDetail } from "./detail-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Examiner la proposition",
  robots: { index: false, follow: false },
};

export default async function ContributionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const { id } = await params;
  const session = await getSessionUser();
  if (!session) notFound();
  const result = await getContributionById(user, id);
  if (!result || !result.ok) notFound();
  const env = getEnv();
  const [staff, categories] = await Promise.all([
    db.user
      .findMany({
        where: { isActive: true, role: { in: ["ADMIN", "EDITOR"] } },
        orderBy: { displayName: "asc" },
        select: { id: true, displayName: true, role: true },
      })
      .catch(() => []),
    listActiveCategories().catch(() => []),
  ]);

  return (
    <OperationsFrame>
      <OperationsHeading section="Dossier de contribution" title={result.data.title}>
        <p className="mt-2 font-mono text-xs">{result.data.publicReference}</p>
      </OperationsHeading>
      <ContributionDetail
        contribution={result.data}
        staff={staff}
        categories={categories}
        isAdmin={user.role === "ADMIN"}
        mailEnabled={env.MAIL_ENABLED}
        mailRoute={resolveContributionMailRoute(env, "editorial-reply", result.data.submitterEmail)}
      />
    </OperationsFrame>
  );
}
