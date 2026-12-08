// src/components/SectionDrawer.tsx

import { useState, useEffect, useCallback, useLayoutEffect, useRef } from "react";
import { useBlockBehind } from "../hooks/useBlockBehind";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { CloseButton } from "../ui/buttons/CloseButton";
import { IconButton } from "../ui/buttons/IconButton";
import { MenuIcon } from "../ui/icons/MenuIcon";
import { ArrowLeft, ArrowRight } from "../ui/icons/PickerArrows";
import { DrawerBackdrop } from "../ui/DrawerBackdrop";
import { SectionDrawerRow } from "../ui/SectionDrawerRow";
import {
  colourTextPrimary,
  colourPopoverSurface,
  colourShadowStrong,
} from "../ui/styles/colourTokens";
import { uiDividerBottom, uiPanelEdgePadding, uiSplitRow } from "../ui/styles/editableStyles";
import { uiDrawerDuration, uiLayerForeground } from "../ui/styles/layerStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthDrawer } from "../ui/styles/widthStyles";
import { uiTextSizeBody } from "../ui/styles/textSizeStyles";
import { uiCapsLabel, uiWeightStrong } from "../ui/styles/typographyStyles";
import { uiInsetY } from "../ui/styles/paddingStyles";

import { uiSquareButtonSize } from "../ui/styles/sizeStyles";
import { uiBorderRight } from "../ui/styles/borderStyles";
// ================================================================
// NAVIGATION STRUCTURE
// ================================================================

export interface SectionDrawerPage {
  id: string;
  label: string;
}

export interface SectionDrawerCategory {
  label: string;
  pages: readonly SectionDrawerEntry[];
}

/** A row that opens a further list of entries, built the same way as a category. */
export type SectionDrawerGroup = SectionDrawerCategory;

export type SectionDrawerEntry = SectionDrawerPage | SectionDrawerGroup;

export type SectionNavigation =
  | { categories: readonly SectionDrawerCategory[] }
  | { pages: readonly SectionDrawerEntry[] };

// ================================================================
// COMPONENT
// ================================================================

interface SectionDrawerProps {
  navigation: SectionNavigation;
  activePage: string;
  onPageChange: (id: string) => void;
  externalOpen?: boolean;
  externalCategoryLabel?: string | null;
  onExternalClose?: () => void;
}

export function SectionDrawer({ ...props }: SectionDrawerProps) {
  const externalRequest =
    props.externalOpen && props.externalCategoryLabel ? props.externalCategoryLabel : "local";
  const navigationKey =
    "categories" in props.navigation
      ? props.navigation.categories.map((category) => category.label).join("|")
      : "pages";

  return <SectionDrawerContent key={`${navigationKey}:${externalRequest}`} {...props} />;
}

function isGroup(entry: SectionDrawerEntry): entry is SectionDrawerGroup {
  return "pages" in entry;
}

interface DrawerPanel {
  label: string | null;
  backTarget: string;
  entries: readonly SectionDrawerEntry[];
}

/** The root list, then one panel for every group opened along the trail. */
function getPanels(
  root: readonly SectionDrawerEntry[],
  rootName: string,
  trail: readonly number[]
): DrawerPanel[] {
  const panels: DrawerPanel[] = [{ label: null, backTarget: rootName, entries: root }];
  let entries = root;
  let parentName = rootName;
  for (const index of trail) {
    const entry = entries[index] as SectionDrawerEntry | undefined;
    if (!entry || !isGroup(entry)) break;
    panels.push({ label: entry.label, backTarget: parentName, entries: entry.pages });
    entries = entry.pages;
    parentName = entry.label;
  }
  return panels;
}

function panelOffset(position: number, depth: number): string {
  if (position === depth) return "translate-x-0";
  return position < depth ? "-translate-x-full" : "translate-x-full";
}

function EntryList({
  entries,
  activePage,
  onOpen,
  onSelect,
}: {
  entries: readonly SectionDrawerEntry[];
  activePage: string;
  onOpen: (index: number) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <ul className={uiInsetY}>
      {entries.map((entry, index) =>
        isGroup(entry) ? (
          <li key={`group:${entry.label}`}>
            <SectionDrawerRow onClick={() => onOpen(index)} trailing={<ArrowRight />}>
              {entry.label}
            </SectionDrawerRow>
          </li>
        ) : (
          <li key={`page:${entry.id}`}>
            <SectionDrawerRow onClick={() => onSelect(entry.id)} active={activePage === entry.id}>
              {entry.label}
            </SectionDrawerRow>
          </li>
        )
      )}
    </ul>
  );
}

