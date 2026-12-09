import type { IconProps } from "./iconTypes";
import { uiIconSize } from "../styles/iconStyles";

// The Lucide "archive-restore" icon.
export function ArchiveRestoreIcon({ className = uiIconSize.inline }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 13v8" />
      <path d="M20 8v11a2 2 0 0 1-2 2h-2" />
      <path d="M4 8v11a2 2 0 0 0 2 2h2" />
      <path d="m9 16 3-3 3 3" />
      <rect x="2" y="3" width="20" height="5" rx="1" />
    </svg>
  );
}
