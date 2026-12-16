import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ServiceManager from "@/components/admin/ServiceManager";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const cookieStore = await cookies();
  if (!verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value)) redirect("/admin/login");
  return <ServiceManager />;
}
