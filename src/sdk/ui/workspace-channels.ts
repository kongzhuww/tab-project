export interface WorkspaceChannelItem {
  id: string; tone: "cache" | "following" | "recommend" | "radio"; icon: string;
  label: string; detail: string; badge: string; tip: string; active: boolean;
  select: () => void;
}
