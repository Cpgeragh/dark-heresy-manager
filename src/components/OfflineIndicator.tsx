// src/components/OfflineIndicator.tsx

import { useEffect, useState } from "react";
import { colourAmberFill } from "../ui/styles/colourTokens";
import { uiLayerForeground } from "../ui/styles/layerStyles";
import { uiWeightStrong } from "../ui/styles/typographyStyles";
import { uiButtonSizes } from "../ui/styles/buttonStyles";

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 ${colourAmberFill} text-center ${uiButtonSizes.md} ${uiWeightStrong} ${uiLayerForeground}`}
    >
      You are offline. Keep this page open and retry any change that reports a failure.
    </div>
  );
}
