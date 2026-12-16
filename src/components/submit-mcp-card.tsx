"use client";

import { useEffect, useState } from "react";
import { Check, ChevronRight, Copy, Sparkles, X } from "lucide-react";
import { useToast } from "@/components/toast";

function ClaudeSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="#D97757" aria-hidden="true">
      <path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z" />
    </svg>
  );
}

function ChatGptSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="#10A37F" aria-hidden="true">
      <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.2 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.08zm-9.02 12.6a4.47 4.47 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.06v5.58a4.5 4.5 0 0 1-4.49 4.49zM3.6 18.3a4.47 4.47 0 0 1-.53-3.02l.14.09 4.78 2.75a.78.78 0 0 0 .79 0l5.84-3.37v2.33a.08.08 0 0 1-.03.07l-4.84 2.79a4.5 4.5 0 0 1-6.15-1.64zM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9zm16.6 3.86-5.83-3.39 2.01-1.16a.08.08 0 0 1 .08 0l4.83 2.79a4.5 4.5 0 0 1-.7 8.12v-5.68a.79.79 0 0 0-.39-.68zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.8.8 0 0 0-.39.68zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z" />
    </svg>
  );
}

function CodexSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="4" />
      <path d="m8 10 3 2-3 2M13 14h3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CursorSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ink" fill="currentColor" aria-hidden="true">
      <path d="M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.3 6.8 3.77-6.8 3.78-6.8-3.78L12 4.3zm-7 5.47 6 3.33v6.56l-6-3.33V9.77zm14 6.56-6 3.33V13.1l6-3.33v6.56z" />
    </svg>
  );
}

