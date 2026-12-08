import { Button } from "../ui/buttons/Button";
import { CenteredTitleHeader } from "../ui/CenteredTitleHeader";
import { ErrorState } from "../ui/ErrorState";
import { ModalShell } from "../ui/modals/ModalShell";
import { uiStackBody } from "../ui/styles/editableStyles";
import { uiWidthMedium } from "../ui/styles/widthStyles";
import { uiPanelBodyPadding } from "../ui/styles/paddingStyles";

export function StartupErrorModal() {
  return (
    <ModalShell
      ariaLabel="Unable to load your account"
      closeOnBackdrop={false}
      closeOnEscape={false}
      onClose={() => undefined}
      className={uiWidthMedium}
    >
      <CenteredTitleHeader title="Unable to Load" />
      <div className={`${uiStackBody} ${uiPanelBodyPadding} text-center`}>
        <ErrorState>
          Your account could not be loaded. There may be a temporary connection problem.
        </ErrorState>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </div>
    </ModalShell>
  );
}