function SectionDrawerContent({
  navigation,
  activePage,
  onPageChange,
  externalOpen,
  externalCategoryLabel,
  onExternalClose,
}: SectionDrawerProps) {
  const categories = "categories" in navigation ? navigation.categories : null;
  const rootEntries: readonly SectionDrawerEntry[] =
    "categories" in navigation ? navigation.categories : navigation.pages;
  const rootName = categories ? "categories" : "pages";
  const externalCategoryIndex =
    categories && externalOpen && externalCategoryLabel
      ? categories.findIndex((category) => category.label === externalCategoryLabel)
      : -1;
  const hasExternalCategory = externalCategoryIndex >= 0;

  const [isOpen, setIsOpen] = useState(hasExternalCategory);
  const [trail, setTrail] = useState<readonly number[]>(
    hasExternalCategory ? [externalCategoryIndex] : []
  );
  const [depth, setDepth] = useState(hasExternalCategory ? 1 : 0);
  // Counts openings, so that each one draws fresh panels already in place, with nothing sliding.
  const [visit, setVisit] = useState(0);
  const drawerRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const incomingDepth = useRef<number | null>(null);
  const focusedDepth = useRef(depth);
  const openerRef = useRef<HTMLElement | null>(null);

  const panels = getPanels(rootEntries, rootName, trail);

  // The list goes back to the top level when the drawer opens, not when it closes, so that nothing
  // changes under the reader's eyes while it slides away.
  const open = useCallback(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setTrail([]);
    setDepth(0);
    focusedDepth.current = 0;
    setVisit((current) => current + 1);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    onExternalClose?.();
  }, [onExternalClose]);

  const openGroup = useCallback((position: number, index: number) => {
    incomingDepth.current = position + 1;
    setTrail((current) => [...current.slice(0, position), index]);
  }, []);

  // A new panel is first drawn off to the right and only then moved, so that it slides in beside the
  // one leaving instead of appearing on top of it.
  useLayoutEffect(() => {
    const next = incomingDepth.current;
    if (next === null) return;
    incomingDepth.current = null;
    // Measuring makes the browser settle the starting position before the panel moves.
    panelRefs.current[next]?.getBoundingClientRect();
    setDepth(next);
  }, [trail]);

  useBodyScrollLock(isOpen);
  useBlockBehind(drawerRef, isOpen, "screen");

  // Focus returns to the control that opened the drawer. This waits until React has finished the
  // update, because during it React puts focus back where it was, inside the closing drawer.
  useEffect(() => {
    if (isOpen) return;
    const opener = openerRef.current;
    openerRef.current = null;
    if (!opener?.isConnected) return;
    const current = document.activeElement;
    if (!current || current === document.body || drawerRef.current?.contains(current)) {
      opener.focus({ preventScroll: true });
    }
  }, [isOpen]);

  // The keyboard starts in the drawer, then follows each list that slides into view.
  useLayoutEffect(() => {
    if (isOpen) drawerRef.current?.focus({ preventScroll: true });
  }, [isOpen]);
  useLayoutEffect(() => {
    if (!isOpen || focusedDepth.current === depth) return;
    focusedDepth.current = depth;
    panelRefs.current[depth]?.focus({ preventScroll: true });
  }, [isOpen, depth]);

  const selectPage = useCallback(
    (id: string) => {
      onPageChange(id);
      close();
    },
    [onPageChange, close]
  );

  // Escape key closes drawer
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, close]);

  return (
    <>
      {/* Trigger: hamburger only */}
      <IconButton
        label="Open section navigation"
        borderless
        onClick={open}
        className={uiSquareButtonSize}
        icon={<MenuIcon className={uiIconSize.px18} />}
      />

      <DrawerBackdrop isOpen={isOpen} onClose={close} />

      {/* Drawer */}
      <div
        ref={drawerRef}
        tabIndex={-1}
        className={`fixed inset-y-0 left-0 ${uiLayerForeground} ${uiWidthDrawer} ${colourPopoverSurface} ${uiBorderRight} flex flex-col outline-none ${colourShadowStrong} transition-transform ${uiDrawerDuration} ease-in-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Section navigation"
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        {/* Drawer header */}
        <div className={`${uiSplitRow} ${uiPanelEdgePadding} ${uiDividerBottom} shrink-0`}>
          <span
            className={`${uiTextSizeBody} ${uiWeightStrong} ${colourTextPrimary} ${uiCapsLabel}`}
          >
            Navigate
          </span>
          <CloseButton onClick={close} ariaLabel="Close navigation" />
        </div>

        <div className="relative overflow-hidden flex-1">
          {panels.map((panel, position) => (
            <div
              key={`${visit}:${position}:${panel.label ?? "root"}`}
              ref={(element) => {
                panelRefs.current[position] = element;
              }}
              tabIndex={-1}
              inert={position !== depth}
              data-drawer-panel=""
              className={`absolute inset-0 overflow-y-auto overscroll-contain outline-none transition-transform ${uiDrawerDuration} ease-in-out ${panelOffset(position, depth)}`}
            >
              {panel.label !== null && (
                <div className={uiDividerBottom}>
                  <SectionDrawerRow
                    onClick={() => setDepth(position - 1)}
                    aria-label={`Back to ${panel.backTarget} from ${panel.label}`}
                    trailing={<ArrowLeft />}
                  >
                    {panel.label}
                  </SectionDrawerRow>
                </div>
              )}
              <EntryList
                entries={panel.entries}
                activePage={activePage}
                onOpen={(index) => openGroup(position, index)}
                onSelect={selectPage}
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
