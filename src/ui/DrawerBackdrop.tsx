import { colourDimming } from "./styles/colourTokens";
import { uiBackdropBlur, uiDrawerDuration, uiLayerForeground } from "./styles/layerStyles";

interface DrawerBackdropProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Sits on the front layer so that it covers the top bar, which comes before it in the page. The
 * drawer is drawn after it and so stays on top, as does anything on that layer drawn later, such as
 * the offline strip.
 */
export function DrawerBackdrop({ isOpen, onClose }: DrawerBackdropProps) {
  return (
    <div
      className={`fixed inset-0 ${uiLayerForeground} ${colourDimming} ${uiBackdropBlur.page} touch-none transition-opacity ${uiDrawerDuration} ${
        isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      onClick={onClose}
      aria-hidden="true"
      data-drawer-backdrop=""
    />
  );
}
