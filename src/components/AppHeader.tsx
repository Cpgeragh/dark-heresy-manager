// src/components/AppHeader.tsx

import { useEffect, useRef, useState } from "react";
import { Link, matchPath } from "react-router-dom";
import { useHeaderExtension } from "../context/useHeaderExtension";
import { ROUTES } from "../constants/routes";
import { IconButton } from "../ui/buttons/IconButton";
import { GearIcon } from "../ui/icons/GearIcon";
import { HomeIcon } from "../ui/icons/HomeIcon";
import { PartyIcon } from "../ui/icons/PartyIcon";
import { QrCodeIcon } from "../ui/icons/QrCodeIcon";
import { QrModal } from "../ui/modals/QrModal";
import { uiIconButtonIconSize, uiIconButtonLink } from "../ui/styles/buttonStyles";
import { AppHeaderShell } from "./AppHeaderShell";
import { HeaderMessagesButton } from "./chat/HeaderMessagesButton";
import { colourPopoverSurface, colourShadowStrong } from "../ui/styles/colourTokens";
import { uiLayerForeground } from "../ui/styles/layerStyles";
import { uiCorner } from "../ui/styles/shapeStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiPanelBodyPadding } from "../ui/styles/paddingStyles";
import { uiSpaceAbove } from "../ui/styles/marginStyles";

import { uiWidthDrawer } from "../ui/styles/widthStyles";
import { uiBorderLine } from "../ui/styles/borderStyles";
interface AppHeaderProps {
  currentPath: string;
  onOpenSettings: () => void;
}

export function AppHeader({ currentPath, onOpenSettings }: AppHeaderProps) {
  const { backHref, kebabContent, headerTitle } = useHeaderExtension();
  const [kebabOpen, setKebabOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const kebabRef = useRef<HTMLDivElement>(null);
  const isOnDashboard = !!matchPath(ROUTES.DASHBOARD, currentPath);

  useEffect(() => {
    if (!kebabOpen) return;

    function closeFromOutside(event: PointerEvent) {
      if (!kebabRef.current?.contains(event.target as Node)) {
        setKebabOpen(false);
      }
    }

    function closeFromEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setKebabOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromEscape);
    };
  }, [kebabOpen]);

  return (
    <>
      <AppHeaderShell
        title={headerTitle}
        left={
          <>
            {/* Left icon: home/back */}
            {(backHref || currentPath !== ROUTES.DASHBOARD) && (
              <Link
                to={backHref ?? ROUTES.DASHBOARD}
                className={uiIconButtonLink}
                aria-label={backHref ? "Party" : "Dashboard"}
              >
                {backHref ? (
                  <PartyIcon className={uiIconButtonIconSize.md} />
                ) : (
                  <HomeIcon className={uiIconButtonIconSize.md} />
                )}
              </Link>
            )}
            {isOnDashboard && (
              <IconButton
                label="Share App"
                onClick={() => setShareOpen(true)}
                icon={<QrCodeIcon className={uiIconSize.px18} />}
              />
            )}
          </>
        }
        right={
          <>
            {/* Messages, then settings or the page options */}
            <HeaderMessagesButton />

            {/* Settings: dashboard only */}
            {isOnDashboard && (
              <IconButton
                label="Settings"
                onClick={onOpenSettings}
                icon={<GearIcon className={uiIconSize.px18} />}
              />
            )}

            {/* Kebab menu */}
            {kebabContent && (
              <div className="relative flex" ref={kebabRef}>
                <IconButton
                  label="Options"
                  onClick={() => setKebabOpen((v) => !v)}
                  icon={<GearIcon className={uiIconSize.px18} />}
                />

                {kebabOpen && (
                  <div
                    className={`absolute right-0 top-full ${uiSpaceAbove} ${uiLayerForeground} ${uiWidthDrawer} ${colourPopoverSurface} ${uiBorderLine} ${uiCorner} ${colourShadowStrong} ${uiPanelBodyPadding}`}
                  >
                    {kebabContent}
                  </div>
                )}
              </div>
            )}
          </>
        }
      />
      {shareOpen && (
        <QrModal
          title="Share App"
          url={window.location.origin}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
