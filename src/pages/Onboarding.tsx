// src/pages/Onboarding.tsx
// First-launch screen: the user gets a recovery code, or links this browser to
// an existing identity. Only shown once; after completion the user doc is marked
// onboarded: true and this screen is never shown again.

import { useWakeServer } from "../context/useServerWake";
import { ONBOARDING_JOBS } from "../context/wakeJobs";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { createAccount, getRecoveryCode } from "../services/identityService";
import { completeOnboarding, discardOnboardingSetup } from "../services/userAccountService";
import { saveFirstName } from "../services/profileService";
import {
  editableInputClass,
  uiDividerTop,
  uiInfoModalWrapper,
  uiPanelEdgePadding,
  uiStackBody,
  uiStackList,
  uiMainPadding,
} from "../ui/styles/editableStyles";
import { Button } from "../ui/buttons/Button";
import { TitleHeaderActionButton } from "../ui/buttons/TitleHeaderActionButton";
import { ArrowLeft } from "../ui/icons/PickerArrows";
import { RecoveryCodeDisplay } from "../ui/RecoveryCodeDisplay";
import { Panel } from "../ui/Panel";
import { IdentityRecoveryForm } from "../components/IdentityRecoveryForm";
import { useIdentityRecoveryFlow } from "../hooks/useIdentityRecoveryFlow";
import { AppHeaderShell } from "../components/AppHeaderShell";
import { CenteredTitleHeader } from "../ui/CenteredTitleHeader";
import { InfoModal } from "../components/InfoModal";
import { useToast } from "../components/Toast";
import { PRODUCT_LIMITS } from "../constants/productLimits";
import { formatFirstNameInput } from "../utils/firstName";
import {
  colourAmberPlain,
  colourTextPrimary,
  colourPageBackground,
} from "../ui/styles/colourTokens";
import { RequiredFieldsNote } from "../ui/forms/CustomFormFooter";
import { CheckboxRow } from "../ui/forms/CheckboxRow";
import { FormLabel } from "../ui/forms/FormLabel";
import { ConfirmModal } from "../ui/modals/ConfirmModal";
import {
  accountConnectionChanged,
  readAccountConnection,
  rememberAccountConnection,
} from "../services/accountConnectionMarker";
import { uiWidthContent } from "../ui/styles/widthStyles";
import { uiTextSizeBody } from "../ui/styles/textSizeStyles";
import { uiPanelBodyPadding } from "../ui/styles/paddingStyles";
import { uiSpaceBelowTight } from "../ui/styles/marginStyles";

import { uiScreenHeight } from "../ui/styles/sizeStyles";
import { uiGapPair } from "../ui/styles/gapStyles";
type Step = "welcome" | "show-code" | "link";

interface Props {
  user: User;
  onComplete: () => void;
  effectiveUserId: string;
  firstName: string | null;
}

