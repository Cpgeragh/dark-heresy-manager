import type {
  Character,
  CharacterHeader,
  CyberneticItem,
  GearItem,
  TalentsAndTraitsBlock,
} from "../../../types/Character";
import { Button } from "../../../ui/buttons/Button";
import { ModalShell } from "../../../ui/modals/ModalShell";
import { CenteredTitleHeader } from "../../../ui/CenteredTitleHeader";
import {
  uiDividerTop,
  uiPanelEdgePadding,
  uiTwoColumnGrid,
  uiStackBody,
  uiTextNoticeBody,
} from "../../../ui/styles/editableStyles";
import { colourTextPrimary } from "../../../ui/styles/colourTokens";
import { BackgroundSetupFields } from "./BackgroundSetupFields";
import { uiWidthLarge } from "../../../ui/styles/widthStyles";
import { uiTextSizeBody } from "../../../ui/styles/textSizeStyles";
import { uiPanelBodyPadding } from "../../../ui/styles/paddingStyles";

import { uiPopupMaxHeight } from "../../../ui/styles/sizeStyles";
interface CompleteBackgroundSetupModalProps {
  header: CharacterHeader;
  talents: TalentsAndTraitsBlock;
  editable: boolean;
  saving?: boolean;
  cybernetics?: CyberneticItem[];
  gear?: GearItem[];
  onUpdateCharacter: (partial: Partial<Character>) => Promise<boolean>;
  onReturnToDashboard: () => void;
  onComplete: () => void;
}

export function CompleteBackgroundSetupModal({
  header,
  talents,
  editable,
  saving = false,
  cybernetics = [],
  gear = [],
  onUpdateCharacter,
  onReturnToDashboard,
  onComplete,
}: CompleteBackgroundSetupModalProps) {
  const canContinue = Boolean(talents.homeworld && header.career && header.rank);

  return (
    <ModalShell
      ariaLabel="Complete Background"
      closeOnBackdrop={false}
      closeOnEscape={false}
      onClose={() => undefined}
      viewportAware
      className={`${uiPopupMaxHeight} ${uiWidthLarge} overflow-y-auto`}
    >
      <CenteredTitleHeader size="page" title="Complete Background" />

      <div className={`${uiStackBody} ${uiPanelBodyPadding}`}>
        <p className={`${uiTextSizeBody} ${colourTextPrimary}`}>
          Choose your Homeworld and Career before entering the character sheet. Your starting Rank
          is assigned automatically by your Career.
        </p>

        <BackgroundSetupFields
          header={header}
          talents={talents}
          editable={editable && !saving}
          cybernetics={cybernetics}
          gear={gear}
          onUpdateCharacter={onUpdateCharacter}
        />

        {!editable && (
          <p className={uiTextNoticeBody}>
            The DM must enable character editing before you can complete this setup.
          </p>
        )}
      </div>

      <div className={`${uiTwoColumnGrid} ${uiDividerTop} ${uiPanelEdgePadding}`}>
        <Button variant="neutral" onClick={onReturnToDashboard} disabled={saving}>
          Return
        </Button>
        <Button
          onClick={onComplete}
          disabled={!editable || !canContinue}
          loading={saving}
          loadingLabel="Saving"
        >
          Continue
        </Button>
      </div>
    </ModalShell>
  );
}
