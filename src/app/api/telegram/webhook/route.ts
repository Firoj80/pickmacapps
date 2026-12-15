import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import {
  answerTelegramCallback,
  editTelegramMessage,
  getTelegramConfig,
  sendTelegramMessage,
} from "@/lib/telegram";
import {
  approveSubmissionById,
  rejectSubmissionById,
} from "@/lib/submission-moderation";

interface TelegramCallbackQuery {
  id: string;
  data?: string;
  message?: {
    message_id: number;
    text?: string;
    chat?: {
      id: number | string;
      username?: string;
    };
  };
}

interface TelegramUpdate {
  callback_query?: TelegramCallbackQuery;
}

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

export async function GET() {
  const cfg = getTelegramConfig();
  return NextResponse.json({
    ok: true,
    botConfigured: Boolean(cfg?.botToken && cfg?.chatId),
    webhookSecretConfigured: Boolean(cfg?.webhookSecret),
  });
}

export async function POST(request: Request) {
  const cfg = getTelegramConfig();
  if (!cfg || !cfg.webhookSecret) {
    return NextResponse.json(
      { error: "Telegram webhook is not configured." },
      { status: 500 },
    );
  }

  const secretHeader =
    request.headers.get("x-telegram-bot-api-secret-token")?.trim() || "";
  if (secretHeader !== cfg.webhookSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const callbackQuery = update.callback_query;
  if (!callbackQuery) {
    return NextResponse.json({ ok: true });
  }

  const chatId = callbackQuery.message?.chat?.id;
  const chatUsername = callbackQuery.message?.chat?.username;
  const isAuthorizedChat =
    String(chatId ?? "") === cfg.chatId ||
    (cfg.chatId.startsWith("@") &&
      typeof chatUsername === "string" &&
      chatUsername.toLowerCase() === cfg.chatId.slice(1).toLowerCase());
  if (!isAuthorizedChat) {
    await answerTelegramCallback(callbackQuery.id, "Unauthorized chat.", true);
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rawData = callbackQuery.data || "";
  const match = /^(approve|reject):([0-9a-fA-F-]{8,})$/.exec(rawData);
  if (!match) {
    await answerTelegramCallback(callbackQuery.id, "Unknown action.");
    return NextResponse.json({ ok: true });
  }

  const [, action, submissionId] = match;
  const db = createSupabaseServiceClient();
  if (!db) {
    await answerTelegramCallback(
      callbackQuery.id,
      "Supabase service client is not configured.",
      true,
    );
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  const result =
    action === "approve"
      ? await approveSubmissionById(db, submissionId)
      : await rejectSubmissionById(db, submissionId);

  const messageId = callbackQuery.message?.message_id;
  const originalText = callbackQuery.message?.text
    ? escapeHtml(callbackQuery.message.text)
    : `Submission <code>${escapeHtml(submissionId)}</code>`;

  if (!result.ok) {
    await answerTelegramCallback(callbackQuery.id, result.error, true);
    if (messageId && chatId !== undefined) {
      await editTelegramMessage(
        chatId,
        messageId,
        `${originalText}\n\n⚠️ <b>Action failed:</b> ${escapeHtml(result.error)}`,
      );
    }
    return NextResponse.json({ ok: false, error: result.error });
  }

  if (result.status === "approved") {
    const liveUrl = `${getSiteUrl()}/apps/${encodeURIComponent(result.slug)}`;
    const toastMsg = result.alreadyApproved
      ? "Already approved!"
      : `Approved & published ${result.appName}!`;
    await answerTelegramCallback(callbackQuery.id, toastMsg);
    if (messageId && chatId !== undefined) {
      await editTelegramMessage(
        chatId,
        messageId,
        `${originalText}\n\n✅ <b>Approved & Published</b>\n${liveUrl}`,
      );
    }
    if (!result.alreadyApproved) {
      await sendTelegramMessage(
        [
          "✅ <b>App Approved & Published</b>",
          "",
          `<b>App:</b> ${escapeHtml(result.appName)}`,
          `<b>Live URL:</b> ${liveUrl}`,
        ].join("\n"),
      );
    }
    return NextResponse.json({ ok: true, status: "approved", slug: result.slug });
  }

  const toastMsg = result.alreadyRejected
    ? "Already rejected!"
    : `Rejected ${result.appName}.`;
  await answerTelegramCallback(callbackQuery.id, toastMsg);
  if (messageId && chatId !== undefined) {
    await editTelegramMessage(
      chatId,
      messageId,
      `${originalText}\n\n❌ <b>Rejected</b>`,
    );
  }
  return NextResponse.json({ ok: true, status: "rejected" });
}
