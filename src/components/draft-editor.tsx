"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, CheckCircle2, Circle, Copy, Eye, Plus, Sparkles, Trash2, Upload, X, Zap } from "lucide-react";
import { ALL_CATEGORIES } from "@/lib/categories-data";
import { formatUsdPriceLabel, stripCurrencyPrefix } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface DraftListingData {
  id: string;
  appName: string;
  tagline: string;
  description: string;
  developerName: string;
  icon: string;
  screenshots: string[];
  videoUrl: string;
  website: string;
  macAppStoreUrl: string;
  trialUrl: string;
  notarized: boolean;
  pricing: "free" | "freemium" | "paid" | "subscription";
  priceLabel: string;
  trialDuration: string;
  macosVersion: string;
  appleSilicon: boolean;
  languages: string[];
  isOpenSource: boolean;
  isOffline: boolean;
  category: string;
  secondaryCategories: string[];
  alternatives: string[];
  socialLinks: Record<string, string>;
  dealOffer: string;
  dealCode: string;
  dealEndsAt: string;
  status: string;
  badgeOk: boolean;
}

const MACOS_VERSIONS = [
  "macOS 27 Golden Gate or later",
  "macOS 26 Tahoe or later",
  "macOS 15 Sequoia or later",
  "macOS 14 Sonoma or later",
  "macOS 13 Ventura or later",
  "macOS 12 Monterey or later",
  "macOS 11 Big Sur or later",
];

const COMMON_LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Chinese (Simplified)",
  "Chinese (Traditional)",
  "Korean",
  "Portuguese",
  "Italian",
  "Dutch",
  "Polish",
  "Russian",
  "Arabic",
  "Hindi",
];

function fileToDataUrl(file: File, maxDim = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", 0.85));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = raw;
    };
    reader.onerror = () => reject(new Error("Read error"));
    reader.readAsDataURL(file);
  });
}

