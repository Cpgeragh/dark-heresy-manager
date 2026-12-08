// src/App.tsx

import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { useAuth } from "./hooks/useAuth";
import { rememberAccountConnection } from "./services/accountConnectionMarker";
import { readAccountConnection } from "./services/accountConnectionMarker";
import {
  queueAccountDiagnostic,
  flushAccountDiagnostics,
} from "./services/serverAccountDiagnostics";
import { AccountCheck } from "./components/AccountCheck";
import { useDeviceLink } from "./hooks/useDeviceLink";
import { useLinkedDevices } from "./hooks/useLinkedDevices";
import { useUserProfile } from "./hooks/useUserProfile";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AppHeader } from "./components/AppHeader";
import { DeferredChatInbox } from "./components/chat/DeferredChatInbox";
import { AppCodePreparation } from "./components/AppCodePreparation";
import { loadCharacterSheet, loadSettings } from "./loading/appModules";
import { AppPanelLoading } from "./components/AppPanelLoading";
import { CloseChatInboxOnNavigation } from "./components/chat/CloseChatInboxOnNavigation";
import { SplashScreen } from "./components/SplashScreen";
import { StartupErrorModal } from "./components/StartupErrorModal";
import { StartupGate } from "./components/StartupGate";
import { CampaignsProvider } from "./context/CampaignsContext";
import { ChatInboxProvider } from "./context/ChatInboxProvider";
import { ServerWakeProvider } from "./context/ServerWakeProvider";
import { ChatsProvider } from "./context/ChatsContext";
import { HeaderExtensionProvider } from "./context/HeaderExtensionContext";
import { ToastProvider, ToastContainer, useToast } from "./components/Toast";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { ROUTES, ROUTE_PATTERNS } from "./constants/routes";
import { consumeUpdateStalled, consumePostUpgrade } from "./pwaUpdateState";
import { RouteHolder } from "./components/RouteHolder";
import { RouteLoadingHold } from "./components/RouteLoadingHold";
import Dashboard from "./pages/Dashboard";
import { colourTextPrimary, colourPageBackground } from "./ui/styles/colourTokens";
import { uiMainPadding } from "./ui/styles/editableStyles";
import { uiWidthPage } from "./ui/styles/widthStyles";

import { uiScreenHeight } from "./ui/styles/sizeStyles";
const Settings = lazy(loadSettings);
const CharacterSheet = lazy(loadCharacterSheet);
const CampaignOverview = lazy(() => import("./pages/CampaignOverview"));
const Onboarding = lazy(() => import("./pages/Onboarding"));

// Shows a one-off toast if a service-worker update started downloading but
// stalled (flag set in main.tsx). Must live inside ToastProvider.
function UpdateStallNotice() {
  const toast = useToast();
  useEffect(() => {
    if (consumeUpdateStalled()) {
      toast.warning("Couldn't download the latest update");
    }
  }, [toast]);
  return null;
}

