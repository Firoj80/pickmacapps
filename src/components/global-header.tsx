import { getGlobalHeaderData } from "@/lib/catalog";
import { getPromoOffer } from "@/lib/site-metrics";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";

export async function GlobalHeader() {
  const [data, promoOffer, supabase] = await Promise.all([
    getGlobalHeaderData(),
    getPromoOffer(),
    createSupabaseServerClient(),
  ]);

  let user: { email?: string; avatarUrl?: string; name?: string; username?: string; onboarded?: boolean } | null = null;
  if (supabase) {
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("name, username, avatar_url")
          .eq("id", authData.user.id)
          .maybeSingle();

        user = {
          email: authData.user.email ?? undefined,
          name: profile?.name ?? undefined,
          username: profile?.username ?? undefined,
          onboarded: Boolean(profile),
          avatarUrl:
            profile?.avatar_url ||
            (typeof authData.user.user_metadata?.avatar_url === "string"
              ? authData.user.user_metadata.avatar_url
              : undefined),
        };
      }
    } catch {
      user = null;
    }
  }

  return (
    <SiteHeader
      appCount={data.appCount}
      unclaimedAppCount={data.unclaimedAppCount}
      featuredApps={data.featuredApps}
      categories={data.categories}
      navCategories={data.navCategories}
      alternatives={data.alternatives}
      user={user}
      promoOffer={promoOffer}
    />
  );
}
