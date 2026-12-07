// src/ui/PageShell.tsx
// Standard page wrapper: vertical rhythm, with a centred page title unless the
// page shows its name in the top bar instead.

import type { ReactNode } from "react";
import { uiPageTitle, uiStackPageShell } from "./styles/editableStyles";
import { colourTextPrimary } from "./styles/colourTokens";

export function PageShell({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className={`${uiStackPageShell} ${colourTextPrimary}`}>
      {title && <h1 className={uiPageTitle}>{title}</h1>}
      {children}
    </div>
  );
}
