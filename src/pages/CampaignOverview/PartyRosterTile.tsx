// src/pages/CampaignOverview/PartyRosterTile.tsx

import { PortraitUpload } from "../../components/PortraitUpload";
import { uiCardTitle, uiTextMeta } from "../../ui/styles/editableStyles";
import { DividedListRow } from "../../ui/DividedList";
import type { CharacterSummaryWithId } from "../../types/Firestore";
import { uiGapBeside } from "../../ui/styles/gapStyles";

export function PartyRosterTile({ summary }: { summary: CharacterSummaryWithId }) {
  return (
    <DividedListRow className={`flex items-center ${uiGapBeside}`}>
      <PortraitUpload
        campaignId={summary.campaignId}
        characterId={summary.id}
        currentPortraitUrl={summary.portraitUrl}
        canEdit={false}
      />
      <div>
        <div className={uiCardTitle}>{summary.characterName}</div>
        {summary.playerName && <div className={uiTextMeta}>{summary.playerName}</div>}
        {(summary.career || summary.rank) && (
          <div className={uiTextMeta}>
            {[summary.career, summary.rank].filter(Boolean).join(" · ")}
          </div>
        )}
      </div>
    </DividedListRow>
  );
}
