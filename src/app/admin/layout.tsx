import type { Metadata } from "next";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  return <AdminShell user={user}>{children}</AdminShell>;
}