async function uploadListingImage(
  submissionId: string,
  kind: "icon" | "screenshot",
  file: File,
  maxDim: number,
): Promise<string> {
  const dataUrl = await fileToDataUrl(file, maxDim);
  const blob = await (await fetch(dataUrl)).blob();
  const formData = new FormData();
  formData.append("kind", kind);
  formData.append("file", blob, `${kind}.${blob.type.split("/")[1] || "webp"}`);

  const response = await fetch(`/api/submit/${submissionId}/media`, {
    method: "POST",
    body: formData,
  });
  const result = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !result.url) {
    throw new Error(result.error || "Could not upload image.");
  }
  return result.url;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
        checked ? "bg-accent" : "bg-line-2"
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition ${
          checked ? "translate-x-5.5" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function DraftEditor({
  initial,
  isAdmin = false,
  nextFreeSlotLabel = null,
  fastTrackPriceLabel = null,
  featuredWeekPriceLabel = null,
  featuredMonthPriceLabel = null,
  initialPlan = null,
  paymentError = "",
}: {
  initial: DraftListingData;
  isAdmin?: boolean;
  nextFreeSlotLabel?: string | null;
  fastTrackPriceLabel?: string | null;
  featuredWeekPriceLabel?: string | null;
  featuredMonthPriceLabel?: string | null;
  initialPlan?: "free" | "no_badge" | "week" | "month" | null;
  paymentError?: string;
}) {
  const router = useRouter();
  const { confirm, toast } = useToast();
  const iconInputRef = useRef<HTMLInputElement>(null);
  const shotsInputRef = useRef<HTMLInputElement>(null);

  const [appName, setAppName] = useState(initial.appName);
  const [tagline, setTagline] = useState(initial.tagline);
  const [description, setDescription] = useState(initial.description);
  const [developerName, setDeveloperName] = useState(initial.developerName);
  const [icon, setIcon] = useState(initial.icon);
  const [screenshots, setScreenshots] = useState<string[]>(initial.screenshots);
  const [videoUrl, setVideoUrl] = useState(initial.videoUrl);
  const [website, setWebsite] = useState(initial.website);
  const [macAppStoreUrl, setMacAppStoreUrl] = useState(initial.macAppStoreUrl);
  const [trialUrl, setTrialUrl] = useState(initial.trialUrl);
  const [notarized, setNotarized] = useState(initial.notarized);
  const [pricing, setPricing] = useState(initial.pricing);
  const [priceLabel, setPriceLabel] = useState(() => stripCurrencyPrefix(initial.priceLabel).trim());
  const [trialDuration, setTrialDuration] = useState(initial.trialDuration);
  const [macosVersion, setMacosVersion] = useState(initial.macosVersion);
  const [appleSilicon, setAppleSilicon] = useState(initial.appleSilicon);
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  const [langQuery, setLangQuery] = useState("");
  const [isOpenSource, setIsOpenSource] = useState(initial.isOpenSource);
  const [isOffline, setIsOffline] = useState(initial.isOffline);
  const [mainCategory, setMainCategory] = useState(initial.category);
  const [secondaryCategories, setSecondaryCategories] = useState<string[]>(initial.secondaryCategories);
  const [alternatives, setAlternatives] = useState<string[]>(initial.alternatives);
  const [altInput, setAltInput] = useState("");
  const [altResults, setAltResults] = useState<
    Array<{ slug: string; name: string; tagline: string; categoryName: string; icon: string }>
  >([]);
  const altSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addAltName = (raw: string) => {
    const name = raw.trim();
    if (name && !alternatives.some((a) => a.toLowerCase() === name.toLowerCase())) {
      setAlternatives((prev) => [...prev, name].slice(0, 4));
    }
    setAltInput("");
    setAltResults([]);
  };

  const handleAltInput = (value: string) => {
    setAltInput(value);
    if (altSearchTimer.current) clearTimeout(altSearchTimer.current);
    const q = value.trim();
    if (q.length < 2) {
      setAltResults([]);
      return;
    }
    altSearchTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/apps/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        const results = (data.results ?? []) as typeof altResults;
        setAltResults(
          results.filter(
            (r) =>
              !alternatives.some((a) => a.toLowerCase() === r.name.toLowerCase()) &&
              r.name.toLowerCase() !== appName.trim().toLowerCase(),
          ),
        );
      } catch {
        setAltResults([]);
      }
    }, 250);
  };
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(initial.socialLinks);
  const [dealOffer, setDealOffer] = useState(initial.dealOffer);
  const [dealCode, setDealCode] = useState(initial.dealCode);
  const [dealEndsAt, setDealEndsAt] = useState(initial.dealEndsAt);
  const [badgeTheme, setBadgeTheme] = useState<"light" | "dark">("light");
  const [badgeOk, setBadgeOk] = useState(initial.badgeOk);
  const [checkingBadge, setCheckingBadge] = useState(false);
  const [badgeMsg, setBadgeMsg] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [payingNoBadge, setPayingNoBadge] = useState(false);
  const [status, setStatus] = useState(initial.status);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [fastTracking, setFastTracking] = useState(false);
  const [submissionChoice, setSubmissionChoice] = useState<"free" | "no_badge" | "fast_track" | "featured" | null>(() => {
    if (initialPlan === "free") return "free";
    if (initialPlan === "no_badge") return "no_badge";
    if (initialPlan === "week") return "fast_track";
    if (initialPlan === "month") return "featured";
    return null;
  });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(paymentError);

  const aboutDone = Boolean(appName.trim() && tagline.trim() && description.trim().length >= 80);
  const mediaDone = Boolean(icon && screenshots.length >= 3);
  const linksDone = Boolean(website.trim() || macAppStoreUrl.trim());
  const priceDone = Boolean(pricing);
  const categoriesDone = Boolean(mainCategory);
  const altFilled = alternatives.length > 0;
  const socialsFilled = Object.values(socialLinks).some((v) => v.trim().length > 0);

  const missingItems: string[] = [];
  if (!aboutDone) missingItems.push("about");
  if (screenshots.length < 3) missingItems.push(`3 screenshots (${screenshots.length}/3)`);
  if (!linksDone) missingItems.push("website");

  const selectedCategorySlugs = [mainCategory, ...secondaryCategories.filter((s) => s !== mainCategory)].slice(0, 3);

  // Approved / claimed / admin-managed apps are already live: saving edits
  // the public listing directly instead of sending it back for review.
  const isLive = status === "approved";

  const saveListing = async (action: "save" | "publish") => {
    setError("");
    setNotice("");
    const effectiveAction = isLive ? "save" : action;
    if (effectiveAction === "publish") setPublishing(true);
    else setSaving(true);

    try {
      const res = await fetch(`/api/submit/${initial.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: effectiveAction,
          appName,
          tagline,
          description,
          developerName,
          icon,
          screenshots,
          videoUrl,
          website,
          macAppStoreUrl,
          trialUrl,
          notarized,
          pricing,
          priceLabel: pricing === "free" ? "" : formatUsdPriceLabel(priceLabel),
          trialDuration,
          macosVersion,
          appleSilicon,
          languages,
          isOpenSource,
          isOffline,
          category: mainCategory,
          secondaryCategories,
          alternatives,
          socialLinks,
          dealOffer,
          dealCode,
          dealEndsAt,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; status?: string; error?: string };
      if (!res.ok) {
        setError(json.error || "Could not save listing.");
        return;
      }
      if (json.status) setStatus(json.status);
      if (effectiveAction === "publish") {
        toast.success("App submitted for review!");
      } else if (isLive) {
        toast.success("Changes saved.");
      } else {
        toast.success("Draft saved.");
      }
      // Every save leaves the editor: new drafts, submissions for review,
      // and live edits all return to the listing overview instead.
      if (effectiveAction === "publish" && !isAdmin) {
        router.push("/dashboard?submitted=1");
        return;
      }
      router.push(isAdmin ? "/meadmin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
      setPublishing(false);
    }
  };

  const handleFastTrackSubmit = async () => {
    setError("");
    setNotice("");
    setFastTracking(true);
    try {
      const saveRes = await fetch(`/api/submit/${initial.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          appName,
          tagline,
          description,
          developerName,
          icon,
          screenshots,
          videoUrl,
          website,
          macAppStoreUrl,
          trialUrl,
          notarized,
          pricing,
          priceLabel: pricing === "free" ? "" : formatUsdPriceLabel(priceLabel),
          trialDuration,
          macosVersion,
          appleSilicon,
          languages,
          isOpenSource,
          isOffline,
          category: mainCategory,
          secondaryCategories,
          alternatives,
          socialLinks,
          dealOffer,
          dealCode,
          dealEndsAt,
        }),
      });
      const saveJson = (await saveRes.json()) as { error?: string };
      if (!saveRes.ok) {
        setError(saveJson.error || "Could not save listing before Fast Track checkout.");
        setFastTracking(false);
        return;
      }

      const checkoutRes = await fetch("/api/checkout/fast-track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ submissionId: initial.id }),
      });
      const checkoutJson = (await checkoutRes.json()) as { checkoutUrl?: string; error?: string };
      if (!checkoutRes.ok || !checkoutJson.checkoutUrl) {
        setError(checkoutJson.error || "Could not start Fast Track checkout.");
        setFastTracking(false);
        return;
      }
      window.location.href = checkoutJson.checkoutUrl;
    } catch {
      setError("Network error while starting Fast Track checkout.");
      setFastTracking(false);
    }
  };

  const handleFeaturedSubmit = async (plan: "week" | "month" = "month") => {
    setError("");
    setNotice("");
    setFastTracking(true);
    try {
      const saveRes = await fetch(`/api/submit/${initial.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          appName,
          tagline,
          description,
          developerName,
          icon,
          screenshots,
          videoUrl,
          website,
          macAppStoreUrl,
          trialUrl,
          notarized,
          pricing,
          priceLabel: pricing === "free" ? "" : formatUsdPriceLabel(priceLabel),
          trialDuration,
          macosVersion,
          appleSilicon,
          languages,
          isOpenSource,
          isOffline,
          category: mainCategory,
          secondaryCategories,
          alternatives,
          socialLinks,
          dealOffer,
          dealCode,
          dealEndsAt,
        }),
      });
      const saveJson = (await saveRes.json()) as { error?: string };
      if (!saveRes.ok) {
        setError(saveJson.error || "Could not save listing before Featured checkout.");
        setFastTracking(false);
        return;
      }

      const checkoutRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appId: initial.id,
          plan,
          startDate: new Date().toISOString().slice(0, 10),
          fromSubmit: true,
        }),
      });
      const checkoutJson = (await checkoutRes.json()) as { checkoutUrl?: string; error?: string };
      if (!checkoutRes.ok || !checkoutJson.checkoutUrl) {
        setError(checkoutJson.error || "Could not start Featured checkout.");
        setFastTracking(false);
        return;
      }
      window.location.href = checkoutJson.checkoutUrl;
    } catch {
      setError("Network error while starting Featured checkout.");
      setFastTracking(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: "Delete this listing?",
      message: "This permanently deletes the listing. This can't be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/submit/${initial.id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Listing deleted.");
        router.push(isAdmin ? "/meadmin" : "/dashboard");
        router.refresh();
      } else {
        setError("Could not delete listing.");
        setDeleting(false);
      }
    } catch {
      setError("Network error while deleting.");
      setDeleting(false);
    }
  };

  const badgeSlug = (appName || "app")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const badgeSvgPath =
    badgeTheme === "dark"
      ? "/badge/featured-on-pickmacapps-dark.svg"
      : "/badge/featured-on-pickmacapps.svg";
  const badgeHtml = `<a href="https://pickmacapps.store/apps/${badgeSlug}?ref=badge" target="_blank" rel="noopener">\n  <img src="https://pickmacapps.store${badgeSvgPath}"\n       alt="${appName || "App"} is featured on PickMacApps"\n       height="54" style="height:54px;width:auto">\n</a>`;

  const handleCheckBadge = async () => {
    setBadgeMsg("");
    setCheckingBadge(true);
    try {
      const res = await fetch(`/api/submit/${initial.id}/check-badge`, { method: "POST" });
      const json = (await res.json()) as { ok?: boolean; found?: boolean; message?: string; error?: string };
      if (json.found) {
        setBadgeOk(true);
        setBadgeMsg(json.message || "Badge verified!");
        toast.success(json.message || "Badge verified!");
      } else {
        if (json.ok && json.found === false) setBadgeOk(false);
        setBadgeMsg(json.error || json.message || "No dofollow badge link to pickmacapps.store found yet.");
      }
    } catch {
      setBadgeMsg("Network error while checking site.");
    } finally {
      setCheckingBadge(false);
    }
  };

  const handleNoBadgeSubmit = async () => {
    setError("");
    setNotice("");
    if (missingItems.length > 0) {
      const msg = `Please complete these fields first before paying: ${missingItems.join(", ")}`;
      setError(msg);
      toast.error(msg);
      return;
    }
    setPayingNoBadge(true);
    try {
      const saveRes = await fetch(`/api/submit/${initial.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          appName,
          tagline,
          description,
          developerName,
          icon,
          screenshots,
          videoUrl,
          website,
          macAppStoreUrl,
          trialUrl,
          notarized,
          pricing,
          priceLabel: pricing === "free" ? "" : formatUsdPriceLabel(stripCurrencyPrefix(priceLabel)),
          trialDuration,
          macosVersion,
          appleSilicon,
          languages,
          isOpenSource,
          isOffline,
          category: mainCategory,
          secondaryCategories,
          alternatives,
          socialLinks,
          dealOffer,
          dealCode,
          dealEndsAt,
        }),
      });
      const saveJson = (await saveRes.json()) as { error?: string };
      if (!saveRes.ok) {
        setError(saveJson.error || "Could not save listing before checkout.");
        setPayingNoBadge(false);
        return;
      }

      const checkoutRes = await fetch("/api/checkout/no-badge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ submissionId: initial.id }),
      });
      const checkoutJson = (await checkoutRes.json()) as { checkoutUrl?: string; error?: string };
      if (!checkoutRes.ok || !checkoutJson.checkoutUrl) {
        setError(checkoutJson.error || "Could not start No-Badge checkout.");
        setPayingNoBadge(false);
        return;
      }
      window.location.href = checkoutJson.checkoutUrl;
    } catch {
      setError("Network error while starting checkout.");
      setPayingNoBadge(false);
    }
  };

  const navItems = [
    { id: "section-about", label: "About the app", done: aboutDone, required: true },
    { id: "section-media", label: "Icon and screenshots", done: mediaDone, required: true },
    { id: "section-links", label: "Where to get it", done: linksDone, required: true },
    { id: "section-price", label: "Price and requirements", done: priceDone, required: true },
    { id: "section-categories", label: "Categories", done: categoriesDone, required: true },
    { id: "section-alternatives", label: "An alternative to", done: altFilled, required: false },
    { id: "section-socials", label: "Social links", done: socialsFilled, required: false },
    {
      id: "section-deal",
      label: "Member deal",
      done: Boolean(dealOffer.trim()),
      required: false,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
        {/* Left Sticky Sidebar */}
        <aside className="hidden lg:block">
          <nav aria-label="Sections" className="sticky top-24 space-y-1">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-body transition hover:bg-surface hover:text-ink"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : item.required ? (
                  <Circle className="h-4 w-4 shrink-0 text-muted" />
                ) : (
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                    <span className="h-2 w-2 rounded-full bg-line-2" />
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </a>
            ))}

            <div className="pt-4">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-rose-500 transition hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>{deleting ? "Deleting…" : "Delete listing"}</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Right Main Form Column */}
        <div className="min-w-0 space-y-10">
          {/* Top Listing Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
            <div className="flex items-center gap-4">
              {icon ? (
                <OptimizedImage
                  src={icon}
                  alt={appName}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-2xl border border-line bg-surface object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-lg font-bold text-ink">
                  {(appName[0] || "M").toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                  {appName || "Untitled Mac App"}
                </h1>
                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-semibold capitalize text-ink">
                    {status === "pending"
                      ? "Pending review"
                      : status === "approved"
                        ? "Live"
                        : status}
                  </span>
                  <Link
                    href={isAdmin ? "/meadmin" : "/dashboard"}
                    className="text-[12px] text-muted hover:text-ink"
                  >
                    {isAdmin ? "← Back to admin" : "← All your apps"}
                  </Link>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink transition hover:bg-surface-2 cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>Preview</span>
            </button>
          </div>

          {notice && <InlineAlert variant="success">{notice}</InlineAlert>}
          {error && <InlineAlert variant="error">{error}</InlineAlert>}

          {/* Section 1: About the app */}
          <section id="section-about" className="scroll-mt-24 space-y-5">
            <h2 className="text-[18px] font-bold text-ink">About the app</h2>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <label className="font-medium text-ink">Name</label>
                <span className="text-muted">{appName.length} of 40</span>
              </div>
              <input
                type="text"
                maxLength={40}
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <label className="font-medium text-ink">Tagline</label>
                <span className="text-muted">{tagline.length} of 60</span>
              </div>
              <input
                type="text"
                maxLength={60}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
              <p className="mt-1 text-[12px] text-muted">What it does, in one line.</p>
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <label className="font-medium text-ink">Description</label>
                <span className="text-muted">{description.length} of 4000</span>
              </div>
              <textarea
                rows={5}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl bg-surface-2 p-3.5 text-[14px] leading-relaxed text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
              <p className="mt-1 text-[12px] text-muted">
                What the app does, who it’s for, and what makes it good on the Mac. At least 80 characters.
              </p>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink">Developer</label>
              <input
                type="text"
                value={developerName}
                onChange={(e) => setDeveloperName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
              <p className="mt-1 text-[12px] text-muted">
                Who makes it, as shown on the page. Change it to your studio or company if that’s who it is.
              </p>
            </div>
          </section>

          {/* Section 2: Icon and screenshots */}
          <section id="section-media" className="scroll-mt-24 space-y-5 border-t border-line pt-8">
            <h2 className="text-[18px] font-bold text-ink">Icon and screenshots</h2>

            <div>
              <label className="block text-[13px] font-medium text-ink">Icon</label>
              <div className="mt-2 flex items-center gap-4">
                {icon ? (
                  <OptimizedImage
                    src={icon}
                    alt="App icon"
                    width={64}
                    height={64}
                    className="h-16 w-16 rounded-2xl border border-line bg-surface object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-line-2 bg-surface text-xs text-muted">
                    No icon
                  </div>
                )}
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setError("");
                    setUploadingMedia(true);
                    try {
                      setIcon(await uploadListingImage(initial.id, "icon", f, 512));
                    } catch (uploadError) {
                      setError(
                        uploadError instanceof Error
                          ? uploadError.message
                          : "Could not upload app icon.",
                      );
                    } finally {
                      setUploadingMedia(false);
                    }
                  }}
                />
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => iconInputRef.current?.click()}
                    className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-semibold text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                  >
                    {uploadingMedia ? "Uploading…" : "Replace icon"}
                  </button>
                  {icon && (
                    <button
                      type="button"
                      onClick={() => setIcon("")}
                      className="text-[12.5px] font-medium text-muted hover:text-rose-500 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[12px] text-muted">
                A square PNG, at least 512 × 512 and ideally 1024 × 1024: the icon as in your app, filling the image.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <label className="font-medium text-ink">Screenshots</label>
                <span className="text-muted">{screenshots.length} of 6 (min 3 required)</span>
              </div>

              {screenshots.length > 0 && (
                <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {screenshots.map((src, idx) => (
                    <div key={`${src.slice(0, 24)}-${idx}`} className="group relative aspect-16/10 overflow-hidden rounded-xl border border-line bg-surface">
                      <OptimizedImage
                        src={src}
                        alt={`Screenshot ${idx + 1}`}
                        fill
                        sizes="(min-width: 768px) 25vw, 50vw"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer"
                        aria-label="Remove screenshot"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {screenshots.length < 6 && (
                <>
                  <input
                    ref={shotsInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files ?? []).slice(0, 6 - screenshots.length);
                      e.target.value = "";
                      if (files.length === 0) return;
                      setError("");
                      setUploadingMedia(true);
                      try {
                        const results = await Promise.allSettled(
                          files.map((file) =>
                            uploadListingImage(initial.id, "screenshot", file, 1440),
                          ),
                        );
                        const uploaded = results.flatMap((result) =>
                          result.status === "fulfilled" ? [result.value] : [],
                        );
                        if (uploaded.length > 0) {
                          setScreenshots((prev) => [...prev, ...uploaded].slice(0, 6));
                        }
                        if (uploaded.length !== results.length) {
                          const failure = results.find((result) => result.status === "rejected");
                          setError(
                            failure?.status === "rejected" && failure.reason instanceof Error
                              ? failure.reason.message
                              : "One or more screenshots could not be uploaded.",
                          );
                        }
                      } finally {
                        setUploadingMedia(false);
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => shotsInputRef.current?.click()}
                    className="mt-2.5 flex h-24 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 bg-surface text-[13.5px] font-medium text-muted transition hover:border-accent hover:text-ink disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{uploadingMedia ? "Uploading…" : "Add screenshots"}</span>
                  </button>
                </>
              )}
              <p className="mt-1.5 text-[12px] text-muted">
                Add at least 3 that show the app at work: people decide from them. Use 16:10 Mac screenshots (2880 × 1800 or 1440 × 900).
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-[13px]">
                <label className="font-medium text-ink">Video</label>
                <span className="text-muted">Optional</span>
              </div>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="youtube.com/watch?v=..."
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
              <p className="mt-1 text-[12px] text-muted">
                Add a YouTube link. The video plays from YouTube; PickMacApps does not upload or store the video file.
              </p>
            </div>
          </section>

          {/* Section 3: Where to get it */}
          <section id="section-links" className="scroll-mt-24 space-y-5 border-t border-line pt-8">
            <div>
              <h2 className="text-[18px] font-bold text-ink">Where to get it</h2>
              <p className="mt-1 text-[13px] text-muted">
                Your website, where people get or buy the app, and its Mac App Store link if it’s there.
              </p>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink">Website</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink">Mac App Store</label>
              <input
                type="text"
                value={macAppStoreUrl}
                onChange={(e) => setMacAppStoreUrl(e.target.value)}
                placeholder="apps.apple.com/app/..."
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <div className="flex items-center gap-2 text-[13px]">
                <label className="font-medium text-ink">Free trial</label>
                <span className="text-muted">Optional</span>
              </div>
              <input
                type="text"
                value={trialUrl}
                onChange={(e) => setTrialUrl(e.target.value)}
                placeholder="https://yourapp.com/download/App.dmg"
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
              <p className="mt-1 text-[12px] text-muted">
                The .dmg, .pkg or .zip of the trial, or the page it’s downloaded from.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
              <div>
                <p className="text-[13.5px] font-medium text-ink">Notarized by Apple</p>
                <p className="text-[12px] text-muted">
                  Turn on if Apple has notarized it, so macOS opens it without a warning.
                </p>
              </div>
              <ToggleSwitch checked={notarized} onChange={setNotarized} label="Notarized by Apple" />
            </div>
          </section>

          {/* Section 4: Price and requirements */}
          <section id="section-price" className="scroll-mt-24 space-y-5 border-t border-line pt-8">
            <h2 className="text-[18px] font-bold text-ink">Price and requirements</h2>

            <div>
              <label className="block text-[13px] font-medium text-ink">Pricing</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  { id: "free", label: "Free" },
                  { id: "freemium", label: "Freemium" },
                  { id: "paid", label: "One-time purchase" },
                  { id: "subscription", label: "Subscription" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPricing(opt.id as DraftListingData["pricing"])}
                    className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition cursor-pointer ${
                      pricing === opt.id
                        ? "bg-ink text-canvas"
                        : "bg-surface-2 text-body hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {pricing !== "free" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-ink">Price</label>
                  <div className="mt-1.5 flex h-11 w-full items-center rounded-xl bg-surface-2 px-3.5 focus-within:bg-canvas focus-within:ring-2 focus-within:ring-accent">
                    <span className="mr-1.5 select-none text-[14px] font-medium text-muted">$</span>
                    <input
                      type="text"
                      value={priceLabel}
                      onChange={(e) => setPriceLabel(stripCurrencyPrefix(e.target.value))}
                      placeholder="9.00"
                      className="h-full w-full bg-transparent text-[14px] text-ink outline-none"
                    />
                  </div>
                  <p className="mt-1 text-[12px] text-muted">In US dollars ($ only). The lowest, if there are several.</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-[13px]">
                    <label className="font-medium text-ink">Free trial</label>
                    <span className="text-muted">Optional</span>
                  </div>
                  <input
                    type="text"
                    value={trialDuration}
                    onChange={(e) => setTrialDuration(e.target.value)}
                    placeholder="7-day free trial"
                    className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-ink">Minimum macOS</label>
                <select
                  value={macosVersion}
                  onChange={(e) => setMacosVersion(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
                >
                  {MACOS_VERSIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-ink">Apple silicon</label>
                <div className="mt-1.5 flex gap-2">
                  {[
                    { val: true, label: "Native or Universal" },
                    { val: false, label: "Intel only" },
                  ].map((opt) => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => setAppleSilicon(opt.val)}
                      className={`h-11 flex-1 rounded-xl px-3 text-[13px] font-medium transition cursor-pointer ${
                        appleSilicon === opt.val
                          ? "bg-ink text-canvas"
                          : "bg-surface-2 text-body hover:text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-[13px]">
                <label className="font-medium text-ink">Languages</label>
                <span className="text-muted">Optional</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {languages.map((lang) => (
                  <span
                    key={lang}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-[12px] font-medium text-ink"
                  >
                    {lang}
                    <button
                      type="button"
                      onClick={() => setLanguages((prev) => prev.filter((l) => l !== lang))}
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <select
                  value={langQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val && !languages.includes(val)) {
                      setLanguages((prev) => [...prev, val]);
                    }
                    setLangQuery("");
                  }}
                  className="h-10 w-full rounded-xl bg-surface-2 px-3 text-[13.5px] text-ink outline-none"
                >
                  <option value="">Search for a language, such as English</option>
                  {COMMON_LANGUAGES.filter((l) => !languages.includes(l)).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
                <div>
                  <p className="text-[13.5px] font-medium text-ink">Open source</p>
                  <p className="text-[12px] text-muted">Open source apps are listed on the Open Source page.</p>
                </div>
                <ToggleSwitch checked={isOpenSource} onChange={setIsOpenSource} label="Open source" />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
                <div>
                  <p className="text-[13.5px] font-medium text-ink">Works offline</p>
                  <p className="text-[12px] text-muted">Everything it does works without an internet connection.</p>
                </div>
                <ToggleSwitch checked={isOffline} onChange={setIsOffline} label="Works offline" />
              </div>
            </div>
          </section>

          {/* Section 5: Categories */}
          <section id="section-categories" className="scroll-mt-24 space-y-4 border-t border-line pt-8">
            <h2 className="text-[18px] font-bold text-ink">Categories</h2>

            <div className="flex flex-wrap gap-2">
              {selectedCategorySlugs.map((slug) => {
                const cat = ALL_CATEGORIES.find((c) => c.slug === slug);
                const isMain = slug === mainCategory;
                return (
                  <span
                    key={slug}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink"
                  >
                    <span>{cat?.name ?? slug}</span>
                    {isMain ? (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                        Main
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSecondaryCategories((prev) => [
                            mainCategory,
                            ...prev.filter((s) => s !== slug),
                          ]);
                          setMainCategory(slug);
                        }}
                        className="text-[11px] text-accent hover:underline cursor-pointer"
                      >
                        Make main
                      </button>
                    )}
                    {selectedCategorySlugs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isMain && secondaryCategories.length > 0) {
                            const [nextMain, ...rest] = secondaryCategories;
                            setMainCategory(nextMain);
                            setSecondaryCategories(rest);
                          } else {
                            setSecondaryCategories((prev) => prev.filter((s) => s !== slug));
                          }
                        }}
                        className="text-muted hover:text-rose-500 cursor-pointer"
                        aria-label="Remove category"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>

            {selectedCategorySlugs.length < 3 ? (
              <select
                value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && !selectedCategorySlugs.includes(val)) {
                    setSecondaryCategories((prev) => [...prev, val].slice(0, 2));
                  }
                }}
                className="h-10 w-full max-w-xs rounded-xl bg-surface-2 px-3 text-[13.5px] text-ink outline-none"
              >
                <option value="">Add a category…</option>
                {ALL_CATEGORIES.filter((c) => !selectedCategorySlugs.includes(c.slug)).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[12px] text-muted">That’s the most: 3. Remove one to pick another.</p>
            )}
          </section>

          {/* Section 6: An alternative to */}
          <section id="section-alternatives" className="scroll-mt-24 space-y-4 border-t border-line pt-8">
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-bold text-ink">An alternative to</h2>
              <span className="text-[12px] text-muted">Optional</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {alternatives.map((alt) => (
                <span
                  key={alt}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink"
                >
                  {alt}
                  <button
                    type="button"
                    onClick={() => setAlternatives((prev) => prev.filter((a) => a !== alt))}
                    className="text-muted hover:text-rose-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>

            {alternatives.length < 4 ? (
              <div className="max-w-sm">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={altInput}
                    onChange={(e) => handleAltInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addAltName(altInput);
                      }
                    }}
                    placeholder="Search listed apps, e.g. CleanMyMac"
                    className="h-10 flex-1 rounded-xl bg-surface-2 px-3 text-[13.5px] text-ink outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addAltName(altInput)}
                    className="inline-flex h-10 items-center gap-1 rounded-xl bg-surface-2 px-3 text-[13px] font-medium text-ink hover:bg-line cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </button>
                </div>
                {altInput.trim().length >= 2 &&
                  (altResults.length > 0 ? (
                    <div className="mt-2 overflow-hidden rounded-xl border border-line bg-surface">
                      {altResults.map((result) => (
                        <button
                          key={result.slug}
                          type="button"
                          onClick={() => addAltName(result.name)}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-surface-2/70 cursor-pointer"
                        >
                          {result.icon ? (
                            <OptimizedImage
                              src={result.icon}
                              alt={result.name}
                              width={28}
                              height={28}
                              className="h-7 w-7 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-[12px] font-bold text-ink">
                              {result.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-ink">{result.name}</span>
                            <span className="block truncate text-[11px] text-muted">{result.categoryName}</span>
                          </span>
                          <Plus className="h-4 w-4 shrink-0 text-muted" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[12px] text-muted">
                      No listed app matches — press Add to use “{altInput.trim()}” as a custom name.
                    </p>
                  ))}
                <p className="mt-2 text-[12px] text-muted">
                  Pick from your directory above, or type any app name and press Add.
                </p>
              </div>
            ) : (
              <p className="text-[12px] text-muted">That’s the most: 4. Remove one to pick another.</p>
            )}
          </section>

          {/* Section 7: Social links */}
          <section id="section-socials" className="scroll-mt-24 space-y-4 border-t border-line pt-8">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[18px] font-bold text-ink">Social links</h2>
                <span className="text-[12px] text-muted">Optional</span>
              </div>
              <p className="mt-1 text-[13px] text-muted">Where people can follow the app.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                { key: "x", label: "X", placeholder: "@yourapp" },
                { key: "bluesky", label: "Bluesky", placeholder: "yourapp.bsky.social" },
                { key: "threads", label: "Threads", placeholder: "@yourapp" },
                { key: "mastodon", label: "Mastodon", placeholder: "https://mastodon.social/@yourapp" },
                { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/yourapp" },
                { key: "github", label: "GitHub", placeholder: "yourname or a link" },
                { key: "discord", label: "Discord", placeholder: "https://discord.gg/..." },
                { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@yourapp" },
              ].map((s) => (
                <div key={s.key}>
                  <label className="block text-[13px] font-medium text-ink">{s.label}</label>
                  <input
                    type="text"
                    value={socialLinks[s.key] ?? ""}
                    onChange={(e) =>
                      setSocialLinks((prev) => ({ ...prev, [s.key]: e.target.value }))
                    }
                    placeholder={s.placeholder}
                    className="mt-1.5 h-10 w-full rounded-xl bg-surface-2 px-3 text-[13.5px] text-ink placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
                  />
                </div>
              ))}
            </div>
          </section>

          <section id="section-deal" className="scroll-mt-24 space-y-5 border-t border-line pt-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-bold text-ink">Member deal</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Optional exclusive discount for logged-in PickMacApps members. Shown on your app page and on Deals.
                </p>
              </div>
              {(dealOffer.trim() || dealCode.trim() || dealEndsAt.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setDealOffer("");
                    setDealCode("");
                    setDealEndsAt("");
                  }}
                  className="shrink-0 rounded-full border border-line px-3 py-1 text-[12px] font-medium text-muted transition hover:border-line-2 hover:text-ink cursor-pointer"
                >
                  Clear deal
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[13px] font-medium text-ink">
                    1. Discount offer
                  </label>
                  <span className="text-[11.5px] text-faint">{dealOffer.length}/40</span>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  value={dealOffer}
                  onChange={(e) => setDealOffer(e.target.value)}
                  placeholder="e.g. 30% off or Launch Offer on PickMacApps"
                  className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    "10% off",
                    "20% off",
                    "30% off",
                    "50% off",
                    "Launch Offer on PickMacApps",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDealOffer(preset)}
                      className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition cursor-pointer ${
                        dealOffer === preset
                          ? "border-accent bg-accent/10 text-accent"
                          : "border-line bg-surface-2/70 text-muted hover:text-ink"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-ink">
                  2. Coupon code
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={dealCode}
                  onChange={(e) => setDealCode(e.target.value)}
                  placeholder="e.g. PICKMACAPPS30"
                  className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 font-mono text-[13.5px] text-ink placeholder:font-sans placeholder:text-muted/60 outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["PICKMACAPPS10", "PICKMACAPPS30", "PICKMACAPPS50"].map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setDealCode(example)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                        dealCode === example
                          ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300"
                          : "border-line bg-surface-2/70 text-muted hover:text-ink"
                      }`}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-w-xs">
              <div className="flex items-center gap-2 text-[13px]">
                <label className="font-medium text-ink">Deal ends</label>
                <span className="text-muted">Optional (blank = Never expires)</span>
              </div>
              <input
                type="date"
                value={dealEndsAt}
                onChange={(e) => setDealEndsAt(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none focus:bg-canvas focus:ring-2 focus:ring-accent"
              />
            </div>
          </section>

          {!isLive && !isAdmin && (
            <section id="submission-speed" className="scroll-mt-24 space-y-4">
              <div>
                <h2 className="text-[18px] font-bold tracking-tight text-ink">
                  Submission speed
                </h2>
                <p className="mt-1 text-[13px] text-muted">
                  Choose one option below to enable Submit for review.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setSubmissionChoice("free")}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition cursor-pointer ${
                    submissionChoice === "free" || submissionChoice === "no_badge"
                      ? "border-accent bg-accent/10 ring-1 ring-accent"
                      : "border-line bg-surface hover:border-line-2"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-ink">
                      Free Submission
                    </span>
                    <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                      $0 + badge
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-muted">
                    Scheduled for{" "}
                    <span className="font-semibold text-ink">
                      {nextFreeSlotLabel || "next open day"}
                    </span>{" "}
                    (max 3/day). Requires dofollow badge — or pay{" "}
                    <span className="font-semibold text-ink">{fastTrackPriceLabel || "$2"}</span>{" "}
                    once to skip badge.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSubmissionChoice("fast_track")}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition cursor-pointer ${
                    submissionChoice === "fast_track"
                      ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500"
                      : "border-line bg-surface hover:border-line-2"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      <Zap className="h-4 w-4 text-amber-500 fill-current" />
                      Weekly Featured
                    </span>
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                      {featuredWeekPriceLabel || "$7/wk"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-muted">
                    7 days across Hero, sidebar, /apps &amp; Blog (3-slot cap), Golden badge, dofollow backlink &amp; no badge required ever.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSubmissionChoice("featured")}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition cursor-pointer ${
                    submissionChoice === "featured"
                      ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500"
                      : "border-line bg-surface hover:border-line-2"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Monthly Featured
                    </span>
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                      {featuredMonthPriceLabel || "Monthly"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-muted">
                    30 days in Hero showcase + /apps + App &amp; Blog pages, Golden badge, dofollow, shoutout &amp; no badge required ever.
                  </p>
                </button>
              </div>

              {submissionChoice === "free" || submissionChoice === "no_badge" ? (
                <div className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-bold text-ink">
                        {submissionChoice === "no_badge"
                          ? `No-Badge Listing selected (${fastTrackPriceLabel || "$2"} one-time)`
                          : "Add the PickMacApps badge to submit free"}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-muted">
                        {submissionChoice === "no_badge"
                          ? `Fill in all details above and click "Pay & Submit (${fastTrackPriceLabel || "$2"})" below to complete payment.`
                          : `Paste this dofollow badge snippet on ${website || "your website"}, then verify below — or select Skip badge (${fastTrackPriceLabel || "$2"}) to pay & submit without a badge.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSubmissionChoice(submissionChoice === "no_badge" ? "free" : "no_badge")
                      }
                      className={`shrink-0 rounded-full border px-4 py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                        submissionChoice === "no_badge"
                          ? "border-amber-500 bg-amber-500 text-zinc-950 ring-2 ring-amber-500/40"
                          : "border-amber-500/40 bg-amber-500/15 text-amber-500 hover:bg-amber-500/25"
                      }`}
                    >
                      {submissionChoice === "no_badge"
                        ? `✓ Skip badge selected (${fastTrackPriceLabel || "$2"})`
                        : `Skip badge — ${fastTrackPriceLabel || "$2"} once`}
                    </button>
                  </div>

                  {submissionChoice === "free" && (
                  <>

                  <div className="flex gap-2">
                    {(["light", "dark"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBadgeTheme(t)}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium capitalize cursor-pointer ${
                          badgeTheme === t ? "bg-ink text-canvas" : "bg-surface-2 text-body"
                        }`}
                      >
                        {t} site
                      </button>
                    ))}
                  </div>

                  <div
                    className={`flex items-center justify-center rounded-xl border p-4 ${
                      badgeTheme === "light"
                        ? "border-black/10 bg-white"
                        : "border-white/10 bg-[#14161c]"
                    }`}
                  >
                    <OptimizedImage
                      src={badgeSvgPath}
                      alt="Featured on PickMacApps"
                      width={220}
                      height={54}
                      className="h-[46px] w-auto"
                    />
                  </div>

                  <div className="overflow-hidden rounded-xl bg-[#111318] text-white">
                    <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-1.5 text-[11px] text-white/60">
                      <span>HTML snippet</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(badgeHtml);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-white/20 cursor-pointer"
                      >
                        {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? "Copied" : "Copy code"}
                      </button>
                    </div>
                    <pre className="overflow-x-auto p-3 font-mono text-[11.5px] text-white/90">
                      {badgeHtml}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleCheckBadge()}
                      disabled={checkingBadge || !website.trim()}
                      className="rounded-full bg-accent px-4 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                    >
                      {checkingBadge ? "Checking…" : badgeOk ? "Badge verified ✓" : "Check badge on my site"}
                    </button>
                    {badgeMsg && (
                      <span className={`text-[12.5px] font-medium ${badgeOk ? "text-emerald-500" : "text-amber-500"}`}>
                        {badgeMsg}
                      </span>
                    )}
                  </div>
                  </>
                  )}
                </div>
              ) : null}
            </section>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-30 mt-8 border-t border-line bg-canvas/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="text-[13px] font-medium text-muted">
            {isLive ? (
              <span className="text-emerald-500">
                Live listing — changes go public as soon as you save
              </span>
            ) : missingItems.length > 0 ? (
              <span>
                {missingItems.length} left: {missingItems.join(", ")}
              </span>
            ) : !isAdmin && !submissionChoice ? (
              <span className="text-amber-500">
                Select Free, Weekly Featured, or Monthly Featured above to submit
              </span>
            ) : !isAdmin && submissionChoice === "free" && !badgeOk ? (
              <span className="text-amber-500">
                Verify the PickMacApps badge above — or pay {fastTrackPriceLabel || "$2"} to skip it
              </span>
            ) : (
              <span className="text-emerald-500">Ready to submit for review</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {!isLive && (
              <button
                type="button"
                onClick={() => saveListing("save")}
                disabled={saving || publishing || fastTracking}
                className="rounded-full border border-line bg-surface px-4 py-2 text-[13.5px] font-semibold text-ink transition hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Saving…" : "Save draft"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLive) {
                  void saveListing("save");
                } else if (!isAdmin && submissionChoice === "no_badge") {
                  void handleNoBadgeSubmit();
                } else if (!isAdmin && submissionChoice === "fast_track") {
                  void handleFeaturedSubmit("week");
                } else if (!isAdmin && submissionChoice === "featured") {
                  void handleFeaturedSubmit("month");
                } else {
                  void saveListing("publish");
                }
              }}
              disabled={
                saving ||
                publishing ||
                fastTracking ||
                payingNoBadge ||
                (!isLive &&
                  !isAdmin &&
                  (missingItems.length > 0 ||
                    !submissionChoice ||
                    (submissionChoice === "free" && !badgeOk)))
              }
              className={`rounded-full px-5 py-2 text-[13.5px] font-semibold transition disabled:opacity-50 cursor-pointer ${
                !isLive && !isAdmin && (submissionChoice === "featured" || submissionChoice === "fast_track" || submissionChoice === "no_badge")
                  ? "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                  : "bg-accent text-white hover:bg-accent-hover"
              }`}
            >
              {isLive
                ? saving
                  ? "Saving…"
                  : "Save changes"
                : payingNoBadge || fastTracking
                  ? "Redirecting to payment…"
                  : publishing
                    ? "Submitting…"
                    : !isAdmin && submissionChoice === "no_badge"
                      ? `Pay & Submit (${fastTrackPriceLabel || "$2"})`
                      : !isAdmin && submissionChoice === "fast_track"
                        ? `Pay & Submit (${featuredWeekPriceLabel || "$7/wk"})`
                        : !isAdmin && submissionChoice === "featured"
                          ? `Pay & Submit (${featuredMonthPriceLabel || "Monthly"})`
                          : "Submit for review"}
            </button>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-line bg-canvas p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {icon && (
                  <OptimizedImage
                    src={icon}
                    alt={appName}
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-2xl border border-line object-cover"
                  />
                )}
                <div>
                  <h3 className="text-[20px] font-bold text-ink">{appName}</h3>
                  <p className="text-[13.5px] text-muted">{tagline}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 whitespace-pre-line text-[14px] leading-relaxed text-body">
              {description || "No description yet."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[12px] text-muted">
              <span className="rounded-full bg-surface-2 px-3 py-1">{macosVersion}</span>
              <span className="rounded-full bg-surface-2 px-3 py-1">
                {appleSilicon ? "Apple Silicon & Universal" : "Intel"}
              </span>
              {pricing !== "free" && formatUsdPriceLabel(priceLabel) && (
                <span className="rounded-full bg-surface-2 px-3 py-1">{formatUsdPriceLabel(priceLabel)}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
