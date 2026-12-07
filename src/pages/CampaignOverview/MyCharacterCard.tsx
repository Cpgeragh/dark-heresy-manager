// src/pages/CampaignOverview/MyCharacterCard.tsx

import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { buildRoute } from "../../constants/routes";
import { ChatMessageButton } from "../../components/chat/ChatMessageButton";
import { PortraitUpload } from "../../components/PortraitUpload";
import { revealRecoveryCode } from "../../services/characterService";
import { useToast } from "../../components/Toast";
import type { CharacterListItem } from "../../types/Firestore";
import { RevealCodeButton } from "../../ui/buttons/RevealCodeButton";
import { ExperienceIcon } from "../../ui/icons/ExperienceIcon";
import { HeartIcon } from "../../ui/icons/HeartIcon";
import {
  uiTextMeta,
  uiTextPlaceholder,
  uiStackField,
  uiDividedEntry,
} from "../../ui/styles/editableStyles";
import {
  colourMetadataLabelText,
  colourTextPrimary,
  colourErrorText,
} from "../../ui/styles/colourTokens";
import { uiCardLinkFeedback } from "../../ui/styles/buttonStyles";
import { uiIconSize } from "../../ui/styles/iconStyles";

export function MyCharacterCard({
  character,
  campaignId,
}: {
  character: CharacterListItem;
  campaignId: string;
}) {
  const name = character.header?.characterName ?? "Unnamed Character";
  const career = character.header?.career;
  const rank = character.header?.rank;
  const xpLeft = character.experience
    ? character.experience.total - character.experience.spent
    : null;
  const [revealedCode, setRevealedCode] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const toast = useToast();

  const handleReveal = useCallback(async () => {
    setRevealing(true);
    try {
      const code = await revealRecoveryCode(campaignId, character.id);
      setRevealedCode(code);
    } catch (err) {
      console.error("Failed to reveal recovery code:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load recovery code.");
    } finally {
      setRevealing(false);
    }
  }, [campaignId, character.id, toast]);

  return (
    <Link
      to={buildRoute.characterSheet(campaignId, character.id)}
      className={`${uiDividedEntry} block ${uiCardLinkFeedback}`}
    >
      <div className="flex items-center gap-3">
        <div onClick={(e) => e.stopPropagation()}>
          <PortraitUpload
            campaignId={campaignId}
            characterId={character.id}
            currentPortraitUrl={character.portraitUrl}
            canEdit={true}
          />
        </div>
        <div className={`flex-1 ${uiStackField}`}>
          <div className={`font-semibold ${colourTextPrimary} leading-tight lg:text-lg`}>
            {name}
          </div>
          {(career || rank) && (
            <div className={`text-sm lg:text-base ${colourMetadataLabelText}`}>
              {[career, rank].filter(Boolean).join(" · ")}
            </div>
          )}
          {(character.wounds || xpLeft !== null) && (
            <div className={`flex flex-wrap gap-3 ${uiTextMeta}`}>
              {character.wounds && (
                <span className="inline-flex items-center gap-1">
                  <HeartIcon className={`${uiIconSize.inline} shrink-0`} />
                  <span
                    className={
                      character.wounds.current <= 2
                        ? `${colourErrorText} font-semibold`
                        : colourTextPrimary
                    }
                  >
                    {character.wounds.current}
                  </span>
                  <span className={uiTextPlaceholder}>/</span>
                  <span className={colourTextPrimary}>{character.wounds.total}</span> Wounds
                </span>
              )}
              {xpLeft !== null && (
                <span className="inline-flex items-center gap-1">
                  <ExperienceIcon className={`${uiIconSize.inline} shrink-0`} />
                  <span
                    className={xpLeft < 0 ? `${colourErrorText} font-semibold` : colourTextPrimary}
                  >
                    {xpLeft}
                  </span>
                  <span>XP remaining</span>
                </span>
              )}
            </div>
          )}
          <div className={`${uiTextMeta} font-code`} onClick={(e) => e.stopPropagation()}>
            Recovery:{" "}
            {revealedCode ?? <RevealCodeButton revealing={revealing} onReveal={handleReveal} />}
          </div>
          <div>
            <ChatMessageButton
              target={{
                campaignId,
                characterId: character.id,
                playerAccountId: character.userId,
                characterName: name,
              }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
