// src/pages/CharacterSheet/PlayerPicker.tsx
// Lets a DM pick a campaign member by name to force-assign a character to.
// Names are resolved from each member's public profile on open, a one-off
// fetch, not a live subscription, since this is an occasional admin action.

import { useEffect, useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { getFirstName } from "../../services/profileService";
import { PendingOverlay } from "../../ui/PendingOverlay";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { PickerRowText } from "../../ui/pickers/PickerRowParts";

interface PlayerOption {
  uid: string;
  label: string;
}

interface Props {
  memberIds: string[];
  onSelect: (uid: string) => void;
  onClose: () => void;
}

export function PlayerPicker({ memberIds, onSelect, onClose }: Props) {
  const memberIdsKey = JSON.stringify(memberIds);
  const [resolvedPlayers, setResolvedPlayers] = useState<{
    memberIdsKey: string;
    players: PlayerOption[];
  } | null>(null);

  useEffect(() => {
    let ignore = false;

    Promise.all(
      memberIds.map(async (uid) => ({
        uid,
        label: (await getFirstName(uid).catch(() => null)) ?? uid,
      }))
    ).then((resolved) => {
      if (ignore) return;
      setResolvedPlayers({
        memberIdsKey,
        players: resolved.sort((a, b) => a.label.localeCompare(b.label)),
      });
    });

    return () => {
      ignore = true;
    };
  }, [memberIds, memberIdsKey]);

  const loading = resolvedPlayers?.memberIdsKey !== memberIdsKey;
  const players = resolvedPlayers?.memberIdsKey === memberIdsKey ? resolvedPlayers.players : [];

  if (loading) return <PendingOverlay active cover="screen" />;

  return (
    <PickerModal
      title="Assign to"
      query=""
      onQueryChange={() => {}}
      onClose={onClose}
      isEmpty={players.length === 0}
      emptyMessage="No players in this campaign yet."
      hideSearch
    >
      <PickerList>
        {players.map((player) => (
          <PickerCard key={player.uid} name={player.label} onSelect={() => onSelect(player.uid)}>
            <PickerRowText className="font-code break-all">{player.uid}</PickerRowText>
          </PickerCard>
        ))}
      </PickerList>
    </PickerModal>
  );
}