function CopyButton({ text, label = "Copy", dark = false }: { text: string; label?: string; dark?: boolean }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // ignore
        }
      }}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition cursor-pointer ${
        dark
          ? "bg-white/10 text-white hover:bg-white/20"
          : "border border-line bg-surface text-ink hover:bg-surface-2"
      }`}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

export function SubmitMcpCard({
  initialToken = null,
  initialCreatedAt = null,
  initialLastUsedAt = null,
  inModal = false,
}: {
  initialToken?: string | null;
  initialCreatedAt?: string | null;
  initialLastUsedAt?: string | null;
  inModal?: boolean;
}) {
  const { toast } = useToast();
  const [token, setToken] = useState<string | null>(initialToken);
  const [createdAt, setCreatedAt] = useState<string | null>(initialCreatedAt);
  const [lastUsedAt, setLastUsedAt] = useState<string | null>(initialLastUsedAt);
  const [origin, setOrigin] = useState("https://pickmacapps.store");

  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [openAgent, setOpenAgent] = useState<"claude" | "chatgpt" | "codex" | "cursor" | null>("claude");
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      if (host !== "localhost" && host !== "127.0.0.1") {
        setOrigin(window.location.origin);
      }
    }
  }, []);

  const mcpUrl = token ? `${origin}/mcp/${token}` : `${origin}/mcp/your-link`;

  const handleCreateOrRotate = async () => {
    setError("");
    setCreating(true);
    try {
      const res = await fetch("/api/mcp-link", { method: "POST" });
      const json = (await res.json()) as {
        token?: string;
        createdAt?: string;
        lastUsedAt?: string | null;
        error?: string;
      };
      if (!res.ok || !json.token) {
        setError(json.error || "Could not create MCP link.");
        return;
      }
      setToken(json.token);
      setCreatedAt(json.createdAt ?? new Date().toISOString());
      setLastUsedAt(json.lastUsedAt ?? null);
      setConfirmRotate(false);
      toast.success("MCP link created.");
    } catch {
      setError("Network error while creating MCP link.");
    } finally {
      setCreating(false);
    }
  };

  const handleTurnOff = async () => {
    setError("");
    setRevoking(true);
    try {
      const res = await fetch("/api/mcp-link", { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setError(json.error || "Could not turn off MCP link.");
        return;
      }
      setToken(null);
      setCreatedAt(null);
      setLastUsedAt(null);
      setConfirmRotate(false);
      toast.success("MCP link turned off.");
    } catch {
      setError("Network error while turning off MCP link.");
    } finally {
      setRevoking(false);
    }
  };

  const formattedMadeDate = createdAt
    ? new Date(createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const cursorDeeplink = token
    ? `cursor://anysphere.cursor-deeplink/mcp/install?name=PickMacApps&config=${encodeURIComponent(
        typeof window !== "undefined" ? btoa(JSON.stringify({ url: mcpUrl })) : "",
      )}`
    : "";

  const codexSnippet = `[mcp_servers.pickmacapps]\nurl = "${mcpUrl}"`;
  const cursorSnippet = JSON.stringify(
    { mcpServers: { pickmacapps: { url: mcpUrl } } },
    null,
    2,
  );

  return (
    <section
      id="mcp"
      aria-label="Submit with your AI agent"
      className={`${inModal ? "" : "mt-10 "}rounded-3xl border border-line bg-surface p-6 sm:p-7`}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
          <Sparkles className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-[18px] font-bold tracking-tight text-ink">
            Submit with your AI agent
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
            Add your MCP link to Claude, ChatGPT, Codex or Cursor and ask it to list your app. It fills in the listing, adds the screenshots and submits it for you, and it’s reviewed like any other.
          </p>
        </div>
      </div>

      {/* Your MCP link */}
      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">Your MCP link</p>

        {!token ? (
          <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-line bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13.5px] text-muted">
              Make your link, then add it to your agent.
            </span>
            <button
              type="button"
              onClick={handleCreateOrRotate}
              disabled={creating}
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {creating ? "Creating…" : "Create MCP link"}
            </button>
          </div>
        ) : (
          <div className="mt-2 space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas px-3.5 py-2.5">
              <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink">
                {mcpUrl}
              </code>
              <CopyButton text={mcpUrl} />
            </div>

            <p className="text-[12px] text-muted">
              Keep it to yourself: anyone with it can list apps as you.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[12px] text-muted">
              <span>
                Made {formattedMadeDate} ·{" "}
                {lastUsedAt
                  ? `last used ${new Date(lastUsedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}`
                  : "not used yet"}
              </span>

              <div className="flex items-center gap-3">
                {!confirmRotate ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRotate(true)}
                    className="font-medium text-ink transition hover:text-accent cursor-pointer"
                  >
                    Make a new link
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span className="text-amber-500">The old link stops working.</span>
                    <button
                      type="button"
                      onClick={handleCreateOrRotate}
                      disabled={creating}
                      className="font-semibold text-accent hover:underline cursor-pointer"
                    >
                      {creating ? "Making…" : "Make a new link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRotate(false)}
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleTurnOff}
                  disabled={revoking}
                  className="font-medium text-rose-500 transition hover:underline cursor-pointer"
                >
                  {revoking ? "Turning off…" : "Turn off"}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && <p className="mt-2 text-[12.5px] text-rose-500">{error}</p>}
      </div>

      {/* How to add it accordion */}
      <div className="mt-5 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => setHowOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        >
          <span className="text-[13.5px] font-semibold text-ink">How to add it</span>
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1.5">
              <ClaudeSmallIcon />
              <ChatGptSmallIcon />
              <CodexSmallIcon />
              <CursorSmallIcon />
            </span>
            <ChevronRight
              className={`h-4 w-4 text-muted transition-transform ${howOpen ? "rotate-90" : ""}`}
            />
          </span>
        </button>

        {howOpen && (
          <div className="mt-4 space-y-2.5">
            {/* Claude */}
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setOpenAgent(openAgent === "claude" ? null : "claude")}
                className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-ink">
                  <ClaudeSmallIcon />
                  Claude
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  Settings, then Connectors
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${openAgent === "claude" ? "rotate-90" : ""}`}
                  />
                </span>
              </button>
              {openAgent === "claude" && (
                <div className="border-t border-line px-4 py-3.5 text-[13px] text-body space-y-2">
                  <ol className="list-decimal space-y-1 pl-4">
                    <li>In Claude, open Settings, then Connectors.</li>
                    <li>Choose Add custom connector, name it PickMacApps and paste your link as the URL.</li>
                    <li>In a chat, turn PickMacApps on from the tools menu.</li>
                  </ol>
                  <p className="pt-1 text-[12px] font-medium text-muted">Or in Claude Code</p>
                  <div className="overflow-hidden rounded-xl bg-[#111318] text-white">
                    <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/60">
                      <span>Terminal</span>
                      <CopyButton
                        text={`claude mcp add --transport http pickmacapps ${mcpUrl}`}
                        dark
                      />
                    </div>
                    <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px]">
                      $ claude mcp add --transport http pickmacapps {mcpUrl}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* ChatGPT */}
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setOpenAgent(openAgent === "chatgpt" ? null : "chatgpt")}
                className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-ink">
                  <ChatGptSmallIcon />
                  ChatGPT
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  Developer mode
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${openAgent === "chatgpt" ? "rotate-90" : ""}`}
                  />
                </span>
              </button>
              {openAgent === "chatgpt" && (
                <div className="border-t border-line px-4 py-3.5 text-[13px] text-body">
                  <ol className="list-decimal space-y-1 pl-4">
                    <li>In ChatGPT, open Settings, then Apps, and turn on Developer mode under Advanced settings.</li>
                    <li>Create an app named PickMacApps, paste your link as its MCP server URL, and choose No authentication.</li>
                    <li>In a chat, add PickMacApps from the tools menu.</li>
                  </ol>
                </div>
              )}
            </div>

            {/* Codex */}
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setOpenAgent(openAgent === "codex" ? null : "codex")}
                className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-ink">
                  <CodexSmallIcon />
                  Codex
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  config.toml
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${openAgent === "codex" ? "rotate-90" : ""}`}
                  />
                </span>
              </button>
              {openAgent === "codex" && (
                <div className="border-t border-line px-4 py-3.5 text-[13px] text-body space-y-2">
                  <p>Add this to your Codex settings file, then start Codex again.</p>
                  <div className="overflow-hidden rounded-xl bg-[#111318] text-white">
                    <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/60">
                      <span>~/.codex/config.toml</span>
                      <CopyButton text={codexSnippet} dark />
                    </div>
                    <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px]">
                      {codexSnippet}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Cursor */}
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setOpenAgent(openAgent === "cursor" ? null : "cursor")}
                className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-ink">
                  <CursorSmallIcon />
                  Cursor
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  One click
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${openAgent === "cursor" ? "rotate-90" : ""}`}
                  />
                </span>
              </button>
              {openAgent === "cursor" && (
                <div className="border-t border-line px-4 py-3.5 text-[13px] text-body space-y-2.5">
                  {cursorDeeplink && (
                    <a
                      href={cursorDeeplink}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-canvas transition hover:opacity-90"
                    >
                      <CursorSmallIcon />
                      Add to Cursor
                    </a>
                  )}
                  <p className="text-[12px] font-medium text-muted">Or add it by hand</p>
                  <div className="overflow-hidden rounded-xl bg-[#111318] text-white">
                    <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/60">
                      <span>~/.cursor/mcp.json</span>
                      <CopyButton text={cursorSnippet} dark />
                    </div>
                    <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px]">
                      {cursorSnippet}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Then ask prompt bar */}
            <div className="pt-2">
              <p className="mb-1.5 text-[12px] font-medium text-muted">Then ask</p>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-accent/10 px-3.5 py-2.5 ring-1 ring-accent/25">
                <code className="min-w-0 flex-1 truncate text-[13px] font-medium text-accent">
                  List my app on PickMacApps: https://yourapp.com
                </code>
                <CopyButton text="List my app on PickMacApps: https://yourapp.com" />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}


export function SubmitWithAiModalButton({
  initialToken = null,
  initialCreatedAt = null,
  initialLastUsedAt = null,
}: {
  initialToken?: string | null;
  initialCreatedAt?: string | null;
  initialLastUsedAt?: string | null;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-[13.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2 sm:w-auto cursor-pointer"
      >
        <Sparkles className="h-4 w-4 text-violet-500" />
        <span>Submit with AI agent</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute top-4 right-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas text-muted transition hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <SubmitMcpCard
              initialToken={initialToken}
              initialCreatedAt={initialCreatedAt}
              initialLastUsedAt={initialLastUsedAt}
              inModal
            />
          </div>
        </div>
      )}
    </>
  );
}
