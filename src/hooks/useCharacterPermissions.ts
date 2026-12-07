// src/hooks/useCharacterPermissions.ts

import { useMemo } from "react";
import type { Character } from "../types/Character";

interface UseCharacterPermissionsArgs {
  character: Character | null;
  userId: string | null;
  isDM: boolean;
}

interface UseCharacterPermissionsResult {
  allowedToEdit: boolean;
  isOwner: boolean;
  canPlayerRelease: boolean;
}

export function useCharacterPermissions({
  character,
  userId,
  isDM,
}: UseCharacterPermissionsArgs): UseCharacterPermissionsResult {
  const isOwner = useMemo(() => {
    return !!(userId && character && character.userId === userId);
  }, [userId, character]);

  const allowedToEdit = useMemo(() => {
    if (!character) return false;

    if (isDM) return true;
    return character.userId === userId && character.isEditableByPlayer === true;
  }, [character, userId, isDM]);

  const canPlayerRelease = useMemo(() => {
    return isOwner && !isDM;
  }, [isOwner, isDM]);

  return {
    allowedToEdit,
    isOwner,
    canPlayerRelease,
  };
}
