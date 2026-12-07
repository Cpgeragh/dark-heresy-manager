import { createContext, type ReactNode } from "react";
import type { ChatTarget } from "../components/chat/chatTarget";

export interface HeaderExtensionSetters {
  setBackHref: (href: string) => void;
  clearBackHref: () => void;
  setKebabContent: (content: ReactNode) => void;
  clearKebabContent: () => void;
  setChatTarget: (target: ChatTarget) => void;
  clearChatTarget: () => void;
  setHeaderTitle: (title: string) => void;
  clearHeaderTitle: () => void;
}

export interface HeaderExtensionState {
  backHref: string | null;
  kebabContent: ReactNode;
  chatTarget: ChatTarget | null;
  /** The name of what is open, shown in the top bar in place of the app's name. */
  headerTitle: string | null;
}

export const HeaderExtensionSettersContext = createContext<HeaderExtensionSetters>({
  setBackHref: () => undefined,
  clearBackHref: () => undefined,
  setKebabContent: () => undefined,
  clearKebabContent: () => undefined,
  setChatTarget: () => undefined,
  clearChatTarget: () => undefined,
  setHeaderTitle: () => undefined,
  clearHeaderTitle: () => undefined,
});

export const HeaderExtensionStateContext = createContext<HeaderExtensionState>({
  backHref: null,
  kebabContent: null,
  chatTarget: null,
  headerTitle: null,
});
