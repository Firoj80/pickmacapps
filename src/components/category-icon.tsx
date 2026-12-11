import {
  Activity,
  Aperture,
  AppWindow,
  AudioLines,
  BookOpen,
  BookOpenText,
  Bot,
  Briefcase,
  Camera,
  CheckSquare,
  Clapperboard,
  Clipboard,
  CloudSun,
  Code2,
  Coffee,
  Command,
  Compass,
  Cpu,
  Folder,
  Gamepad2,
  GraduationCap,
  HardDrive,
  Headphones,
  HeartPulse,
  ImagePlus,
  Keyboard,
  Mail,
  MessageCircle,
  MessageSquare,
  Mic,
  MonitorPlay,
  Network,
  NotebookPen,
  Palette,
  Pencil,
  PenTool,
  Plane,
  Popcorn,
  RefreshCw,
  Rss,
  Shield,
  Smile,
  Terminal,
  Timer,
  Trophy,
  Volume2,
  Wallet,
  Zap,
} from "lucide-react";
import { CATEGORY_MAP } from "@/lib/categories-data";

function renderGlyph(slug: string, className: string) {
  switch (slug) {
    case "ai-chat-assistants":
      return <MessageSquare className={className} />;
    case "ai-agents":
      return <Bot className={className} />;
    case "coding-agents":
      return <Terminal className={className} />;
    case "local-ai-llms":
      return <Cpu className={className} />;
    case "dictation":
      return <Mic className={className} />;
    case "transcription":
      return <AudioLines className={className} />;
    case "meeting-notes":
      return <NotebookPen className={className} />;
    case "text-to-speech":
      return <Volume2 className={className} />;
    case "image-video-generation":
      return <ImagePlus className={className} />;
    case "menu-bar-notch":
      return <AppWindow className={className} />;
    case "window-management":
      return <AppWindow className={className} />;
    case "clipboard":
      return <Clipboard className={className} />;
    case "launchers-search":
      return <Command className={className} />;
    case "screenshots":
      return <Camera className={className} />;
    case "screen-recording":
      return <MonitorPlay className={className} />;
    case "system-monitoring":
      return <Activity className={className} />;
    case "cleanup-storage":
      return <HardDrive className={className} />;
    case "file-management":
      return <Folder className={className} />;
    case "backup-sync":
      return <RefreshCw className={className} />;
    case "keyboard-mouse":
      return <Keyboard className={className} />;
    case "customization":
      return <Palette className={className} />;
    case "productivity":
      return <Zap className={className} />;
    case "notes-knowledge":
      return <BookOpenText className={className} />;
    case "tasks-calendar":
      return <CheckSquare className={className} />;
    case "focus-breaks":
      return <Timer className={className} />;
    case "messaging-social":
      return <MessageCircle className={className} />;
    case "browsers":
      return <Compass className={className} />;
    case "network-vpn":
      return <Network className={className} />;
    case "security-privacy":
      return <Shield className={className} />;
    case "developer-tools":
      return <Code2 className={className} />;
    case "design-graphics":
      return <PenTool className={className} />;
    case "photography":
      return <Aperture className={className} />;
    case "video-editing":
      return <Clapperboard className={className} />;
    case "music-audio":
      return <Headphones className={className} />;
    case "writing":
      return <Pencil className={className} />;
    case "books-reference":
      return <BookOpen className={className} />;
    case "news-rss":
      return <Rss className={className} />;
    case "education":
      return <GraduationCap className={className} />;
    case "business":
      return <Briefcase className={className} />;
    case "finance":
      return <Wallet className={className} />;
    case "health-fitness":
      return <HeartPulse className={className} />;
    case "lifestyle":
      return <Coffee className={className} />;
    case "travel":
      return <Plane className={className} />;
    case "weather":
      return <CloudSun className={className} />;
    case "sports":
      return <Trophy className={className} />;
    case "entertainment":
      return <Popcorn className={className} />;
    case "games":
      return <Gamepad2 className={className} />;
    case "kids-family":
      return <Smile className={className} />;
    case "email":
      return <Mail className={className} />;
    default:
      return <Zap className={className} />;
  }
}

export function CategoryIcon({
  slug,
  size = "md",
}: {
  slug: string;
  size?: "sm" | "md";
}) {
  const def = CATEGORY_MAP.get(slug);
  const bg = def?.bgClass ?? "bg-blue-500";
  const box = size === "sm" ? "h-5 w-5 rounded-[6px]" : "h-8 w-8 rounded-[9px]";
  const glyph = size === "sm" ? "h-3 w-3 text-white" : "h-4 w-4 text-white";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center shadow-xs ${box} ${bg}`}
    >
      {renderGlyph(slug, glyph)}
    </span>
  );
}
