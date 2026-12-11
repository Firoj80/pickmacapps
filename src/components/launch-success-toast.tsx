"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@/components/toast";

export function LaunchSuccessToast() {
  const { toast } = useToast();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    toast.success("Launch confirmed! Your app is featured from its selected start date.");
  }, [toast]);

  return null;
}
