// src/pages/CampaignOverview/PartySection.tsx

import { RuledHeading } from "../../ui/RuledHeading";
import { DividedList } from "../../ui/DividedList";
import { EmptyListMessage } from "../../ui/EmptyListMessage";
import { ScreenAction } from "../../ui/ScreenAction";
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
  uiPlaqueRow,
  uiPlaqueRowPair,
  uiPlaqueRowSingle,
  uiStackSection,
  uiTextPlaceholder,
} from "../../ui/styles/editableStyles";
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

  const hasBothRoles = Boolean(gmName && inquisitorName);
  const plaques =
    gmName || inquisitorName ? (
      <div className={`${uiPlaqueRow} ${hasBothRoles ? uiPlaqueRowPair : uiPlaqueRowSingle}`}>
        {gmName && <RolePlaque role="Game Master" name={gmName} />}
        {inquisitorName && <RolePlaque role="Inquisitor" name={inquisitorName} />}
      </div>
    ) : null;

  const byName = (a: string, b: string) => a.localeCompare(b, "en-GB");

  if (isDM) {
    const roster = [...partySummaries].sort((a, b) => byName(a.characterName, b.characterName));
    return (
      <div>
        {plaques}
        <div className={uiStackSection}>
          <RuledHeading
            action={<ScreenAction label="Create Character" onClick={() => setCreateOpen(true)} />}
          >
            Players
          </RuledHeading>

          {roster.length === 0 ? (
            <EmptyListMessage>No characters yet.</EmptyListMessage>
          ) : (
            <DividedList>
              {roster.map((char) => (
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
              ))}
            </DividedList>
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

  // The player's own characters and the rest of the party, in one alphabetical list.
  const players = [
    ...characters.map((c) => ({
      name: c.header?.characterName ?? "Unnamed Character",
      row: <MyCharacterCard key={c.id} character={c} campaignId={campaignId} />,
    })),
    ...(summariesError ? [] : partyMembers).map((s) => ({
      name: s.characterName,
      row: <PartyRosterTile key={s.id} summary={s} />,
    })),
  ].sort((a, b) => byName(a.name, b.name));

  return (
    <div>
      {plaques}
      <div className={uiStackSection}>
        <RuledHeading>Players</RuledHeading>
        {characters.length === 0 && (
          <EmptyListMessage>You haven't claimed a character in this campaign yet.</EmptyListMessage>
        )}
        <DividedList followsHeading={characters.length > 0}>
          {players.map(({ row }) => row)}
        </DividedList>
        {summariesError ? (
          <ErrorState>Unable to load the party roster. Please refresh the page.</ErrorState>
        ) : partyMembers.length === 0 ? (
          <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>No one else has joined yet.</p>
        ) : null}
      </div>
    </div>
  );
}
