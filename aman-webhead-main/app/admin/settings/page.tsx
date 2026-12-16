import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import SiteSettingsManager from "@/components/admin/SiteSettingsManager";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) redirect("/admin/login");
  return <SiteSettingsManager />;
}
