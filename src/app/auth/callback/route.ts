import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/?login_error=missing_code", requestUrl.origin));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Supabase OAuth callback failed:", error.message);
      return NextResponse.redirect(new URL("/?login_error=callback_failed", requestUrl.origin));
    }

    return NextResponse.redirect(new URL("/", requestUrl.origin));
  } catch (error) {
    console.error("OAuth callback error:", error);
    return NextResponse.redirect(new URL("/?login_error=callback_failed", requestUrl.origin));
  }
}
