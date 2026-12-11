export interface AgentPromptItem {
  slug: string;
  section: "YOUR LISTING" | "YOUR WEBSITE" | "YOUR APP" | "YOUR RELEASE";
  sectionTitle: string;
  sectionSubtitle: string;
  title: string;
  summary: string;
  prompt: string;
}

export const PROMPT_SECTIONS: Array<{
  eyebrow: AgentPromptItem["section"];
  title: string;
  subtitle: string;
}> = [
  {
    eyebrow: "YOUR LISTING",
    title: "The facts, from the code",
    subtitle: "So the listing is right without typing it.",
  },
  {
    eyebrow: "YOUR WEBSITE",
    title: "What PickMacApps’s site has, for yours",
    subtitle: "Readable by AI, structured data, and the badge.",
  },
  {
    eyebrow: "YOUR APP",
    title: "A second pair of eyes on the app",
    subtitle: "Security and privacy, accessibility, and the next macOS.",
  },
  {
    eyebrow: "YOUR RELEASE",
    title: "When a version ships",
    subtitle: "Release notes people read.",
  },
];

export const AGENT_PROMPTS: AgentPromptItem[] = [
  {
    slug: "write-my-listing",
    section: "YOUR LISTING",
    sectionTitle: "The facts, from the code",
    sectionSubtitle: "So the listing is right without typing it.",
    title: "Write my PickMacApps listing",
    summary:
      "Drafts every field of a listing from the code and the site, with nothing invented, ready to list with your MCP link.",
    prompt: `Read this Mac app’s codebase and marketing site, then draft every field needed for a PickMacApps listing without inventing any feature, price, or system requirement:

1. Name (max 40 chars)
2. Tagline (one plain line, max 60 chars)
3. Description (2–4 clear paragraphs: what it does, who it’s for, privacy/offline behavior, pricing & requirements)
4. Minimum macOS version (verify from Info.plist / project.pbxproj / Package.swift)
5. Apple Silicon / Intel support
6. Pricing model (Free, Freemium, One-time purchase, Subscription) + exact price
7. Primary category and up to 2 secondary categories
8. Works offline? Open source?

If my PickMacApps MCP server is connected, ask me before submitting the draft.`,
  },
  {
    slug: "check-my-requirements",
    section: "YOUR LISTING",
    sectionTitle: "The facts, from the code",
    sectionSubtitle: "So the listing is right without typing it.",
    title: "Check what my app needs",
    summary:
      "Reads the Xcode project for the minimum macOS, Apple silicon, notarization and languages, and compares it with what the site says.",
    prompt: `Inspect the Xcode project, Info.plist, entitlements, and localization files in this repository. Report:
- Minimum deployment target (MACOSX_DEPLOYMENT_TARGET / LSMinimumSystemVersion)
- Architectures (arm64, x86_64, universal)
- Supported localizations (.lproj / Localizable.xcstrings)
- Hardened Runtime & notarization setup in build/release scripts

Compare those facts against the website copy in this repo and list any mismatches. Do not edit files until I approve.`,
  },
  {
    slug: "ai-readable-site",
    section: "YOUR WEBSITE",
    sectionTitle: "What PickMacApps’s site has, for yours",
    sectionSubtitle: "Readable by AI, structured data, and the badge.",
    title: "Make my app’s site readable by AI",
    summary:
      "A Markdown copy of every page, llms.txt, llms-full.txt, ai.txt and crawler rules, as pickmacapps.store has.",
    prompt: `Audit this website project and propose a clean plan to make it readable by AI assistants:
1. Add /llms.txt summarizing the app, pricing, requirements, and key URLs.
2. Add /llms-full.txt with complete documentation and FAQ text.
3. Add /ai.txt and ensure robots.txt allows reputable AI crawlers if desired.
4. Provide clean Markdown representations of key product pages.

Show me the plan first and wait for my confirmation before writing files.`,
  },
  {
    slug: "app-structured-data",
    section: "YOUR WEBSITE",
    sectionTitle: "What PickMacApps’s site has, for yours",
    sectionSubtitle: "Readable by AI, structured data, and the badge.",
    title: "Add structured data for my app",
    summary:
      "SoftwareApplication JSON-LD built from the site’s real data: price, macOS version, category, no invented ratings.",
    prompt: `Add a valid schema.org SoftwareApplication JSON-LD block to the main landing page of this Mac app using only real facts present in the codebase/site (name, operatingSystem, applicationCategory, offers.price, offers.priceCurrency, url, downloadUrl). Do NOT add fake aggregateRating or invented reviews. Show the proposed diff first.`,
  },
  {
    slug: "add-the-badge",
    section: "YOUR WEBSITE",
    sectionTitle: "What PickMacApps’s site has, for yours",
    sectionSubtitle: "Readable by AI, structured data, and the badge.",
    title: "Add the PickMacApps badge to my site",
    summary:
      "Puts the badge where the check finds it, in the right version for light and dark, with the link as given.",
    prompt: `Inspect my website’s footer or hero layout and add the PickMacApps badge snippet cleanly so it matches the surrounding theme (light or dark) and preserves the exact link to pickmacapps.store without nofollow. Ask me for my app’s exact PickMacApps badge URL/HTML if not provided yet, and show me the diff before saving.`,
  },
  {
    slug: "security-and-privacy-audit",
    section: "YOUR APP",
    sectionTitle: "A second pair of eyes on the app",
    sectionSubtitle: "Security and privacy, accessibility, and the next macOS.",
    title: "Audit my app’s security and privacy",
    summary:
      "A read-only review of entitlements, the sandbox, secrets, licensing, the updater, network calls and the privacy manifest.",
    prompt: `Perform a read-only security and privacy audit of this macOS app:
1. Review .entitlements (App Sandbox, Hardened Runtime, file/network/accessibility permissions).
2. Search for any hardcoded API keys, tokens, or secrets.
3. Check Sparkle/updater configuration (EdDSA signature, HTTPS feeds).
4. List all outbound network calls and verify PrivacyInfo.xcprivacy declarations match.

Output a prioritized findings report without modifying any code.`,
  },
  {
    slug: "accessibility-pass",
    section: "YOUR APP",
    sectionTitle: "A second pair of eyes on the app",
    sectionSubtitle: "Security and privacy, accessibility, and the next macOS.",
    title: "Make my app accessible",
    summary:
      "Labels, keyboard access, contrast, Reduce Motion and VoiceOver for every control, with what’s left for a designer written down.",
    prompt: `Review all SwiftUI/AppKit views in this Mac app for accessibility:
- Missing accessibilityLabel / accessibilityHint on icon-only buttons
- Keyboard navigation & focus ring support
- Reduce Motion & Increase Contrast handling
- VoiceOver reading order

Propose a step-by-step plan and list any design/contrast decisions that need human review before editing.`,
  },
  {
    slug: "new-macos-ready",
    section: "YOUR APP",
    sectionTitle: "A second pair of eyes on the app",
    sectionSubtitle: "Security and privacy, accessibility, and the next macOS.",
    title: "Get my app ready for the next macOS",
    summary:
      "Deprecations, a universal build, the new permission prompts, strict concurrency where it’s cheap, and a current release script.",
    prompt: `Inspect this macOS project for compatibility with the latest macOS SDKs:
- Deprecated AppKit/SwiftUI/System APIs
- Universal binary (arm64 + x86_64) settings if applicable
- ScreenCaptureKit / TCC permission prompts and Info.plist usage strings
- Swift strict concurrency warnings
- Notarization & DMG stapling in release scripts

Summarize findings and propose a safe upgrade plan first.`,
  },
  {
    slug: "release-notes",
    section: "YOUR RELEASE",
    sectionTitle: "When a version ships",
    sectionSubtitle: "Release notes people read.",
    title: "Write release notes people read",
    summary:
      "Turns the commits since the last tag into notes grouped by what changed for the user, in plain words, with a two-line version to post.",
    prompt: `Run git log from the latest tag to HEAD, ignore internal refactors unless user-visible, and write release notes grouped into:
- New
- Improved
- Fixed

Use plain, concise language focused on what changed for the Mac user, plus a short two-line summary suitable for posting on X.`,
  },
];
