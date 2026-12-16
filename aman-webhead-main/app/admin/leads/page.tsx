import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LeadInbox from "@/components/admin/LeadInbox";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const cookieStore = await cookies();
  if (!verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value)) redirect("/admin/login");
  return <LeadInbox />;
}