export default function Onboarding({ user, onComplete, effectiveUserId, firstName }: Props) {
  useWakeServer(ONBOARDING_JOBS);
  const [previousAccount, setPreviousAccount] = useState(readAccountConnection);
  const [createNewConfirmed, setCreateNewConfirmed] = useState(false);
  const [confirmNewAccount, setConfirmNewAccount] = useState(false);
  useEffect(() => {
    const update = () => setPreviousAccount(readAccountConnection());
    window.addEventListener(accountConnectionChanged, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(accountConnectionChanged, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  // The current step lives in the URL (?step=…) so browser/phone Back and
  // Forward move between steps natively. Unknown/absent values → welcome.
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStep = searchParams.get("step");
  const step: Step = rawStep === "show-code" || rawStep === "link" ? rawStep : "welcome";

  const goToStep = (next: Step, replace = false) =>
    setSearchParams(next === "welcome" ? {} : { step: next }, { replace });

  const [code, setCode] = useState<string | null>(null);
  const [codeLoading, setCodeLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<"create" | "connect" | "finish" | null>(null);
  const busy = busyAction !== null;
  const busyRef = useRef(false);
  const [name, setName] = useState(firstName ?? "");
  const [deviceName, setDeviceName] = useState("");
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelSetupOpen, setCancelSetupOpen] = useState(false);
  const [connectAfterDiscard, setConnectAfterDiscard] = useState(false);
  const [discardingSetup, setDiscardingSetup] = useState(false);
  const discardingSetupRef = useRef(false);
  const previousStepRef = useRef(step);
  const allowShowCodeExitRef = useRef(false);
  const recoveryFlow = useIdentityRecoveryFlow();
  const failRecoveryCompletion = recoveryFlow.failCompletion;
  const resetRecoveryFlow = recoveryFlow.reset;
  const [awaitingLinkedProfile, setAwaitingLinkedProfile] = useState(false);
  const linkCompletionRef = useRef(false);
  const toast = useToast();
  const recoveryBusy = recoveryFlow.phase !== "idle" || recoveryFlow.linkRequestPending;

  useLayoutEffect(() => {
    const previousStep = previousStepRef.current;
    previousStepRef.current = step;
    if (previousStep !== "show-code" || step === "show-code") return;

    if (allowShowCodeExitRef.current) {
      allowShowCodeExitRef.current = false;
      return;
    }
    if (!code) return;

    setSearchParams({ step: "show-code" }, { replace: true });
    if (busyRef.current || discardingSetupRef.current) return;
    setCancelSetupOpen(true);
  }, [code, setSearchParams, step]);

  useEffect(() => {
    if (step === "link") return;
    resetRecoveryFlow();
    setAwaitingLinkedProfile(false);
    linkCompletionRef.current = false;
  }, [step, resetRecoveryFlow]);

  // Linking is non-destructive. Wait until the live device-link and profile
  // subscriptions have resolved the permanent account, then mark this local
  // browser's user document as onboarded and open the shared account.
  useEffect(() => {
    if (
      !awaitingLinkedProfile ||
      effectiveUserId === user.uid ||
      !firstName ||
      linkCompletionRef.current
    ) {
      return;
    }

    linkCompletionRef.current = true;
    let ignore = false;
    completeOnboarding()
      .then(() => {
        if (ignore) return;
        rememberAccountConnection(user.uid, effectiveUserId);
        setSearchParams({}, { replace: true });
        onComplete();
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to finish device linking:", err);
        linkCompletionRef.current = false;
        setAwaitingLinkedProfile(false);
        failRecoveryCompletion(
          "This device was linked, but setup could not be completed. Please try again."
        );
      });

    return () => {
      ignore = true;
    };
  }, [
    awaitingLinkedProfile,
    effectiveUserId,
    firstName,
    onComplete,
    setSearchParams,
    user.uid,
    failRecoveryCompletion,
  ]);

  useEffect(() => {
    if (!awaitingLinkedProfile) return;
    const timeout = window.setTimeout(() => {
      setAwaitingLinkedProfile(false);
      failRecoveryCompletion(
        "This device was linked, but the account is still loading. Please try again."
      );
    }, 15_000);
    return () => window.clearTimeout(timeout);
  }, [awaitingLinkedProfile, failRecoveryCompletion]);

  // A reload loses the in-memory code. Fetch it only after an explicit View tap.
  async function handleViewExistingCode() {
    if (codeLoading) return;
    setCodeLoading(true);
    try {
      const existing = await getRecoveryCode(effectiveUserId);
      if (existing) setCode(existing);
      else setSearchParams({}, { replace: true });
    } catch {
      toast.error("Couldn't load your recovery code. Please try again.");
    } finally {
      setCodeLoading(false);
    }
  }

  async function handleFinish() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyAction("finish");
    try {
      await completeOnboarding();
      rememberAccountConnection(user.uid, effectiveUserId);
      allowShowCodeExitRef.current = true;
      setSearchParams({}, { replace: true });
      onComplete();
    } catch (err) {
      console.error("Failed to complete onboarding:", err);
      toast.error("Couldn't complete onboarding. Please try again.");
    } finally {
      busyRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleGetStarted() {
    if (busyRef.current) return;
    const trimmedName = name.trim();
    const trimmedDeviceName = deviceName.trim();
    if (!trimmedName) {
      toast.warning("Please enter your first name.");
      return;
    }
    if (!trimmedDeviceName) {
      toast.warning("Please enter a name for this device.");
      return;
    }
    busyRef.current = true;
    setBusyAction("create");
    try {
      const created = await createAccount(trimmedDeviceName);
      await saveFirstName(trimmedName);
      const nextCode = created.code;
      setCode(nextCode);
      setCopied(false);
      setSavedConfirmed(false);
      busyRef.current = false;
      setBusyAction(null);
      goToStep("show-code");
    } catch (err) {
      console.error("Onboarding error:", err);
      toast.error("Couldn't create your account. Please try again.");
    } finally {
      busyRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleConnectExisting() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyAction("connect");
    try {
      // Connecting discards an unfinished new account, so ask first when one exists.
      if (await getRecoveryCode(effectiveUserId)) {
        setConnectAfterDiscard(true);
        setCancelSetupOpen(true);
        return;
      }
      await discardOnboardingSetup();
      resetRecoveryFlow();
      goToStep("link");
    } catch (err) {
      console.error("Failed to open account connection:", err);
      toast.error("Couldn't open account connection. Please try again.");
    } finally {
      busyRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleCopyCode() {
    if (!code) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch (err) {
      console.error("Failed to copy recovery code:", err);
      toast.error("Couldn't copy the recovery code. Select it and copy it manually.");
    }
  }

  async function handleDiscardSetup() {
    if (discardingSetupRef.current) return;
    discardingSetupRef.current = true;
    setDiscardingSetup(true);
    try {
      await discardOnboardingSetup();
      setCancelSetupOpen(false);
      setCode(null);
      setCodeLoading(false);
      setCopied(false);
      setSavedConfirmed(false);
      setName("");
      if (connectAfterDiscard) {
        setConnectAfterDiscard(false);
        resetRecoveryFlow();
        goToStep("link");
      } else {
        allowShowCodeExitRef.current = true;
        goToStep("welcome", true);
      }
    } catch (err) {
      console.error("Failed to cancel account setup:", err);
      toast.error("Couldn't cancel account setup. Please try again.");
    } finally {
      discardingSetupRef.current = false;
      setDiscardingSetup(false);
    }
  }

  function closeCancelSetup() {
    if (discardingSetupRef.current) return;
    setCancelSetupOpen(false);
    setConnectAfterDiscard(false);
  }

  return (
    <div className={`flex ${uiScreenHeight} flex-col ${colourPageBackground} ${colourTextPrimary}`}>
      <AppHeaderShell />

      <main className={`flex flex-1 items-center justify-center ${uiMainPadding}`}>
        <div className={`${uiWidthContent} w-full`}>
          {/* ── Welcome ── */}
          {step === "welcome" && previousAccount && !createNewConfirmed && (
            <Panel spacing="none" padding="none" className="overflow-hidden">
              <CenteredTitleHeader as="h1" size="page" title="Reconnect Your Account" />
              <div className={`${uiStackBody} ${uiPanelBodyPadding}`}>
                <p className={`${uiTextSizeBody} ${colourTextPrimary}`}>
                  This device previously connected to an account. Use your recovery code to
                  reconnect to it.
                </p>
                <Button
                  fullWidth
                  size="lg"
                  onClick={() => void handleConnectExisting()}
                  disabled={busy}
                  loading={busyAction === "connect"}
                  loadingLabel="Opening"
                >
                  Reconnect account
                </Button>
                <Button
                  fullWidth
                  size="lg"
                  variant="neutral"
                  onClick={() => setConfirmNewAccount(true)}
                  disabled={busy}
                >
                  Create new account
                </Button>
              </div>
            </Panel>
          )}
          {step === "welcome" && (!previousAccount || createNewConfirmed) && (
            <Panel spacing="none" padding="none" className="overflow-hidden">
              <CenteredTitleHeader as="h1" size="page" title="Create Your Account" />

              <form
                className={`${uiStackBody} ${uiPanelBodyPadding}`}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleGetStarted();
                }}
              >
                <div>
                  <div className={`${uiSpaceBelowTight} flex items-center ${uiGapPair}`}>
                    <FormLabel htmlFor="onboarding-first-name">First Name</FormLabel>
                    <span className={uiInfoModalWrapper}>
                      <InfoModal
                        title="First Name"
                        content={<p>Used on your dashboard and character sheets.</p>}
                      />
                    </span>
                  </div>
                  <input
                    id="onboarding-first-name"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="words"
                    value={name}
                    onChange={(e) => setName(formatFirstNameInput(e.target.value))}
                    placeholder="e.g. David"
                    disabled={busy}
                    maxLength={PRODUCT_LIMITS.firstNameCharacters}
                    className={editableInputClass(true)}
                  />
                </div>

                <div>
                  <div className={`${uiSpaceBelowTight} flex items-center ${uiGapPair}`}>
                    <FormLabel htmlFor="onboarding-device-name" required>
                      Device Name
                    </FormLabel>
                    <span className={uiInfoModalWrapper}>
                      <InfoModal
                        title="Device Name"
                        content={<p>Used to identify this device in Manage Devices.</p>}
                      />
                    </span>
                  </div>
                  <input
                    id="onboarding-device-name"
                    type="text"
                    autoComplete="off"
                    value={deviceName}
                    onChange={(event) => setDeviceName(event.target.value)}
                    placeholder="e.g. My phone"
                    disabled={busy}
                    maxLength={PRODUCT_LIMITS.deviceNameCharacters}
                    className={editableInputClass(true)}
                  />
                </div>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  disabled={busy || !name.trim() || !deviceName.trim()}
                  loading={busyAction === "create"}
                  loadingLabel="Setting up"
                >
                  Create New Account
                </Button>

                <Button
                  variant="neutral"
                  fullWidth
                  size="lg"
                  onClick={() => void handleConnectExisting()}
                  disabled={busy}
                  loading={busyAction === "connect"}
                  loadingLabel="Opening"
                >
                  Connect existing account
                </Button>
              </form>
            </Panel>
          )}

          {/* ── Link existing account ── */}
          {step === "link" && (
            <Panel spacing="none" padding="none" className="overflow-hidden">
              <CenteredTitleHeader
                as="h1"
                size="page"
                title="Connect Existing Account"
                left={
                  <TitleHeaderActionButton
                    aria-label="Back"
                    disabled={recoveryBusy}
                    onClick={() => {
                      resetRecoveryFlow();
                      goToStep("welcome");
                    }}
                  >
                    <ArrowLeft />
                  </TitleHeaderActionButton>
                }
              />

              <div className={`${uiStackBody} ${uiPanelBodyPadding}`}>
                <IdentityRecoveryForm
                  flow={recoveryFlow}
                  deviceNoun="device"
                  checkLabel="Link device"
                  inputLabelAside={
                    <span className={uiInfoModalWrapper}>
                      <InfoModal
                        title="Recovery Code"
                        content={
                          <p>
                            Enter your existing account’s recovery code. You can use it to connect
                            this device or restore access if your previous device is no longer
                            connected.
                          </p>
                        }
                      />
                    </span>
                  }
                  onLinked={() => setAwaitingLinkedProfile(true)}
                />
              </div>
            </Panel>
          )}

          {/* ── Show code ── */}
          {step === "show-code" && (
            <Panel spacing="none" padding="none" className="overflow-hidden">
              <CenteredTitleHeader
                as="h1"
                size="page"
                title="Save Your Recovery Code"
                left={
                  <TitleHeaderActionButton
                    aria-label="Back"
                    disabled={busy || (!code && codeLoading) || discardingSetup}
                    onClick={() => setCancelSetupOpen(true)}
                  >
                    <ArrowLeft />
                  </TitleHeaderActionButton>
                }
              />

              {code ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (savedConfirmed && !busy) void handleFinish();
                  }}
                >
                  <div className={`${uiStackBody} ${uiPanelBodyPadding}`}>
                    <p className={`text-center ${uiTextSizeBody} ${colourTextPrimary}`}>
                      Use this code to connect another device or recover your account.
                    </p>

                    <RecoveryCodeDisplay code={code} />

                    <p className={`${uiTextSizeBody} ${colourAmberPlain} text-center`}>
                      Keep it private. Anyone with this code may be able to access your account.
                    </p>

                    <Button
                      fullWidth
                      size="lg"
                      onClick={() => void handleCopyCode()}
                      disabled={copied}
                    >
                      {copied ? "Copied" : "Copy recovery code"}
                    </Button>

                    <CheckboxRow
                      required
                      checked={savedConfirmed}
                      onChange={setSavedConfirmed}
                      className="justify-center"
                    >
                      I've saved my recovery code somewhere safe.
                    </CheckboxRow>
                  </div>

                  <div className={`${uiDividerTop} ${uiPanelEdgePadding}`}>
                    <div className={uiStackList}>
                      <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        disabled={!savedConfirmed}
                        loading={busy}
                        loadingLabel="Saving"
                      >
                        Continue to dashboard
                      </Button>
                      <RequiredFieldsNote />
                    </div>
                  </div>
                </form>
              ) : (
                <div className={`${uiPanelBodyPadding} text-center`}>
                  <Button
                    onClick={() => void handleViewExistingCode()}
                    loading={codeLoading}
                    loadingLabel="Loading recovery code"
                  >
                    Reveal Recovery Code
                  </Button>
                </div>
              )}
            </Panel>
          )}
        </div>
      </main>

      {confirmNewAccount && (
        <ConfirmModal
          title="Create New Account"
          message="Your existing account will not be deleted. You will still need its recovery code to access it. Create a separate account?"
          confirmLabel="Create new account"
          onConfirm={() => {
            setCreateNewConfirmed(true);
            setConfirmNewAccount(false);
          }}
          onCancel={() => setConfirmNewAccount(false)}
        />
      )}
      {cancelSetupOpen && (
        <ConfirmModal
          title="Cancel New Account Setup"
          message="Cancel new account setup? This recovery code will no longer work."
          confirmLabel="Cancel account setup"
          cancelLabel="Keep setting up"
          busy={discardingSetup}
          loadingLabel="Cancelling"
          onConfirm={() => void handleDiscardSetup()}
          onCancel={closeCancelSetup}
        />
      )}
    </div>
  );
}
