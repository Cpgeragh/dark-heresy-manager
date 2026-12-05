import { PendingOverlay } from "../ui/PendingOverlay";

/** The loading cover over the whole screen while Settings or the inbox is first fetched. */
export function AppPanelLoading() {
  return <PendingOverlay active cover="screen" />;
}
