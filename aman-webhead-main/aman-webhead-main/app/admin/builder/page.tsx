import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageBuilderManager from "@/components/admin/PageBuilderManager";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminBuilderPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!verifyAdminSessionToken(token)) {
    redirect("/admin/login?next=%2Fadmin%2Fbuilder");
  }

  return <PageBuilderManager />;
}
