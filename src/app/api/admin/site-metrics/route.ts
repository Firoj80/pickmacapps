import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  setDomainRating,
  setPromoOffer,
  setWindowsApps,
  type PromoOfferConfig,
  type WindowsAppItem,
} from "@/lib/site-metrics";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    domainRating?: unknown;
    promoOffer?: Partial<PromoOfferConfig>;
    windowsApps?: WindowsAppItem[];
  };

  if (Array.isArray(body.windowsApps)) {
    try {
      const saved = await setWindowsApps(body.windowsApps);
      revalidatePath("/", "layout");
      revalidatePath("/");
      return NextResponse.json({ ok: true, windowsApps: saved });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not update Windows Apps." },
        { status: 500 },
      );
    }
  }

  if (body.promoOffer && typeof body.promoOffer === "object") {
    try {
      const saved = await setPromoOffer(body.promoOffer);
      revalidatePath("/", "layout");
      revalidatePath("/");
      revalidatePath("/pricing");
      return NextResponse.json({ ok: true, promoOffer: saved });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not update offer banner." },
        { status: 500 },
      );
    }
  }

  const parsed = Number(body.domainRating);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return NextResponse.json(
      { error: "Please enter a valid DR between 0 and 100." },
      { status: 400 },
    );
  }

  try {
    const saved = await setDomainRating(parsed);
    revalidatePath("/");
    return NextResponse.json({ ok: true, domainRating: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update DR." },
      { status: 500 },
    );
  }
}
