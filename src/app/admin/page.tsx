import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const { authorized, user } = await requireAdmin();

  if (!user) {
    redirect("/login?next=/organizer");
  }

  if (authorized) {
    redirect("/platform-admin");
  }

  redirect("/organizer");
}
