"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";
import { useToast } from "@/components/toast";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

function XLogoIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

async function resizeAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image file."));
    image.src = dataUrl;
  });

  const size = 160;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;

  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL("image/webp", 0.86);
}

export function OnboardingForm({
  initialUsername,
  initialName,
  initialHeadline = "",
  initialXHandle = "",
  initialWebsite = "",
  initialAvatarUrl = "",
  nextPath = "/",
}: {
  initialUsername: string;
  initialName: string;
  initialHeadline?: string;
  initialXHandle?: string;
  initialWebsite?: string;
  initialAvatarUrl?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState(initialUsername);
  const [name, setName] = useState(initialName);
  const [headline, setHeadline] = useState(initialHeadline);
  const [xHandle, setXHandle] = useState(initialXHandle);
  const [website, setWebsite] = useState(initialWebsite);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);

  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">(
    USERNAME_RE.test(initialUsername) ? "checking" : "invalid",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const safeNext = nextPath.startsWith("/") ? nextPath : "/";

  useEffect(() => {
    const cleaned = username.trim().toLowerCase();
    if (!USERNAME_RE.test(cleaned)) {
      setUsernameStatus("invalid");
      return;
    }

    let cancelled = false;
    setUsernameStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/onboarding?username=${encodeURIComponent(cleaned)}`);
        const json = (await res.json()) as { available?: boolean };
        if (cancelled) return;
        setUsernameStatus(json.available ? "available" : "taken");
      } catch {
        if (!cancelled) setUsernameStatus("available");
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const resized = await resizeAvatarFile(file);
      setAvatarUrl(resized);
    } catch {
      setError("Could not load that image. Try another PNG, JPG, or WebP file.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanedUsername = username.trim().toLowerCase();
    if (!USERNAME_RE.test(cleanedUsername)) {
      setError("Username must be 3–20 lowercase letters, numbers, or _.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    const cleanedXHandle = xHandle.trim().replace(/^@+/, "");
    if (!cleanedXHandle) {
      setError("Please enter your X handle.");
      return;
    }
    if (usernameStatus === "taken") {
      setError("That username is already taken.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanedUsername,
          name: name.trim(),
          headline: headline.trim(),
          xHandle: xHandle.trim(),
          website: website.trim(),
          avatarUrl: avatarUrl || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error || "Could not save your profile.");
        setSubmitting(false);
        return;
      }

      toast.success("Profile saved!");
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error while saving your profile.");
      setSubmitting(false);
    }
  };

  const initialLetter = (name.trim()[0] || username.trim()[0] || "P").toUpperCase();

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[480px]">
      {/* Avatar + Change photo */}
      <div className="flex flex-col items-center text-center">
        {avatarUrl ? (
          <OptimizedImage
            src={avatarUrl}
            alt={name || "Profile photo"}
            width={72}
            height={72}
            className="h-18 w-18 rounded-full border border-line object-cover"
          />
        ) : (
          <div className="flex h-18 w-18 items-center justify-center rounded-full bg-ink text-[26px] font-semibold text-canvas select-none">
            {initialLetter}
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-2.5 text-[13px] font-medium text-accent transition hover:underline cursor-pointer"
        >
          Change photo
        </button>

        {/* Heading */}
        <h1 className="mt-6 text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
          Set up your account
        </h1>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
          Pick a username, and say where people can find you. You can change any of this later.
        </p>
      </div>

      {/* Fields */}
      <div className="mt-8 space-y-5">
        {/* Username */}
        <div>
          <label htmlFor="onboard-username" className="block text-[13.5px] font-medium text-ink">
            Username
          </label>
          <div className="mt-1.5 flex h-[44px] items-center rounded-xl bg-surface-2 px-3.5 ring-1 ring-transparent transition focus-within:bg-canvas focus-within:ring-2 focus-within:ring-accent">
            <span className="shrink-0 text-[14px] text-muted select-none">
              pickmacapps.store/@
            </span>
            <input
              id="onboard-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
              maxLength={20}
              autoComplete="username"
              className="h-full min-w-0 flex-1 bg-transparent pl-0.5 text-[14px] text-ink outline-none"
            />
            {usernameStatus === "available" && (
              <Check className="ml-2 h-4 w-4 shrink-0 text-emerald-500" aria-label="Username available" />
            )}
          </div>
          <p className="mt-1.5 text-[12.5px] text-muted">
            {usernameStatus === "taken" ? (
              <span className="text-red-500">That username is already taken.</span>
            ) : (
              "3–20 lowercase letters, numbers and _."
            )}
          </p>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="onboard-name" className="block text-[13.5px] font-medium text-ink">
            Name
          </label>
          <input
            id="onboard-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoComplete="name"
            className="mt-1.5 h-[44px] w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink ring-1 ring-transparent outline-none transition focus:bg-canvas focus:ring-2 focus:ring-accent"
          />
          <p className="mt-1.5 text-[12.5px] text-muted">Shown on your apps.</p>
        </div>

        {/* Headline */}
        <div>
          <div className="flex items-center gap-2">
            <label htmlFor="onboard-headline" className="text-[13.5px] font-medium text-ink">
              Headline
            </label>
            <span className="text-[12px] text-muted">Optional</span>
          </div>
          <input
            id="onboard-headline"
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={120}
            placeholder="Indie developer making small, fast utilities for the Mac"
            className="mt-1.5 h-[44px] w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 ring-1 ring-transparent outline-none transition focus:bg-canvas focus:ring-2 focus:ring-accent"
          />
          <p className="mt-1.5 text-[12.5px] text-muted">
            Shown under your name. {headline.length} of 120.
          </p>
        </div>

        {/* X handle */}
        <div>
          <div className="flex items-center gap-2">
            <label htmlFor="onboard-x" className="text-[13.5px] font-medium text-ink">
              X handle <span className="text-rose-500">*</span>
            </label>
          </div>
          <div className="mt-1.5 flex h-[44px] items-center rounded-xl bg-surface-2 px-3.5 ring-1 ring-transparent transition focus-within:bg-canvas focus-within:ring-2 focus-within:ring-accent">
            <span className="mr-1.5 inline-flex shrink-0 items-center gap-1 text-[14px] text-muted select-none">
              <XLogoIcon className="h-3.5 w-3.5" />
              <span>@</span>
            </span>
            <input
              id="onboard-x"
              type="text"
              required
              value={xHandle}
              onChange={(e) => setXHandle(e.target.value.replace(/^@+/, ""))}
              maxLength={40}
              placeholder="yourhandle"
              className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-muted/60 outline-none"
            />
          </div>
          <p className="mt-1.5 text-[12.5px] text-muted">
            Shown on your apps, so people can follow what you make.
          </p>
        </div>

        {/* Website */}
        <div>
          <div className="flex items-center gap-2">
            <label htmlFor="onboard-website" className="text-[13.5px] font-medium text-ink">
              Website
            </label>
            <span className="text-[12px] text-muted">Optional</span>
          </div>
          <input
            id="onboard-website"
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            maxLength={120}
            placeholder="yourstudio.com"
            className="mt-1.5 h-[44px] w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 ring-1 ring-transparent outline-none transition focus:bg-canvas focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-500">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || usernameStatus === "taken"}
        className="mt-9 flex h-12 w-full items-center justify-center rounded-full bg-accent text-[15px] font-medium text-white transition hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
      >
        {submitting ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}
