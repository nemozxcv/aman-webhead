import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MediaLibrary from "@/components/admin/MediaLibrary";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) redirect("/admin/login");
  return <MediaLibrary />;
}
