import type {
  Character,
  CharacterHeader,
  CyberneticItem,
  ExperienceBlock,
  GearItem,
  InsanityBlock,
  TalentsAndTraitsBlock,
} from "../../../types/Character";
import { CustomFormShell } from "../../../ui/forms/CustomFormShell";
import { uiTextNoticeBody } from "../../../ui/styles/editableStyles";
import { colourTextPrimary } from "../../../ui/styles/colourTokens";
import { BackgroundSetupFields } from "./BackgroundSetupFields";
import { uiWidthLarge } from "../../../ui/styles/widthStyles";
import { uiTextSizeBody } from "../../../ui/styles/textSizeStyles";
interface CompleteBackgroundSetupModalProps {
  header: CharacterHeader;
  talents: TalentsAndTraitsBlock;
  editable: boolean;
  saving?: boolean;
  cybernetics?: CyberneticItem[];
  gear?: GearItem[];
  experience: ExperienceBlock;
  insanity: InsanityBlock;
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
  experience,
  insanity,
  onUpdateCharacter,
  onReturnToDashboard,
  onComplete,
}: CompleteBackgroundSetupModalProps) {
  const canContinue = Boolean(talents.homeworld && header.career && header.rank);

  return (
    <CustomFormShell
      title="Complete Background"
      dismissible={false}
      onClose={() => undefined}
      onCancel={onReturnToDashboard}
      cancelLabel="Return"
      maxWidth={uiWidthLarge}
      canSubmit={editable && canContinue}
      submitLabel="Continue"
      onSubmit={onComplete}
      saving={saving}
      showRequiredNote={false}
    >
      <p className={`${uiTextSizeBody} ${colourTextPrimary}`}>
        Choose your Homeworld and Career before entering the character sheet. Your starting Rank is
        assigned automatically by your Career.
      </p>

      <BackgroundSetupFields
        header={header}
        talents={talents}
        editable={editable && !saving}
        cybernetics={cybernetics}
        gear={gear}
        experience={experience}
        insanity={insanity}
        onUpdateCharacter={onUpdateCharacter}
      />

      {!editable && (
        <p className={uiTextNoticeBody}>
          The DM must enable character editing before you can complete this setup.
        </p>
      )}
    </CustomFormShell>
  );
}
