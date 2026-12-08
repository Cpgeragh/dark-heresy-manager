// src/pages/CharacterSheet.tsx

import { FloatingSpot } from "../ui/FloatingSpot";
import {
  lazy,
  memo,
  Suspense,
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useTransition,
} from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useHeaderExtensionSetters } from "../context/useHeaderExtension";
import { CharacterKebabContent } from "./CharacterSheet/CharacterKebabContent";

import { useCharacterSheet } from "./CharacterSheet/useCharacterSheet";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Button } from "../ui/buttons/Button";
import { IconButton } from "../ui/buttons/IconButton";
import { uiLayerLocal } from "../ui/styles/layerStyles";
import { uiFloatingEdge } from "../ui/styles/floatingStyles";

import { VitalsTab } from "./CharacterSheet/VitalsTab";
import { InsanityTab } from "./CharacterSheet/InsanityTab";
import { CorruptionTab } from "./CharacterSheet/CorruptionTab";
import { CharacteristicsTab } from "./CharacterSheet/CharacteristicsTab";
import { CHARACTER_SHEET_JOBS } from "../context/wakeJobs";
import { useWakeServer } from "../context/useServerWake";
import { SkillsTab } from "./CharacterSheet/SkillsTab";
import { TraitsTab } from "../mechanics/traits/TraitsTab";
import { ArmourTab } from "./CharacterSheet/ArmourTab";
import { DrugsTab } from "./CharacterSheet/DrugsTab";
import { NotesTab } from "./CharacterSheet/NotesTab";
import { AdminTab } from "./CharacterSheet/AdminTab";
import { BackgroundTab } from "./CharacterSheet/BackgroundTab";
import { CompleteBackgroundSetupModal } from "./CharacterSheet/BackgroundTab/CompleteBackgroundSetupModal";
import { CompanionsTab } from "./CharacterSheet/CompanionsTab";

import { isTabId, type TabId } from "./CharacterSheet/types";
import type {
  CharacterHeader,
  WoundsBlock,
  FateBlock,
  InsanityBlock,
  CorruptionBlock,
  ExperienceBlock,
  SkillEntry,
  TalentsAndTraitsBlock,
  WeaponTrainingBlock,
  RangedWeapon,
  MeleeWeapon,
  GrenadeItem,
  ShieldItem,
  WornArmourPiece,
  GearItem,
  ConsumableItem,
  DrugItem,
  CyberneticItem,
  ArcheotechItem,
  PsychicBlock,
  CompanionItem,
  NoteEntry,
} from "../types/Character";

import { exportCharacterJson } from "../utils/exportCharacter";
import { isBackgroundComplete } from "../utils/characterFactory";
import { buildChatId, getSpentXp } from "shared-rules";
import { useReleaseFlow } from "../components/chat/useReleaseFlow";
import { useRevokeRecoveryCodeFlow } from "./CharacterSheet/useRevokeRecoveryCodeFlow";
import {
  reconcileCharacterSpentXp,
  registerRecoveryCode,
  revokeRecoveryCode,
} from "../services/characterService";
import { SectionDrawer } from "../components/SectionDrawer";
import { getSheetNavigation } from "./CharacterSheet/sectionNavigation";
import { useUserProfile } from "../hooks/useUserProfile";
import { useRouteActive, useRouteLoading, useRouteLoadTimedOut } from "../context/useRouteReady";
import { PendingOverlay } from "../ui/PendingOverlay";
import { ROUTES } from "../constants/routes";
import { RouteLoadError } from "../ui/RouteLoadError";
import { recordComponentRender } from "../performance/performanceMetrics";
import type { PatchOptions } from "../hooks/useOptimisticOverlay";
import { TitleToolbar } from "../ui/TitleToolbar";
import { PageShell } from "../ui/PageShell";
import { ErrorPage } from "../ui/ErrorPage";
import { ChevronUpIcon } from "../ui/icons/ChevronUpIcon";
import {
  uiTextBody,
  uiTextError,
  uiStackBody,
  uiTextErrorLineBody,
  uiTextNoticeBody,
} from "../ui/styles/editableStyles";
import {
  CampaignCustomItemsScope,
  useCampaignCustomItemsRaw,
} from "../hooks/useCampaignCustomItems";
import { useCampaignsContext } from "../context/useCampaignsContext";
import { PersonalNotesContext, type SavePersonalNotes } from "../context/PersonalNotesContext";
import { useToast } from "../components/Toast";
import { buildPersonalNotesChange } from "../utils/personalNotes";
import { withVitalsWithinTotals } from "../mechanics/talents/vitalsTotals";
import { colourFillFloating, colourShadowRaised } from "../ui/styles/colourTokens";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiTextSizeBody, uiTextSizeHeading } from "../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../ui/styles/typographyStyles";
import { uiMessageBlock } from "../ui/styles/paddingStyles";
import { uiSpaceBelow } from "../ui/styles/marginStyles";

