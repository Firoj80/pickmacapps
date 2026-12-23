const TELEGRAM_API_BASE = "https://api.telegram.org";

function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (envUrl && !/localhost|127\.0\.0\.1/.test(envUrl)) return envUrl;
  return "https://pickmacapps.store";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function getTelegramConfig(): {
  botToken: string;
  chatId: string;
  webhookSecret: string;
} | null {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim() || "";
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || "";
  if (!botToken || !chatId) return null;
  return { botToken, chatId, webhookSecret };
}

interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

async function callTelegramApi(
  botToken: string,
  method: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`Telegram API ${method} failed (${res.status}):`, body);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Telegram API ${method} network error:`, error);
    return false;
  }
}

export async function sendTelegramMessage(
  htmlText: string,
  inlineKeyboard?: InlineButton[][],
): Promise<boolean> {
  const cfg = getTelegramConfig();
  if (!cfg) return false;

  const payload: Record<string, unknown> = {
    chat_id: cfg.chatId,
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (inlineKeyboard && inlineKeyboard.length > 0) {
    payload.reply_markup = { inline_keyboard: inlineKeyboard };
  }

  return callTelegramApi(cfg.botToken, "sendMessage", payload);
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text: string,
  showAlert = false,
): Promise<boolean> {
  const cfg = getTelegramConfig();
  if (!cfg) return false;
  return callTelegramApi(cfg.botToken, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert,
  });
}

export async function editTelegramMessage(
  chatId: string | number,
  messageId: number,
  htmlText: string,
): Promise<boolean> {
  const cfg = getTelegramConfig();
  if (!cfg) return false;
  return callTelegramApi(cfg.botToken, "editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });
}

export async function notifyUserRegistered(params: {
  name: string;
  username: string;
  email: string;
  method: string;
}): Promise<void> {
  const methodLabel = params.method
    ? params.method.charAt(0).toUpperCase() + params.method.slice(1)
    : "Email";

  const lines = [
    "👤 <b>New User Registered</b>",
    "",
    `<b>Name:</b> ${escapeHtml(params.name || "—")}`,
    `<b>Username:</b> @${escapeHtml(params.username || "—")}`,
    `<b>Email:</b> ${escapeHtml(params.email || "—")}`,
    `<b>Method:</b> ${escapeHtml(methodLabel)}`,
  ];

  await sendTelegramMessage(lines.join("\n"));
}

export async function notifySubmissionPending(params: {
  id: string;
  appName: string;
  tagline?: string;
  website?: string;
  categoryName?: string;
  pricing?: string;
  priceLabel?: string | null;
  submitterEmail?: string;
  source?: "web" | "mcp";
  submissionTier?: "free" | "fast_track";
  scheduledFor?: string | null;
}): Promise<void> {
  const siteUrl = getSiteUrl();
  const priceDisplay = params.priceLabel || params.pricing || "free";
  const sourceLabel = params.source === "mcp" ? "AI Agent (MCP)" : "Web Form";
  const isFastTrack = params.submissionTier === "fast_track";
  const scheduledLabel =
    !isFastTrack && params.scheduledFor
      ? new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(params.scheduledFor))
      : "";

  const lines = [
    isFastTrack
      ? "⚡ <b>New FAST TRACK Submission (Review 2–5h)</b>"
      : "📦 <b>New Free App Submission</b>",
    "",
    `<b>App:</b> ${escapeHtml(params.appName)}`,
    params.tagline ? `<b>Tagline:</b> ${escapeHtml(params.tagline)}` : "",
    params.categoryName ? `<b>Category:</b> ${escapeHtml(params.categoryName)}` : "",
    `<b>Pricing:</b> ${escapeHtml(priceDisplay)}`,
    scheduledLabel ? `<b>Scheduled:</b> ${escapeHtml(scheduledLabel)}` : "",
    params.website ? `<b>Website:</b> ${escapeHtml(params.website)}` : "",
    params.submitterEmail ? `<b>By:</b> ${escapeHtml(params.submitterEmail)}` : "",
    `<b>Source:</b> ${sourceLabel}`,
    `<b>ID:</b> <code>${escapeHtml(params.id)}</code>`,
  ].filter(Boolean);

  await sendTelegramMessage(lines.join("\n"), [
    [
      { text: "✅ Approve", callback_data: `approve:${params.id}` },
      { text: "❌ Reject", callback_data: `reject:${params.id}` },
    ],
    [{ text: "Open Admin Panel", url: `${siteUrl}/meadmin` }],
  ]);
}

export async function notifyPaidAppAutoApproved(params: {
  appName: string;
  slug: string;
  plan: string;
  amountMinor: number;
  currency: string;
  autoApproved: boolean;
}): Promise<void> {
  const siteUrl = getSiteUrl();
  const amountFormatted =
    params.amountMinor === 0
      ? "$0 (100% coupon)"
      : `$${(params.amountMinor / 100).toFixed(2)} ${params.currency}`;
  const heading = params.autoApproved
    ? "💰 <b>Paid App Auto-Approved & Featured</b>"
    : "💰 <b>Paid Featured Launch Booked</b>";

  const lines = [
    heading,
    "",
    `<b>App:</b> ${escapeHtml(params.appName)}`,
    `<b>Plan:</b> ${escapeHtml(params.plan)}`,
    `<b>Amount:</b> ${escapeHtml(amountFormatted)}`,
    `<b>Live URL:</b> ${siteUrl}/apps/${encodeURIComponent(params.slug)}`,
  ];

  await sendTelegramMessage(lines.join("\n"));
}


export async function notifyClaimPending(params: {
  claimId: string;
  appName: string;
  appSlug?: string;
  claimUrl: string;
  claimantEmail?: string;
}): Promise<void> {
  const siteUrl = getSiteUrl();
  const appUrl = params.appSlug
    ? `${siteUrl}/apps/${encodeURIComponent(params.appSlug)}`
    : "";

  const lines = [
    "🏷️ <b>New App Claim Request</b>",
    "",
    `<b>App:</b> ${escapeHtml(params.appName)}`,
    appUrl ? `<b>Listing:</b> ${appUrl}` : "",
    `<b>Proof URL:</b> ${escapeHtml(params.claimUrl)}`,
    params.claimantEmail ? `<b>By:</b> ${escapeHtml(params.claimantEmail)}` : "",
    `<b>Claim ID:</b> <code>${escapeHtml(params.claimId)}</code>`,
  ].filter(Boolean);

  await sendTelegramMessage(lines.join("\n"), [
    [
      { text: "✅ Approve Claim", callback_data: `claim_approve:${params.claimId}` },
      { text: "❌ Reject Claim", callback_data: `claim_reject:${params.claimId}` },
    ],
    [{ text: "Open Admin Panel", url: `${siteUrl}/meadmin` }],
  ]);
}
