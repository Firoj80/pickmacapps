"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";
import type { User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const SCRIPT_SRC = "https://minilytics.firojstats.workers.dev/js/script.js";
const WEBSITE_ID = "5q3e1c3f5d0d1518";

function getMetadataName(user: User): string | undefined {
  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === "string" && fullName.trim()) return fullName.trim();
  const name = user.user_metadata?.name;
  return typeof name === "string" && name.trim() ? name.trim() : undefined;
}

export function MinilyticsIntegration() {
  const supabaseRef = useRef<ReturnType<typeof createSupabaseBrowserClient>>(null);

  const identifyUser = useCallback(async (user: User) => {
    if (!window.minilytics) return;

    const supabase = supabaseRef.current ?? createSupabaseBrowserClient();
    supabaseRef.current = supabase;
    let name = getMetadataName(user);

    if (supabase) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", user.id)
        .maybeSingle();
      if (typeof profile?.name === "string" && profile.name.trim()) {
        name = profile.name.trim();
      }
    }

    window.minilytics?.("identify", {
      user_id: user.id,
      email: user.email ?? undefined,
      name,
    });
  }, []);

  const handleScriptReady = useCallback(() => {
    const supabase = supabaseRef.current ?? createSupabaseBrowserClient();
    supabaseRef.current = supabase;
    if (!supabase) return;

    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void identifyUser(data.user);
    });
  }, [identifyUser]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabaseRef.current = supabase;
    if (!supabase) return;

    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void identifyUser(data.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        window.setTimeout(() => void identifyUser(session.user), 0);
      }
    });

    return () => subscription.unsubscribe();
  }, [identifyUser]);

  return (
    <Script
      defer
      data-website-id={WEBSITE_ID}
      src={SCRIPT_SRC}
      strategy="afterInteractive"
      onReady={handleScriptReady}
    />
  );
}