import { uiSquareButtonSize, uiPlaceholderMinHeight } from "../ui/styles/sizeStyles";
const TalentsTab = memo(
  lazy(() =>
    import("../mechanics/talents/TalentsTab").then(({ TalentsTab }) => ({ default: TalentsTab }))
  )
);
const ElitePackagesTab = memo(
  lazy(() =>
    import("../mechanics/eliteAdvances/ElitePackagesTab").then(({ ElitePackagesTab }) => ({
      default: ElitePackagesTab,
    }))
  )
);
const EliteSkillsTab = memo(
  lazy(() =>
    import("../mechanics/eliteAdvances/EliteSkillsTab").then(({ EliteSkillsTab }) => ({
      default: EliteSkillsTab,
    }))
  )
);
const EliteTalentsTab = memo(
  lazy(() =>
    import("../mechanics/eliteAdvances/EliteTalentsTab").then(({ EliteTalentsTab }) => ({
      default: EliteTalentsTab,
    }))
  )
);
const WeaponsTab = memo(
  lazy(() =>
    import("./CharacterSheet/WeaponsTab").then(({ WeaponsTab }) => ({ default: WeaponsTab }))
  )
);
const CyberneticsTab = memo(
  lazy(() =>
    import("./CharacterSheet/CyberneticsTab").then(({ CyberneticsTab }) => ({
      default: CyberneticsTab,
    }))
  )
);
const PsychicTab = memo(
  lazy(() =>
    import("./CharacterSheet/PsychicTab").then(({ PsychicTab }) => ({ default: PsychicTab }))
  )
);
const GearTab = memo(
  lazy(() => import("./CharacterSheet/GearTab").then(({ GearTab }) => ({ default: GearTab })))
);
const ArcheotechTab = lazy(() =>
  import("./CharacterSheet/ArcheotechTab").then(({ ArcheotechTab }) => ({
    default: ArcheotechTab,
  }))
);
const ExperienceTab = lazy(() =>
  import("./CharacterSheet/ExperienceTab").then(({ ExperienceTab }) => ({
    default: ExperienceTab,
  }))
);
const WeaponTrainingTab = lazy(() =>
  import("./CharacterSheet/WeaponTrainingTab").then(({ WeaponTrainingTab }) => ({
    default: WeaponTrainingTab,
  }))
);

function ReleasingFrame() {
  return (
    <div className={uiPlaceholderMinHeight}>
      <PendingOverlay active cover="page" />
    </div>
  );
}

function TabSuspenseFallback() {
  useRouteLoading(true);
  return (
    <div className={uiPlaceholderMinHeight}>
      <PendingOverlay active cover="page" />
    </div>
  );
}

const MemoizedCharacteristicsTab = memo(CharacteristicsTab);
const MemoizedSkillsTab = memo(SkillsTab);
const MemoizedArmourTab = memo(ArmourTab);

const EMPTY_CYBERNETICS: CyberneticItem[] = [];
const EMPTY_ARCHAEOTECH: ArcheotechItem[] = [];
const EMPTY_RANGED_WEAPONS: RangedWeapon[] = [];
const EMPTY_MELEE_WEAPONS: MeleeWeapon[] = [];
const EMPTY_ARMOUR: WornArmourPiece[] = [];
const EMPTY_GRENADES: GrenadeItem[] = [];
const EMPTY_SHIELDS: ShieldItem[] = [];
const EMPTY_CONSUMABLES: ConsumableItem[] = [];
const EMPTY_GEAR: GearItem[] = [];
const EMPTY_COMPANIONS: CompanionItem[] = [];
const EMPTY_DRUGS: DrugItem[] = [];
const EMPTY_NOTES: NoteEntry[] = [];

function isPermissionDenied(error: Error | null): boolean {
  if (!error) return false;
  const code = (error as Error & { code?: unknown }).code;
  return code === "permission-denied" || error.message.includes("permission-denied");
}

// ================================================================
// COMPONENT
// ================================================================