function AppContent() {
  const [isPostUpgrade] = useState(() => consumePostUpgrade());
  const location = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shownPath, setShownPath] = useState<string | null>(null);

  // -------------------------------------------------
  // AUTH & USER STATE
  // -------------------------------------------------
  const { currentUser, loading, error: authError, onboarded, setOnboarded } = useAuth();

  // -------------------------------------------------
  // DEVICE CONNECTION: must be called unconditionally before any early returns
  // -------------------------------------------------
  const {
    effectiveUserId,
    disconnect,
    loading: linkLoading,
    error: linkError,
  } = useDeviceLink(currentUser?.uid ?? "");
  const {
    devices,
    loading: devicesLoading,
    error: devicesError,
  } = useLinkedDevices(effectiveUserId, currentUser?.uid ?? null);

  // First name lives on the shared account profile, read live so it syncs
  // across linked devices.
  const {
    firstName,
    loading: profileLoading,
    error: profileError,
  } = useUserProfile(effectiveUserId);

  useEffect(() => {
    if (!currentUser || loading || linkLoading) return;
    if (authError || linkError || profileError)
      queueAccountDiagnostic(currentUser.uid, "startup-error");
    else if (!onboarded)
      queueAccountDiagnostic(currentUser.uid, readAccountConnection() ? "reconnect" : "new-login");
    else if (!profileLoading)
      queueAccountDiagnostic(currentUser.uid, firstName ? "connected" : "reconnect");
  }, [
    currentUser,
    loading,
    linkLoading,
    authError,
    linkError,
    profileError,
    onboarded,
    profileLoading,
    firstName,
  ]);

  useEffect(() => {
    if (!currentUser) return;
    const retry = () => {
      void flushAccountDiagnostics(currentUser.uid);
    };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [currentUser]);

  useEffect(() => {
    if (
      currentUser &&
      onboarded &&
      !linkLoading &&
      !profileLoading &&
      !linkError &&
      !profileError &&
      firstName
    ) {
      rememberAccountConnection(currentUser.uid, effectiveUserId);
    }
  }, [
    currentUser,
    onboarded,
    linkLoading,
    profileLoading,
    linkError,
    profileError,
    firstName,
    effectiveUserId,
  ]);

  // Keep the same providers mounted through the existing splash and route changes.
  // Once the device link resolves, campaign and chat reads can run beside the remaining
  // account work rather than waiting for Dashboard to mount.
  const listsAccountId = currentUser && !linkLoading ? effectiveUserId : "";
  const withAccountLists = (content: ReactNode) => (
    <CampaignsProvider uid={listsAccountId}>
      <ChatsProvider accountId={listsAccountId}>{content}</ChatsProvider>
    </CampaignsProvider>
  );

  // -------------------------------------------------
  // LOADING STATES
  // -------------------------------------------------
  if (loading || linkLoading || (onboarded && devicesLoading)) {
    return withAccountLists(<SplashScreen label={isPostUpgrade ? "Updating…" : "Loading…"} />);
  }

  if (authError || linkError || (onboarded && devicesError)) {
    return withAccountLists(
      <>
        <SplashScreen label="Loading…" />
        <StartupErrorModal />
      </>
    );
  }

  if (!currentUser) {
    return withAccountLists(<SplashScreen label={isPostUpgrade ? "Updating…" : "Loading…"} />);
  }

  // First-launch: user hasn't completed onboarding yet.
  if (!onboarded) {
    return withAccountLists(
      <Suspense fallback={<SplashScreen label="Loading…" />}>
        <Onboarding
          user={currentUser}
          onComplete={() => setOnboarded(true)}
          effectiveUserId={effectiveUserId}
          firstName={firstName}
        />
      </Suspense>
    );
  }

  if (profileLoading) {
    return withAccountLists(<SplashScreen label={isPostUpgrade ? "Updating…" : "Loading…"} />);
  }

  if (profileError) {
    return withAccountLists(
      <>
        <SplashScreen label="Loading…" />
        <StartupErrorModal />
      </>
    );
  }

  // A completed account must always have a profile. If this device somehow
  // has none (a remote disconnect, or a session from before an account had
  // its own permanent id), send it back through the same onboarding flow any
  // other unconnected device uses, rather than a separate recovery screen.
  if (!firstName) {
    return withAccountLists(
      <Suspense fallback={<SplashScreen label="Loading…" />}>
        <Onboarding
          user={currentUser}
          onComplete={() => setOnboarded(true)}
          effectiveUserId={effectiveUserId}
          firstName={firstName}
        />
      </Suspense>
    );
  }

  async function handleDeviceDisconnect(confirmLastDevice = false) {
    await disconnect(confirmLastDevice);
    setOnboarded(false);
  }

  // -------------------------------------------------
  // MAIN APP UI
  // -------------------------------------------------
  const currentPath = shownPath ?? location.pathname;

  return withAccountLists(
    <StartupGate ownUid={currentUser.uid} splashLabel={isPostUpgrade ? "Updating…" : "Loading…"}>
      <ServerWakeProvider>
        <HeaderExtensionProvider>
          <ChatInboxProvider>
            <UpdateStallNotice />
            <AppCodePreparation shownPath={shownPath} pathname={location.pathname} />
            <CloseChatInboxOnNavigation />
            <div className={`${uiScreenHeight} ${colourPageBackground} ${colourTextPrimary}`}>
              {/* HEADER */}
              <AppHeader currentPath={currentPath} onOpenSettings={() => setSettingsOpen(true)} />

              {/* ROUTES */}
              <main className={`${uiWidthPage} mx-auto ${uiMainPadding}`}>
                <ErrorBoundary>
                  <RouteHolder
                    splashLabel={isPostUpgrade ? "Updating…" : "Loading…"}
                    onShownChange={setShownPath}
                    routes={(routeLocation) => (
                      <Suspense fallback={<RouteLoadingHold />}>
                        <Routes location={routeLocation}>
                          <Route
                            path={ROUTES.DASHBOARD}
                            element={
                              <Dashboard
                                user={currentUser}
                                effectiveUserId={effectiveUserId}
                                firstName={firstName}
                              />
                            }
                          />

                          <Route
                            path={ROUTE_PATTERNS.CHARACTER_SHEET}
                            element={
                              <CharacterSheet
                                effectiveUserId={effectiveUserId}
                                effectiveUserFirstName={firstName}
                              />
                            }
                          />

                          <Route
                            path={ROUTE_PATTERNS.CAMPAIGN_OVERVIEW}
                            element={<CampaignOverview effectiveUserId={effectiveUserId} />}
                          />

                          <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
                        </Routes>
                      </Suspense>
                    )}
                  />
                </ErrorBoundary>
              </main>

              <DeferredChatInbox accountId={effectiveUserId} />

              {settingsOpen && (
                <Suspense fallback={<AppPanelLoading />}>
                  <Settings
                    effectiveUserId={effectiveUserId}
                    firstName={firstName}
                    devices={devices}
                    deviceListError={devicesError}
                    disconnect={handleDeviceDisconnect}
                    onClose={() => setSettingsOpen(false)}
                  />
                </Suspense>
              )}

              <OfflineIndicator />
            </div>
          </ChatInboxProvider>
        </HeaderExtensionProvider>
      </ServerWakeProvider>
    </StartupGate>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
      <ToastContainer />
      <AccountCheck />
    </ToastProvider>
  );
}
