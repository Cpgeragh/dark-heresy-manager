// src/context/wakeJobs.ts
//
// The server jobs each screen is about to use, named once here. A test checks that
// every name is a real server job, so a typo cannot slip through.

/** The job that saves every character field and purchase. */
export const CHARACTER_SAVE_JOBS = ["patchCharacterField"] as const;

export const CHARACTER_SHEET_JOBS = [
  "patchCharacterField",
  "adjustCharacterXp",
  "adjustCharacterNumber",
  "reconcileCharacterSpentXp",
] as const;

export const DM_ADMIN_JOBS = ["forceReleaseCharacter", "forceAssignCharacter"] as const;

/** The jobs the character options menu offers right now: a code can be made or revoked, and a player can release. */
export function characterMenuJobs(offers: {
  canManageRecoveryCode: boolean;
  hasRecoveryCode: boolean;
  canPlayerRelease: boolean;
}): string[] {
  const jobs: string[] = [];
  if (offers.canManageRecoveryCode) {
    jobs.push(offers.hasRecoveryCode ? "revokeRecoveryCode" : "registerRecoveryCode");
  }
  if (offers.canPlayerRelease) jobs.push("releaseCharacter");
  return jobs;
}

export const MANAGE_CHARACTER_JOBS = [
  "revealRecoveryCode",
  "registerRecoveryCode",
  "startCharacterDeletionJob",
] as const;
export const DELETE_CHARACTER_JOBS = ["processCharacterDeletionChunk"] as const;

export const CHAT_CONVERSATION_JOBS = ["sendChatMessage"] as const;

/** The jobs the Manage Chat window offers: a chat can be exported as a text file. */
export const MANAGE_CHAT_JOBS = ["exportChat"] as const;

export const CREATE_CAMPAIGN_JOBS = ["createCampaign"] as const;
export const CLAIM_CHARACTER_JOBS = ["lookupRecoveryCode", "claimCharacter"] as const;
export const MANAGE_CAMPAIGN_JOBS = ["startCampaignDeletionJob"] as const;
export const DELETE_CAMPAIGN_JOBS = ["processCampaignDeletionChunk"] as const;
export const CAMPAIGN_MENU_JOBS = ["repairSessionSummaries"] as const;

export const BEGIN_SESSION_JOBS = ["startSession"] as const;
export const SESSION_FORM_JOBS = ["adjustSessionXp", "closeSession", "applySessionXp"] as const;
export const DELETE_SESSION_JOBS = ["deleteSession"] as const;

export const CUSTOM_ITEM_FORM_JOBS = ["mutateCustomItem"] as const;
export const CUSTOM_ITEM_LIBRARY_JOBS = [
  "mutateCustomItem",
  "startCustomItemMutationJob",
  "processCustomItemMutationChunk",
] as const;

export const ONBOARDING_JOBS = [
  "createAccount",
  "updateDisplayName",
  "revealIdentityCode",
  "completeOnboarding",
] as const;
export const LINK_DEVICE_JOBS = ["linkDevice"] as const;
export const SETTINGS_JOBS = [
  "updateDisplayName",
  "revealIdentityCode",
  "registerIdentityCode",
] as const;
export const MANAGE_DEVICES_JOBS = [
  "listLinkedDevices",
  "renameLinkedDevice",
  "disconnectDevice",
  "disconnectOtherDevice",
] as const;
export const DELETE_ACCOUNT_JOBS = ["deleteAccount"] as const;