export default function CharacterSheet({
  effectiveUserId,
  effectiveUserFirstName,
}: {
  effectiveUserId: string;
  effectiveUserFirstName: string;
}) {
  recordComponentRender("CharacterSheet");
  useWakeServer(CHARACTER_SHEET_JOBS);
  const params = useParams<{ campaignId: string; characterId: string }>();
  const { dmCampaigns, playerCampaigns } = useCampaignsContext();
  const toast = useToast();

  const {
    path,
    character,
    characterLoading,
    characterError,
    allowedToEdit,
    isOwner,
    canPlayerRelease,
    isDM,
    isDMLoading,
    memberIds,

    getCharField,
    getEffectiveCharTotal,
    getCharBonus,
    characteristicModifierTotals,
    characteristicModifierSources,
    updateCharacteristic,
    updateField,
    patchField,
    patchFieldWithResult,
    patchFieldsWithResult,
    patchCollectionField,
    adjustXp,
    releaseCharacter,
    dmForceRelease,
    dmForceAssign,
    dmToggleEdit,

    // Loading states
    isReleasing,
    isDmForceReleasing,
    isDmForceAssigning,
    isDmTogglingEdit,
    isUpdating,
  } = useCharacterSheet({
    campaignIdParam: params.campaignId,
    characterIdParam: params.characterId,
    effectiveUserId,
  });

  const knownRole = !isDMLoading
    ? isDM
      ? "admin"
      : "picker"
    : dmCampaigns.some((item) => item.id === params.campaignId)
      ? "admin"
      : playerCampaigns.some((item) => item.id === params.campaignId)
        ? "picker"
        : null;

  const {
    items: customItems,
    loading: customItemsLoading,
    error: customItemsError,
  } = useCampaignCustomItemsRaw({
    campaignId: params.campaignId,
    mode: knownRole ?? "picker",
    userId: effectiveUserId,
  });

  useEffect(() => {
    if (!params.campaignId || !params.characterId) return;
    // Start the split tab downloads during the existing character load.
    void Promise.all([
      import("./CharacterSheet/WeaponsTab"),
      import("./CharacterSheet/GearTab"),
      import("./CharacterSheet/ArcheotechTab"),
      import("./CharacterSheet/CyberneticsTab"),
      import("../mechanics/talents/TalentsTab"),
      import("../mechanics/eliteAdvances/ElitePackagesTab"),
      import("../mechanics/eliteAdvances/EliteSkillsTab"),
      import("../mechanics/eliteAdvances/EliteTalentsTab"),
      import("./CharacterSheet/PsychicTab"),
      import("./CharacterSheet/ExperienceTab"),
      import("./CharacterSheet/WeaponTrainingTab"),
    ]);
  }, [params.campaignId, params.characterId]);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const requestedTabIsAllowed = isTabId(requestedTab) && (requestedTab !== "admin" || isDM);
  const activeTab: TabId = requestedTabIsAllowed ? requestedTab : "stats";

  useEffect(() => {
    if (isDMLoading || requestedTab === null || requestedTabIsAllowed) return;
    navigate("?tab=stats", { replace: true });
  }, [isDMLoading, navigate, requestedTab, requestedTabIsAllowed]);

  // The owner's player name is derived live from their public profile so it
  // stays in sync with their account first name (falls back to the legacy
  // header.playerName for characters claimed before profiles existed).
  const ownerUserId = character?.userId;
  const isEffectiveUserOwner = !!ownerUserId && ownerUserId === effectiveUserId;
  const {
    firstName: subscribedOwnerFirstName,
    loading: subscribedOwnerProfileLoading,
    error: ownerProfileError,
  } = useUserProfile(ownerUserId && !isEffectiveUserOwner ? ownerUserId : null);
  const ownerFirstName = isEffectiveUserOwner ? effectiveUserFirstName : subscribedOwnerFirstName;
  const ownerName = ownerFirstName ?? character?.header.playerName?.trim() ?? null;
  const ownerProfileUnresolved =
    !!ownerUserId &&
    !isEffectiveUserOwner &&
    (subscribedOwnerProfileLoading || ownerProfileError !== null);
  const psyRating = useMemo(
    () =>
      (character?.talentsAndTraits.talents ?? []).reduce((max, entry) => {
        const match = entry.talentId.match(/^psy-rating-(\d+)$/);
        return match ? Math.max(max, parseInt(match[1], 10)) : max;
      }, 0),
    [character?.talentsAndTraits.talents]
  );

  const [tabPending, startTabTransition] = useTransition();
  const handleTabChange = useCallback(
    (tab: TabId) => {
      startTabTransition(() => navigate(`?tab=${tab}`));
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [navigate, startTabTransition]
  );

  const basePath = `/campaign/${params.campaignId}/character/${params.characterId}`;

  // Players must explicitly confirm their required Background setup before
  // entering the sheet. DM browsing is never gated, and confirmation is
  // permanent even if a field is changed later.
  const backgroundSatisfied = character ? isBackgroundComplete(character) : true;

  // Single source of truth for experience.spent, recalculated from what's
  // actually owned. The local comparison avoids a transaction read in the
  // normal case; the service rechecks a fresh snapshot before correcting only
  // the derived nested field, making concurrent tabs settle after one write.
  useEffect(() => {
    if (!character || !allowedToEdit) return;
    const computedSpent = getSpentXp(character);
    if (character.experience.spent === computedSpent) return;
    void reconcileCharacterSpentXp(character.campaignId, character.id).catch((error) => {
      console.error("Failed to reconcile XP spent:", error);
    });
  }, [character, allowedToEdit]);

  useEffect(() => {
    window.history.pushState(null, "", window.location.href);

    const handlePopState = () => {
      const onCharSheet = window.location.pathname.startsWith(basePath);
      const atFloor = onCharSheet && !window.location.search.includes("tab=");

      if (!onCharSheet) {
        // Safety net: redirect back if somehow the sentinel was exhausted
        navigate(`${basePath}?tab=stats`, { replace: true });
      } else if (atFloor) {
        // Hit the floor (stats, no tab param), replenish the sentinel
        window.history.pushState(null, "", window.location.href);
      }
      // Tab-to-tab back navigation: do nothing, works normally
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [basePath, navigate]);

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 200);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const {
    setBackHref,
    clearBackHref,
    setKebabContent,
    clearKebabContent,
    setChatTarget,
    clearChatTarget,
    setHeaderTitle,
    clearHeaderTitle,
  } = useHeaderExtensionSetters();

  const characterRouteKey = path ? `${path.campaignId}/${path.characterId}` : null;
  const [loadedCharacterRouteKey, setLoadedCharacterRouteKey] = useState<string | null>(null);

  if (character && characterRouteKey && loadedCharacterRouteKey !== characterRouteKey) {
    setLoadedCharacterRouteKey(characterRouteKey);
  }

  const accessWasRevoked =
    characterRouteKey !== null &&
    loadedCharacterRouteKey === characterRouteKey &&
    isPermissionDenied(characterError);

  const routeActive = useRouteActive();
  const routeTimedOut = useRouteLoadTimedOut();
  useRouteLoading(characterLoading || isDMLoading || customItemsLoading);

  // A release closes the chat, so the player is asked what to do with it before the page moves.
  const chatOwnerId = character?.userId ?? null;
  const releaseChatId =
    path && chatOwnerId ? buildChatId(path.campaignId, path.characterId, chatOwnerId) : null;

  const playerRelease = useReleaseFlow({
    accountId: effectiveUserId,
    chatId: releaseChatId,
    release: releaseCharacter,
    onFinished: () => {
      clearKebabContent();
      navigate(ROUTES.DASHBOARD, { replace: true });
    },
    confirm: {
      title: "Release This Character?",
      message:
        "Unlinks this character from your account. To move devices, connect the new device with your account recovery code instead.",
      confirmLabel: "Release",
    },
  });

  const dmRelease = useReleaseFlow({
    accountId: effectiveUserId,
    chatId: releaseChatId,
    release: dmForceRelease,
    onFinished: () => undefined,
    confirm: {
      title: "Force Release This Character?",
      message:
        "This removes the player's ownership at once. They lose access to the character and your chat with them is closed, but the messages stay.",
      confirmLabel: "Force release",
    },
  });

  useEffect(() => {
    if (!accessWasRevoked || playerRelease.active) return;
    if (routeActive) clearKebabContent();
    navigate(ROUTES.DASHBOARD, { replace: true });
  }, [accessWasRevoked, playerRelease.active, routeActive, clearKebabContent, navigate]);

  const handleGenerateRecoveryCode = useCallback(async () => {
    if (!params.campaignId || !params.characterId) return;
    await registerRecoveryCode(params.campaignId, params.characterId);
  }, [params.campaignId, params.characterId]);

  const handleRevokeRecoveryCode = useCallback(async () => {
    if (!params.campaignId || !params.characterId) return;
    await revokeRecoveryCode(params.campaignId, params.characterId);
  }, [params.campaignId, params.characterId]);

  const revokeRecoveryCodeFlow = useRevokeRecoveryCodeFlow(handleRevokeRecoveryCode);

  useLayoutEffect(() => {
    if (!routeActive || !character || isDMLoading) return;

    setBackHref(ROUTES.DASHBOARD);

    setKebabContent(
      <CharacterKebabContent
        recoveryCode={character.recoveryCode}
        canManageRecoveryCode={isDM}
        onGenerateRecoveryCode={handleGenerateRecoveryCode}
        onRequestRevoke={revokeRecoveryCodeFlow.begin}
        canExport={isDM || isOwner}
        onExport={() => exportCharacterJson(character)}
        canPlayerRelease={canPlayerRelease}
        onPlayerRelease={playerRelease.begin}
        isReleasing={isReleasing}
      />
    );

    return () => {
      clearBackHref();
      clearKebabContent();
    };
  }, [
    routeActive,
    character,
    isDM,
    isDMLoading,
    isOwner,
    canPlayerRelease,
    playerRelease.begin,
    handleGenerateRecoveryCode,
    revokeRecoveryCodeFlow.begin,
    isReleasing,
    setBackHref,
    clearBackHref,
    setKebabContent,
    clearKebabContent,
  ]);

  // The header Messages button opens this character's chat while the sheet is showing.
  const characterOwnerId = character?.userId ?? null;
  const characterDisplayName = character?.header?.characterName;
  const characterLoaded = Boolean(character);
  // The character's name takes the place of the app's name in the top bar.
  useLayoutEffect(() => {
    if (!routeActive || !characterLoaded) return;
    setHeaderTitle(characterDisplayName?.trim() || "Unnamed Character");
    return () => clearHeaderTitle();
  }, [routeActive, characterLoaded, characterDisplayName, setHeaderTitle, clearHeaderTitle]);
  useLayoutEffect(() => {
    if (!routeActive || !path || !characterLoaded) return;
    setChatTarget({
      campaignId: path.campaignId,
      characterId: path.characterId,
      playerAccountId: characterOwnerId,
      characterName: characterDisplayName,
    });
    return () => clearChatTarget();
  }, [
    routeActive,
    path,
    characterLoaded,
    characterOwnerId,
    characterDisplayName,
    setChatTarget,
    clearChatTarget,
  ]);

  // ================================================================
  // STABLE UPDATE CALLBACKS (eliminate inline functions)
  // ================================================================

  const handleUpdateHeader = useCallback(
    (next: CharacterHeader, options?: PatchOptions) => patchField("header", next, options),
    [patchField]
  );

  const handleUpdateWounds = useCallback(
    (next: WoundsBlock, options?: PatchOptions) => patchField("wounds", next, options),
    [patchField]
  );

  const handleUpdateFate = useCallback(
    (next: FateBlock, options?: PatchOptions) => patchField("fate", next, options),
    [patchField]
  );

  const handleUpdateInsanity = useCallback(
    (next: InsanityBlock, options?: PatchOptions) =>
      patchFieldWithResult("insanity", next, options),
    [patchFieldWithResult]
  );

  const handleUpdateCorruption = useCallback(
    (next: CorruptionBlock, options?: PatchOptions) => patchField("corruption", next, options),
    [patchField]
  );

  const handleUpdateSkills = useCallback(
    (next: SkillEntry[], options?: PatchOptions) => patchFieldWithResult("skills", next, options),
    [patchFieldWithResult]
  );

  // Read at save time, so that the save callbacks keep one identity while the character changes.
  const savedCharacter = useRef(character);
  useLayoutEffect(() => {
    savedCharacter.current = character;
  });

  // A save that changes talents goes through here, so that a lowered Wounds or Fate Point total
  // takes the current value down with it in the same save.
  const saveCharacterFields = useCallback(
    (partial: Record<string, unknown>) => {
      const current = savedCharacter.current;
      return patchFieldsWithResult(current ? withVitalsWithinTotals(current, partial) : partial);
    },
    [patchFieldsWithResult]
  );

  const handleUpdateTalents = useCallback(
    (next: TalentsAndTraitsBlock) => {
      const current = savedCharacter.current;
      const partial = { talentsAndTraits: next };
      const within = current ? withVitalsWithinTotals(current, partial) : partial;
      return Object.keys(within).length === 1
        ? patchField("talentsAndTraits", next)
        : patchFieldsWithResult(within);
    },
    [patchField, patchFieldsWithResult]
  );

  const handleUpdateWeaponTraining = useCallback(
    (next: WeaponTrainingBlock, options?: PatchOptions) =>
      patchFieldWithResult("weaponTraining", next, options),
    [patchFieldWithResult]
  );

  const handleUpdateRangedWeapons = useCallback(
    (next: RangedWeapon[], options?: PatchOptions) =>
      patchCollectionField(
        "rangedWeapons",
        character?.rangedWeapons ?? EMPTY_RANGED_WEAPONS,
        next,
        options
      ),
    [character?.rangedWeapons, patchCollectionField]
  );

  const handleUpdateMeleeWeapons = useCallback(
    (next: MeleeWeapon[], options?: PatchOptions) =>
      patchCollectionField(
        "meleeWeapons",
        character?.meleeWeapons ?? EMPTY_MELEE_WEAPONS,
        next,
        options
      ),
    [character?.meleeWeapons, patchCollectionField]
  );

  const handleUpdateArmour = useCallback(
    (next: WornArmourPiece[], options?: PatchOptions) =>
      patchCollectionField("armour", character?.armour ?? EMPTY_ARMOUR, next, options),
    [character?.armour, patchCollectionField]
  );

  const handleUpdatePsychic = useCallback(
    (next: PsychicBlock, options?: PatchOptions) => patchField("psychic", next, options),
    [patchField]
  );

  const handleUpdateGear = useCallback(
    (next: GearItem[], options?: PatchOptions) => patchField("gear", next, options),
    [patchField]
  );

  const handleUpdateCompanions = useCallback(
    (next: CompanionItem[], options?: PatchOptions) => patchField("companions", next, options),
    [patchField]
  );

  const handleUpdateConsumables = useCallback(
    (next: ConsumableItem[], options?: PatchOptions) =>
      patchCollectionField(
        "consumables",
        character?.consumables ?? EMPTY_CONSUMABLES,
        next,
        options
      ),
    [character?.consumables, patchCollectionField]
  );

  const handleUpdateDrugs = useCallback(
    (next: DrugItem[], options?: PatchOptions) =>
      patchCollectionField("drugs", character?.drugs ?? EMPTY_DRUGS, next, options),
    [character?.drugs, patchCollectionField]
  );

  const handleUpdateGrenades = useCallback(
    (next: GrenadeItem[], options?: PatchOptions) =>
      patchCollectionField("grenades", character?.grenades ?? EMPTY_GRENADES, next, options),
    [character?.grenades, patchCollectionField]
  );

  const handleUpdateShields = useCallback(
    (next: ShieldItem[], options?: PatchOptions) => patchField("shields", next, options),
    [patchField]
  );

  const handleUpdateCybernetics = useCallback(
    (next: CyberneticItem[], options?: PatchOptions) => patchField("cybernetics", next, options),
    [patchField]
  );

  const handleUpdateNotes = useCallback(
    (value: NoteEntry[], options?: PatchOptions) => patchField("notes", value, options),
    [patchField]
  );

  const handleUpdateExperience = useCallback(
    (next: ExperienceBlock) => patchFieldWithResult("experience", next),
    [patchFieldWithResult]
  );

  const handleUpdateArcheotech = useCallback(
    (next: ArcheotechItem[], options?: PatchOptions) => patchField("archeotech", next, options),
    [patchField]
  );

  const savePersonalNotes = useCallback<SavePersonalNotes>(
    async (collection, id, text) => {
      if (!character) return false;
      const change = buildPersonalNotesChange(character, collection, id, text);
      if (!change) {
        toast.error("That entry is no longer on this character.");
        return false;
      }
      switch (change.field) {
        case "skills":
          return handleUpdateSkills(change.value);
        case "talentsAndTraits":
          return handleUpdateTalents(change.value);
        case "corruption":
          return handleUpdateCorruption(change.value);
        case "insanity":
          return handleUpdateInsanity(change.value);
        case "gear":
          return handleUpdateGear(change.value);
        case "consumables":
          return handleUpdateConsumables(change.value);
        case "drugs":
          return handleUpdateDrugs(change.value);
        case "cybernetics":
          return handleUpdateCybernetics(change.value);
        case "armour":
          return handleUpdateArmour(change.value);
        case "archeotech":
          return handleUpdateArcheotech(change.value);
        case "rangedWeapons":
          return handleUpdateRangedWeapons(change.value);
        case "meleeWeapons":
          return handleUpdateMeleeWeapons(change.value);
        case "grenades":
          return handleUpdateGrenades(change.value);
        case "shields":
          return handleUpdateShields(change.value);
        case "psychic":
          return handleUpdatePsychic(change.value);
        case "companions":
          return handleUpdateCompanions(change.value);
      }
    },
    [
      character,
      toast,
      handleUpdateSkills,
      handleUpdateTalents,
      handleUpdateCorruption,
      handleUpdateInsanity,
      handleUpdateGear,
      handleUpdateConsumables,
      handleUpdateDrugs,
      handleUpdateCybernetics,
      handleUpdateArmour,
      handleUpdateArcheotech,
      handleUpdateRangedWeapons,
      handleUpdateMeleeWeapons,
      handleUpdateGrenades,
      handleUpdateShields,
      handleUpdatePsychic,
      handleUpdateCompanions,
    ]
  );

  // ================================================================
  // RENDERING LOGIC
  // ================================================================

  if (!path) {
    return <ErrorPage title="Invalid Character Route" />;
  }

  const releaseModals = (
    <>
      {playerRelease.modals}
      {dmRelease.modals}
    </>
  );

  if (isReleasing || accessWasRevoked) {
    return (
      <>
        <ReleasingFrame />
        {releaseModals}
      </>
    );
  }

  if (characterLoading || isDMLoading || customItemsLoading) {
    return routeTimedOut ? <RouteLoadError resource="character" fullPage /> : null;
  }

  if (characterError || customItemsError) {
    return <RouteLoadError resource="character" fullPage />;
  }

  if (!character) {
    return (
      <div className={`${uiMessageBlock} text-center ${uiStackBody}`}>
        <p className={`${uiTextSizeHeading} ${uiWeightStrong} ${uiTextError}`}>
          Character not found.
        </p>
        <p className={`${uiTextSizeBody} ${uiTextBody}`}>
          This character may have been deleted or the link is invalid.
        </p>
      </div>
    );
  }

  if (!isDM && !backgroundSatisfied) {
    return (
      <CompleteBackgroundSetupModal
        header={character.header}
        talents={character.talentsAndTraits}
        editable={allowedToEdit}
        saving={isUpdating}
        cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
        gear={character.gear ?? EMPTY_GEAR}
        onUpdateCharacter={saveCharacterFields}
        onReturnToDashboard={() => navigate(ROUTES.DASHBOARD)}
        onComplete={() => {
          void updateField("backgroundComplete", true);
        }}
      />
    );
  }

  const TAB_TITLES: Record<TabId, string> = {
    vitals: "Vitals",
    insanity: "Insanity",
    corruption: "Corruption & Mutations",
    stats: "Characteristics",
    skills: "Skills",
    talents: "Talents",
    "elite-packages": "Elite Packages",
    "elite-skills": "Elite Skills",
    "elite-talents": "Elite Talents",
    training: "Weapon Training",
    traits: "Traits",
    weapons: "Weapons",
    armour: "Armour",
    cybernetics: "Cybernetics",
    psychic: "Psychic Powers",
    gear: "Gear",
    companions: "Companions",
    drugs: "Drugs",
    xp: "Experience",
    notes: "Notes",
    background: "Background",
    archeotech: "Archeotech",
    admin: "Admin",
  };

  const sheetContent = (
    <CampaignCustomItemsScope
      campaignId={params.campaignId ?? ""}
      userId={effectiveUserId}
      mode={isDM ? "admin" : "picker"}
      result={{ items: customItems, loading: customItemsLoading, error: customItemsError }}
    >
      <PageShell>
        {ownerProfileError && (
          <p className={uiTextNoticeBody}>
            Unable to refresh the owner&apos;s profile name; showing the stored name.
          </p>
        )}

        {/* Balanced page toolbar: navigation, centred title, matching spacer */}
        <TitleToolbar
          title={TAB_TITLES[activeTab]}
          left={
            <SectionDrawer
              navigation={getSheetNavigation(isDM)}
              activePage={activeTab}
              onPageChange={(id) => {
                if (isTabId(id)) handleTabChange(id);
              }}
            />
          }
        />

        {/* CONTENT CONTAINER */}
        <div className="relative" role="tabpanel" aria-label={`${activeTab} content`}>
          <FloatingSpot>
            <ErrorBoundary
              fallback={
                <div className={`${uiMessageBlock} text-center ${uiStackBody}`}>
                  <div>
                    <p className={`${uiTextSizeHeading} ${uiWeightStrong} ${uiSpaceBelow}`}>
                      Failed to load this tab
                    </p>
                    <p className={uiTextErrorLineBody}>
                      An error occurred while displaying this content.
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => handleTabChange("vitals")}>
                    Back to Overview
                  </Button>
                </div>
              }
            >
              <Suspense fallback={<TabSuspenseFallback />}>
                {activeTab === "vitals" && (
                  <VitalsTab
                    character={character}
                    editable={allowedToEdit}
                    toughnessBonus={getCharBonus("t")}
                    talents={character.talentsAndTraits}
                    onUpdateWounds={handleUpdateWounds}
                    onUpdateFate={handleUpdateFate}
                  />
                )}

                {activeTab === "insanity" && (
                  <InsanityTab
                    insanity={character.insanity}
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateInsanity}
                  />
                )}

                {activeTab === "corruption" && (
                  <CorruptionTab
                    corruption={character.corruption}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateCorruption}
                  />
                )}

                {activeTab === "stats" && (
                  <MemoizedCharacteristicsTab
                    getCharField={getCharField}
                    getEffectiveCharTotal={getEffectiveCharTotal}
                    getCharBonus={getCharBonus}
                    editable={allowedToEdit}
                    modifierTotals={characteristicModifierTotals}
                    modifierSources={characteristicModifierSources}
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    rank={character.header.rank}
                    alternateRanks={character.experience.alternateRanks}
                    updateCharacteristic={updateCharacteristic}
                  />
                )}

                {activeTab === "skills" && (
                  <MemoizedSkillsTab
                    skills={character.skills}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateSkills}
                    getCharField={getCharField}
                    modifierTotals={characteristicModifierTotals}
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    rank={character.header.rank}
                    alternateRanks={character.experience.alternateRanks}
                  />
                )}

                {activeTab === "talents" && (
                  <TalentsTab
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    rank={character.header.rank}
                    alternateRanks={character.experience.alternateRanks}
                    psychic={character.psychic}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    rangedWeapons={character.rangedWeapons}
                    meleeWeapons={character.meleeWeapons}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    insanity={character.insanity}
                    willpowerBonus={getCharBonus("wp")}
                    weaponTraining={character.weaponTraining}
                    isDM={isDM}
                    editable={allowedToEdit}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "elite-packages" && (
                  <ElitePackagesTab
                    talents={character.talentsAndTraits}
                    skills={character.skills}
                    experience={character.experience}
                    insanity={character.insanity}
                    psychic={character.psychic}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    rangedWeapons={character.rangedWeapons}
                    meleeWeapons={character.meleeWeapons}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    weaponTraining={character.weaponTraining}
                    career={character.header.career}
                    rank={character.header.rank}
                    isDM={isDM}
                    editable={allowedToEdit}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "elite-skills" && (
                  <EliteSkillsTab
                    skills={character.skills}
                    talents={character.talentsAndTraits}
                    experience={character.experience}
                    weaponTraining={character.weaponTraining}
                    career={character.header.career}
                    rank={character.header.rank}
                    isDM={isDM}
                    editable={allowedToEdit}
                    getCharField={getCharField}
                    modifierTotals={characteristicModifierTotals}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "elite-talents" && (
                  <EliteTalentsTab
                    talents={character.talentsAndTraits}
                    skills={character.skills}
                    experience={character.experience}
                    insanity={character.insanity}
                    psychic={character.psychic}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    rangedWeapons={character.rangedWeapons}
                    meleeWeapons={character.meleeWeapons}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    willpowerBonus={getCharBonus("wp")}
                    weaponTraining={character.weaponTraining}
                    career={character.header.career}
                    rank={character.header.rank}
                    isDM={isDM}
                    editable={allowedToEdit}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "training" && (
                  <WeaponTrainingTab
                    weaponTraining={character.weaponTraining}
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    rank={character.header.rank}
                    alternateRanks={character.experience.alternateRanks}
                    editable={allowedToEdit}
                    isDM={isDM}
                    onUpdate={handleUpdateWeaponTraining}
                  />
                )}

                {activeTab === "traits" && (
                  <TraitsTab
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                    rank={character.header.rank}
                    alternateRanks={character.experience.alternateRanks}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    gear={character.gear ?? EMPTY_GEAR}
                    editable={allowedToEdit}
                    onUpdateCharacter={saveCharacterFields}
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                  />
                )}

                {activeTab === "weapons" && (
                  <WeaponsTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    rangedWeapons={character.rangedWeapons}
                    meleeWeapons={character.meleeWeapons}
                    grenades={character.grenades ?? EMPTY_GRENADES}
                    editable={allowedToEdit}
                    strengthBonus={getCharBonus("s")}
                    knaveOfPistols={character.experience.alternateRanks?.some(
                      (selection) => selection.alternateRankId === "metallican-gunslinger"
                    )}
                    onUpdateRanged={handleUpdateRangedWeapons}
                    onUpdateMelee={handleUpdateMeleeWeapons}
                    onUpdateGrenades={handleUpdateGrenades}
                    shields={character.shields ?? EMPTY_SHIELDS}
                    onUpdateShields={handleUpdateShields}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    onUpdateArcheotech={handleUpdateArcheotech}
                  />
                )}

                {activeTab === "armour" && (
                  <MemoizedArmourTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    armour={character.armour}
                    toughnessBonus={getCharBonus("t")}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateArmour}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    onUpdateArcheotech={handleUpdateArcheotech}
                    traits={character.talentsAndTraits.traits}
                    talents={character.talentsAndTraits}
                    career={character.header.career}
                  />
                )}

                {activeTab === "cybernetics" && (
                  <CyberneticsTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    rangedWeapons={character.rangedWeapons}
                    meleeWeapons={character.meleeWeapons}
                    strengthBonus={getCharBonus("s")}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateCybernetics}
                    onUpdateRanged={handleUpdateRangedWeapons}
                    onUpdateMelee={handleUpdateMeleeWeapons}
                    onUpdateCharacter={saveCharacterFields}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    onUpdateArcheotech={handleUpdateArcheotech}
                  />
                )}

                {activeTab === "psychic" && (
                  <PsychicTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    psychic={character.psychic}
                    talents={character.talentsAndTraits}
                    psyRating={psyRating}
                    editable={allowedToEdit}
                    onUpdate={handleUpdatePsychic}
                  />
                )}

                {activeTab === "gear" && (
                  <GearTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    gear={character.gear}
                    consumables={character.consumables ?? EMPTY_CONSUMABLES}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateGear}
                    onUpdateConsumables={handleUpdateConsumables}
                  />
                )}

                {activeTab === "companions" && (
                  <CompanionsTab
                    companions={character.companions ?? EMPTY_COMPANIONS}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateCompanions}
                  />
                )}

                {activeTab === "drugs" && (
                  <DrugsTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    drugs={character.drugs ?? EMPTY_DRUGS}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateDrugs}
                  />
                )}

                {activeTab === "xp" && (
                  <ExperienceTab
                    campaignId={character.campaignId}
                    character={character}
                    isDM={isDM}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateExperience}
                    onAdjustXp={adjustXp}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "notes" && (
                  <NotesTab
                    notes={character.notes ?? EMPTY_NOTES}
                    editable={allowedToEdit}
                    onSave={handleUpdateNotes}
                  />
                )}

                {activeTab === "background" && (
                  <BackgroundTab
                    header={character.header}
                    talents={character.talentsAndTraits}
                    cybernetics={character.cybernetics ?? EMPTY_CYBERNETICS}
                    editable={allowedToEdit}
                    playerName={ownerName}
                    hasLivePlayerName={ownerFirstName !== null}
                    playerNameProfileUnresolved={ownerProfileUnresolved}
                    onUpdateHeader={handleUpdateHeader}
                    onUpdateTalents={handleUpdateTalents}
                    gear={character.gear ?? EMPTY_GEAR}
                    experience={character.experience}
                    insanity={character.insanity}
                    onUpdateCharacter={saveCharacterFields}
                  />
                )}

                {activeTab === "archeotech" && (
                  <ArcheotechTab
                    campaignId={path.campaignId}
                    characterId={character.id}
                    userId={effectiveUserId}
                    characterName={character.header.characterName}
                    isDM={isDM}
                    archeotech={character.archeotech ?? EMPTY_ARCHAEOTECH}
                    editable={allowedToEdit}
                    onUpdate={handleUpdateArcheotech}
                  />
                )}

                {activeTab === "admin" && isDM && (
                  <AdminTab
                    campaignId={path.campaignId}
                    character={character}
                    ownerName={ownerName}
                    onDMForceRelease={dmRelease.begin}
                    onDMForceAssign={dmForceAssign}
                    onDMToggleEdit={dmToggleEdit}
                    isDmForceReleasing={isDmForceReleasing}
                    isDmForceAssigning={isDmForceAssigning}
                    isDmTogglingEdit={isDmTogglingEdit}
                    memberIds={memberIds}
                  />
                )}
              </Suspense>
              <PendingOverlay active={tabPending} cover="page" />
            </ErrorBoundary>
          </FloatingSpot>
        </div>

        {showScrollTop && (
          <IconButton
            label="Scroll to top"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className={`fixed bottom-6 ${uiFloatingEdge} ${uiLayerLocal} ${uiSquareButtonSize} ${colourFillFloating} ${colourShadowRaised}`}
            icon={<ChevronUpIcon className={uiIconSize.px18} />}
          />
        )}

        {releaseModals}
        {revokeRecoveryCodeFlow.modal}
      </PageShell>
    </CampaignCustomItemsScope>
  );

  return (
    <PersonalNotesContext.Provider value={savePersonalNotes}>
      {sheetContent}
    </PersonalNotesContext.Provider>
  );
}
