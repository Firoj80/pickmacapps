export interface CategoryDefinition {
  slug: string;
  name: string;
  description: string;
  bgClass: string;
  inNavDropdown?: boolean;
  navOrder?: number;
}

export const ALL_CATEGORIES: CategoryDefinition[] = [
  { slug: "ai-chat-assistants", name: "AI Chat & Assistants", description: "Native macOS chat clients, prompt bars, and quick-access AI assistants.", bgClass: "bg-emerald-500" },
  { slug: "ai-agents", name: "AI Agents", description: "Autonomous Mac agents that automate workflows, research, and desktop tasks.", bgClass: "bg-amber-500", inNavDropdown: true, navOrder: 13 },
  { slug: "coding-agents", name: "Coding Agents", description: "AI-powered coding companions, terminal agents, and IDE copilots for Mac.", bgClass: "bg-violet-500" },
  { slug: "local-ai-llms", name: "Local AI & LLMs", description: "Run open-weight language models privately on Apple Silicon with zero cloud lock-in.", bgClass: "bg-indigo-500" },
  { slug: "dictation", name: "Dictation", description: "Fast voice-to-text dictation tools that type anywhere on macOS.", bgClass: "bg-slate-500" },
  { slug: "transcription", name: "Transcription", description: "Accurate on-device and cloud audio/video transcription apps for Mac.", bgClass: "bg-rose-500" },
  { slug: "meeting-notes", name: "Meeting Notes", description: "Record, summarize, and organize meeting notes without intrusive bots.", bgClass: "bg-slate-600" },
  { slug: "text-to-speech", name: "Text to Speech", description: "Natural voice readers and text-to-speech utilities for articles and docs.", bgClass: "bg-teal-500" },
  { slug: "image-video-generation", name: "Image & Video Generation", description: "Create and upscale images or video locally and via AI models on Mac.", bgClass: "bg-emerald-600" },
  { slug: "menu-bar-notch", name: "Menu Bar & Notch", description: "Compact utilities that live in your MacBook menu bar or camera notch.", bgClass: "bg-blue-500", inNavDropdown: true, navOrder: 2 },
  { slug: "window-management", name: "Window Management", description: "Snap, tile, and organize macOS windows effortlessly with keyboard shortcuts.", bgClass: "bg-sky-500", inNavDropdown: true, navOrder: 8 },
  { slug: "clipboard", name: "Clipboard", description: "Searchable clipboard history managers, snippet vaults, and paste queues.", bgClass: "bg-violet-500", inNavDropdown: true, navOrder: 10 },
  { slug: "launchers-search", name: "Launchers & Search", description: "Spotlight replacements, command palettes, and instant file launchers.", bgClass: "bg-rose-500" },
  { slug: "screenshots", name: "Screenshots", description: "Capture, annotate, blur, and share crisp Mac screenshots in seconds.", bgClass: "bg-emerald-500" },
  { slug: "screen-recording", name: "Screen Recording", description: "Smooth screen recorders with auto-zoom, cursor effects, and camera overlays.", bgClass: "bg-blue-500" },
  { slug: "system-monitoring", name: "System Monitoring", description: "Track CPU, GPU, memory, battery health, and fan speeds from your desktop.", bgClass: "bg-indigo-500", inNavDropdown: true, navOrder: 7 },
  { slug: "cleanup-storage", name: "Cleanup & Storage", description: "Find large files, clear hidden caches, and reclaim Mac disk space safely.", bgClass: "bg-rose-500", inNavDropdown: true, navOrder: 5 },
  { slug: "file-management", name: "File Management", description: "Finder alternatives, dual-pane browsers, batch renamers, and cloud drives.", bgClass: "bg-teal-500", inNavDropdown: true, navOrder: 3 },
  { slug: "backup-sync", name: "Backup & Sync", description: "Automated local backups, folder mirroring, and encrypted cloud sync.", bgClass: "bg-indigo-500" },
  { slug: "keyboard-mouse", name: "Keyboard & Mouse", description: "Remap keys, customize mouse gestures, and supercharge input devices.", bgClass: "bg-slate-600" },
  { slug: "customization", name: "Customization", description: "Wallpapers, dock tweaks, icon packs, and macOS appearance tools.", bgClass: "bg-amber-500", inNavDropdown: true, navOrder: 6 },
  { slug: "productivity", name: "Productivity", description: "Essential everyday Mac tools built to save time and streamline desktop work.", bgClass: "bg-rose-500", inNavDropdown: true, navOrder: 1 },
  { slug: "notes-knowledge", name: "Notes & Knowledge", description: "Local-first notebooks, markdown PKMs, and personal knowledge bases.", bgClass: "bg-rose-500" },
  { slug: "tasks-calendar", name: "Tasks & Calendar", description: "To-do lists, menu bar calendars, time blocking, and daily planners.", bgClass: "bg-emerald-500", inNavDropdown: true, navOrder: 14 },
  { slug: "focus-breaks", name: "Focus & Breaks", description: "Pomodoro timers, distraction blockers, and healthy break reminders.", bgClass: "bg-violet-500" },
  { slug: "messaging-social", name: "Messaging & Social", description: "Unified chat clients, social schedulers, and native messaging wrappers.", bgClass: "bg-indigo-500" },
  { slug: "browsers", name: "Browsers", description: "Fast, privacy-focused, and workspace-first web browsers for macOS.", bgClass: "bg-amber-500" },
  { slug: "network-vpn", name: "Network & VPN", description: "Firewalls, DNS tools, bandwidth monitors, and WireGuard/VPN clients.", bgClass: "bg-emerald-500" },
  { slug: "security-privacy", name: "Security & Privacy", description: "Password managers, file encryption, camera guards, and privacy utilities.", bgClass: "bg-amber-500", inNavDropdown: true, navOrder: 11 },
  { slug: "developer-tools", name: "Developer Tools", description: "Terminals, database GUIs, API clients, git tools, and local dev environments.", bgClass: "bg-blue-600", inNavDropdown: true, navOrder: 4 },
  { slug: "design-graphics", name: "Design & Graphics", description: "Vector editors, color pickers, SVG tools, and UI design utilities.", bgClass: "bg-rose-500" },
  { slug: "photography", name: "Photography", description: "RAW photo editors, batch optimizers, EXIF viewers, and gallery managers.", bgClass: "bg-emerald-500" },
  { slug: "video-editing", name: "Video Editing", description: "Native video editors, compressors, format converters, and timeline tools.", bgClass: "bg-indigo-500", inNavDropdown: true, navOrder: 12 },
  { slug: "music-audio", name: "Music & Audio", description: "Equalizers, audio routing, podcast recorders, and lossless players.", bgClass: "bg-indigo-500", inNavDropdown: true, navOrder: 15 },
  { slug: "writing", name: "Writing", description: "Distraction-free Markdown editors, grammar helpers, and long-form writers.", bgClass: "bg-teal-500" },
  { slug: "books-reference", name: "Books & Reference", description: "EPUB/PDF readers, dictionaries, cheat sheets, and research libraries.", bgClass: "bg-blue-500" },
  { slug: "news-rss", name: "News & RSS", description: "Clean RSS feed readers, read-later apps, and offline article savers.", bgClass: "bg-blue-500" },
  { slug: "education", name: "Education", description: "Flashcards, language learning, math tools, and study companions.", bgClass: "bg-indigo-500" },
  { slug: "business", name: "Business", description: "Invoicing, time tracking, CRM tools, and indie founder dashboards.", bgClass: "bg-blue-600", inNavDropdown: true, navOrder: 9 },
  { slug: "finance", name: "Finance", description: "Personal budgeting, expense trackers, and portfolio monitors for Mac.", bgClass: "bg-rose-500" },
  { slug: "health-fitness", name: "Health & Fitness", description: "Posture reminders, eye-strain timers, and wellness trackers.", bgClass: "bg-slate-600" },
  { slug: "lifestyle", name: "Lifestyle", description: "Habit trackers, recipes, journaling, and mindful desktop companions.", bgClass: "bg-emerald-500" },
  { slug: "travel", name: "Travel", description: "Offline maps, flight trackers, and trip-planning utilities for Mac.", bgClass: "bg-rose-500" },
  { slug: "weather", name: "Weather", description: "Minimalist menu bar forecasts, radar maps, and air-quality monitors.", bgClass: "bg-teal-500" },
  { slug: "sports", name: "Sports", description: "Live score widgets and menu bar trackers for your favorite teams.", bgClass: "bg-slate-600" },
  { slug: "entertainment", name: "Entertainment", description: "Media centers, IPTV players, streaming helpers, and subtitle tools.", bgClass: "bg-blue-500" },
  { slug: "games", name: "Games", description: "Native Apple Silicon games, launchers, and indie Mac gaming tools.", bgClass: "bg-violet-500" },
  { slug: "kids-family", name: "Kids & Family", description: "Educational apps, parental controls, and family-friendly Mac utilities.", bgClass: "bg-teal-500" },
  { slug: "email", name: "Email", description: "Fast native email clients, inbox zero tools, and newsletter managers.", bgClass: "bg-teal-500" },
];

export const CATEGORY_MAP = new Map(ALL_CATEGORIES.map((c) => [c.slug, c]));

export function normalizeToMacBaseSlug(raw?: string): string {
  const s = (raw || "productivity").trim().toLowerCase();
  if (CATEGORY_MAP.has(s)) return s;
  switch (s) {
    case "utility":
    case "utilities":
      return "cleanup-storage";
    case "menubar":
    case "menu-bar":
      return "menu-bar-notch";
    case "design":
      return "design-graphics";
    case "notes":
      return "notes-knowledge";
    case "ai":
      return "ai-agents";
    case "audio-video":
      return "music-audio";
    case "cleanup":
      return "cleanup-storage";
    case "security":
      return "security-privacy";
    case "dev":
    case "developer":
    case "open-source":
      return "developer-tools";
    default:
      return "productivity";
  }
}
