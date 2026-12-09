import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .upsert({ email, source: "footer" }, { onConflict: "email", ignoreDuplicates: true });

      if (error) {
        return NextResponse.json(
          { ok: false, error: "Could not save subscription right now." },
          { status: 500 },
        );
      }
    }

    return NextResponse.json({ ok: true, email });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 },
    );
  }
}
