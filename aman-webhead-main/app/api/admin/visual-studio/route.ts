import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readVisualStudio, writeVisualStudio } from "@/lib/visual-studio-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function authorized(request: NextRequest) { return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value); }
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({error:"Your admin session has expired."},{status:401});
  try { return NextResponse.json(await readVisualStudio(),{headers:{"Cache-Control":"private, no-store, max-age=0"}}); }
  catch (error) { return NextResponse.json({error:error instanceof Error?error.message:"Unable to load Visual Studio."},{status:500}); }
}
export async function PUT(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({error:"Your admin session has expired."},{status:401});
  let body: unknown; try { body=await request.json(); } catch { return NextResponse.json({error:"Invalid JSON payload."},{status:400}); }
  try { const document=await writeVisualStudio(body); return NextResponse.json({saved:true,document},{headers:{"Cache-Control":"private, no-store, max-age=0"}}); }
  catch (error) { return NextResponse.json({error:error instanceof Error?error.message:"Unable to save Visual Studio draft."},{status:400}); }
}
