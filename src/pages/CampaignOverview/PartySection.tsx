// src/pages/CampaignOverview/PartySection.tsx

import { useCallback, useMemo, useRef, useState } from "react";
import { useCampaignCharacters } from "../../hooks/useCampaignCharacters";
import { useCampaignCharacterSummaries } from "../../hooks/useCampaignCharacterSummaries";
import { useDeletionChatChoice } from "../../components/chat/useDeletionChatChoice";
import { useToast } from "../../components/Toast";
import { createNewCharacter } from "../../services/characterService";
import { validateCharacterName } from "../../utils/validation";
import { IMPORTANT_TOAST_DURATION } from "../../constants/ui";
import { PRODUCT_LIMITS } from "../../constants/productLimits";
import {
  editableInputClass,
  uiSplitRow,
  uiStackList,
  uiSummaryGrid,
  uiTextPlaceholder,
} from "../../ui/styles/editableStyles";
import { Button } from "../../ui/buttons/Button";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { FormField } from "../../components/FormField";
import { ErrorState } from "../../ui/ErrorState";
import { RouteLoadError } from "../../ui/RouteLoadError";
import { useRouteLoading } from "../../context/useRouteReady";
import { CharacterRow } from "./CharacterRow";
import { MyCharacterCard } from "./MyCharacterCard";
import { PartyRosterTile } from "./PartyRosterTile";
import { RolePlaque } from "./RolePlaque";
import { SectionPending } from "./SectionPending";
import { uiWidthSmall } from "../../ui/styles/widthStyles";

interface PartySectionProps {
  campaignId: string;
  isDM: boolean;
  effectiveUserId: string;
  gmName?: string;
  inquisitorName?: string;
}

export function PartySection({
  campaignId,
  isDM,
  effectiveUserId,
  gmName,
  inquisitorName,
}: PartySectionProps) {
  const toast = useToast();
  const { ask: askAboutChats, modals: deletionChatModals } = useDeletionChatChoice({
    accountId: effectiveUserId,
    about: "character",
  });
  const {
    characters,
    loading: charactersLoading,
    error: charactersError,
  } = useCampaignCharacters(isDM ? null : campaignId, effectiveUserId);
  const {
    summaries: partySummaries,
    loading: summariesLoading,
    error: summariesError,
  } = useCampaignCharacterSummaries(campaignId);
  const loading = charactersLoading || summariesLoading;
  useRouteLoading(loading);

  const [search, setSearch] = useState("");
  const [newCharacterName, setNewCharacterName] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingCharacter, setCreatingCharacter] = useState(false);
  const creatingCharacterRef = useRef(false);
  const newCharacterNameValid = validateCharacterName(newCharacterName.trim()).isValid;

  const closeCreate = useCallback(() => {
    if (creatingCharacterRef.current) return;
    setCreateOpen(false);
    setNewCharacterName("");
  }, []);

  const partyMembers = useMemo(() => {
    const ownCharacterIds = new Set(characters.map((c) => c.id));
    return partySummaries.filter((s) => !ownCharacterIds.has(s.id));
  }, [characters, partySummaries]);

  const handleCreate = useCallback(async () => {
    if (creatingCharacterRef.current) return;
    const name = newCharacterName.trim();
    const validation = validateCharacterName(name);
    if (!validation.isValid) {
      toast.warning(validation.error ?? "Invalid character name");
      return;
    }
    creatingCharacterRef.current = true;
    setCreatingCharacter(true);
    try {
      const recoveryCode = await createNewCharacter(campaignId, name);
      toast.success(
        `Character created!\n\nRecovery Code: ${recoveryCode}\n\n(Click the copy button to save this code)`,
        IMPORTANT_TOAST_DURATION,
        recoveryCode
      );
      setNewCharacterName("");
      setCreateOpen(false);
    } catch (err) {
      console.error("Character creation error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to create character.");
    } finally {
      creatingCharacterRef.current = false;
      setCreatingCharacter(false);
    }
  }, [campaignId, newCharacterName, toast]);

  if (charactersError) return <RouteLoadError resource="campaign" />;
  if (loading) return <SectionPending />;

  const plaques =
    gmName || inquisitorName ? (
      <div className={`mb-6 ${uiSummaryGrid} grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]`}>
        {gmName && <RolePlaque role="Game Master" name={gmName} />}
        {inquisitorName && <RolePlaque role="Inquisitor" name={inquisitorName} />}
      </div>
    ) : null;

  if (isDM) {
    const filteredCharacters = search.trim()
      ? partySummaries.filter((c) =>
          c.characterName.toLowerCase().includes(search.trim().toLowerCase())
        )
      : partySummaries;

    return (
      <div>
        {plaques}
        <div className={`${uiSplitRow} mb-3`}>
          <div className="w-1/2">
            <input
              type="search"
              name="character-search"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={editableInputClass(true) + " h-10"}
              autoComplete="off"
              enterKeyHint="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            Create Character
          </Button>
        </div>

        <div className={uiStackList}>
          {filteredCharacters.length === 0 ? (
            <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>
              {search.trim() ? `No characters match "${search}".` : "No characters yet."}
            </p>
          ) : (
            filteredCharacters.map((char) => (
              <CharacterRow
                key={char.id}
                campaignId={campaignId}
                characterId={char.id}
                characterName={char.characterName}
                userId={char.userId}
                portraitUrl={char.portraitUrl}
                isDM={isDM}
                onDeleted={(deletedId) =>
                  void askAboutChats({ campaignId, characterId: deletedId })
                }
              />
            ))
          )}
        </div>
        {deletionChatModals}
        {createOpen && (
          <CustomFormShell
            title="Create Character"
            canSubmit={newCharacterNameValid}
            submitLabel="Create"
            savingLabel="Creating"
            saving={creatingCharacter}
            onSubmit={handleCreate}
            onClose={closeCreate}
            maxWidth={uiWidthSmall}
          >
            <FormField
              label="Character Name"
              value={newCharacterName}
              onChange={setNewCharacterName}
              editable={!creatingCharacter}
              maxLength={PRODUCT_LIMITS.characterNameCharacters}
              required
              autoFocus
            />
          </CustomFormShell>
        )}
      </div>
    );
  }

  return (
    <div className={uiStackList}>
      {plaques}
      {characters.length === 0 && (
        <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>
          You haven't claimed a character in this campaign yet.
        </p>
      )}
      {characters.map((c) => (
        <MyCharacterCard key={c.id} character={c} campaignId={campaignId} />
      ))}
      {summariesError ? (
        <ErrorState>Unable to load the party roster. Please refresh the page.</ErrorState>
      ) : partyMembers.length === 0 ? (
        <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>No one else has joined yet.</p>
      ) : (
        partyMembers.map((s) => <PartyRosterTile key={s.id} summary={s} />)
      )}
    </div>
  );
}
