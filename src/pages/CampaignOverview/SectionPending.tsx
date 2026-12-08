// src/pages/CampaignOverview/SectionPending.tsx

import { useRouteLoadTimedOut } from "../../context/useRouteReady";
import { PendingOverlay } from "../../ui/PendingOverlay";
import { RouteLoadError } from "../../ui/RouteLoadError";

import { uiPlaceholderMinHeight } from "../../ui/styles/sizeStyles";
export function SectionPending() {
  const timedOut = useRouteLoadTimedOut();

  if (timedOut) return <RouteLoadError resource="campaign" />;

  return (
    <div className={uiPlaceholderMinHeight}>
      <PendingOverlay active cover="page" />
    </div>
  );
}
