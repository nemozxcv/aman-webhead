import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import VisualStudio from "@/components/admin/VisualStudio";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function VisualStudioPage(){const cookieStore=await cookies();if(!verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value))redirect("/admin/login?next=%2Fadmin%2Fvisual-studio");return <VisualStudio/>;}
