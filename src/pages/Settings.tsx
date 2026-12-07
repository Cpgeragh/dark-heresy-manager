// src/pages/Settings.tsx
// User settings: recovery code management and device linking.

import { useEffect, useRef, useState } from "react";
import { WakeServer } from "../context/WakeServer";
import { useWakeServer } from "../context/useServerWake";
import { DELETE_ACCOUNT_JOBS, MANAGE_DEVICES_JOBS, SETTINGS_JOBS } from "../context/wakeJobs";
import { getRecoveryCode, rotateRecoveryCode } from "../services/identityService";
import { deleteCurrentAccount } from "../services/userAccountService";
import {
  disconnectOtherDevice,
  renameLinkedDevice,
  LastDeviceDisconnectError,
  type LinkedDevice,
} from "../services/deviceLinkService";
import { saveFirstName } from "../services/profileService";
import { useToast } from "../components/Toast";
import { PRODUCT_LIMITS } from "../constants/productLimits";
import { DividedList, DividedListRow } from "../ui/DividedList";
import { colourMetadataLabelText, colourTextPrimary } from "../ui/styles/colourTokens";
import {
  uiTextBody,
  uiTextMeta,
  uiStackList,
  uiSplitRow,
  uiButtonRow,
  uiAfterHeadingPadding,
} from "../ui/styles/editableStyles";
import { ManageDevicesButton } from "../ui/buttons/ManageDevicesButton";
import { ViewButton } from "../ui/buttons/ViewButton";
import { RemoveButton } from "../ui/buttons/RemoveButton";
import { EditButton } from "../ui/buttons/EditButton";
import { UnlinkButton } from "../ui/buttons/UnlinkButton";
import { PickerModal, PickerBody } from "../ui/pickers/PickerModal";
import { RevealCodeModal } from "../ui/modals/RevealCodeModal";
import { DeleteConfirmModal } from "../ui/modals/DeleteConfirmModal";
import { formatFirstNameInput } from "../utils/firstName";
import { ManageModal } from "../ui/modals/ManageModal";
import { ManageActionRow } from "../ui/modals/ManageActionRow";
import { ConfirmModal } from "../ui/modals/ConfirmModal";
import { CustomFormShell } from "../ui/forms/CustomFormShell";
import { FormField } from "../components/FormField";
import { uiWidthSmall, uiWidthMedium } from "../ui/styles/widthStyles";

interface Props {
  effectiveUserId: string;
  firstName: string;
  devices: LinkedDevice[] | null;
  deviceListError: Error | null;
  disconnect: (confirmLastDevice?: boolean) => Promise<void>;
  onClose: () => void;
}

export default function Settings({
  effectiveUserId,
  firstName,
  devices,
  deviceListError,
  disconnect,
  onClose,
}: Props) {
  useWakeServer(SETTINGS_JOBS);
  const toast = useToast();

  // ── Display name state ───────────────────────────────────────────────────
  const [nameDraft, setNameDraft] = useState(firstName);
  const [savingName, setSavingName] = useState(false);
  const savingNameRef = useRef(false);
  const [editNameOpen, setEditNameOpen] = useState(false);

  // ── Recovery code state ──────────────────────────────────────────────────
  const [revealedCode, setRevealedCode] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const revealingRef = useRef(false);
  const [rotating, setRotating] = useState(false);
  const rotatingRef = useRef(false);

  // ── Device link state ────────────────────────────────────────────────────
  const [disconnectingDevice, setDisconnectingDevice] = useState(false);
  const disconnectingDeviceRef = useRef(false);
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);
  const [lastDeviceWarningOpen, setLastDeviceWarningOpen] = useState(false);
  const [manageDevicesOpen, setManageDevicesOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<LinkedDevice | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renamingDevice, setRenamingDevice] = useState(false);
  const renamingDeviceRef = useRef(false);
  const legacyRenamePromptedRef = useRef(false);
  const [remoteDisconnectTarget, setRemoteDisconnectTarget] = useState<LinkedDevice | null>(null);
  const [disconnectingOtherDevice, setDisconnectingOtherDevice] = useState(false);
  const disconnectingOtherDeviceRef = useRef(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const deletingAccountRef = useRef(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (!devices || legacyRenamePromptedRef.current) return;
    const currentDevice = devices.find((device) => device.isCurrentDevice);
    if (!currentDevice || currentDevice.name) return;
    legacyRenamePromptedRef.current = true;
    setRenameTarget(currentDevice);
    setRenameDraft("");
  }, [devices]);

  async function handleSaveName(): Promise<boolean> {
    if (savingNameRef.current) return false;
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === firstName) return false;
    savingNameRef.current = true;
    setSavingName(true);
    try {
      await saveFirstName(trimmed);
      toast.success("Display name updated.");
      return true;
    } catch (err) {
      console.error("Failed to save display name:", err);
      toast.error("Failed to save display name. Please try again.");
      return false;
    } finally {
      savingNameRef.current = false;
      setSavingName(false);
    }
  }

  async function handleReveal() {
    if (revealingRef.current) return;
    revealingRef.current = true;
    setRevealing(true);
    try {
      let code = await getRecoveryCode(effectiveUserId);
      if (!code) {
        code = await rotateRecoveryCode(effectiveUserId);
        toast.success("Recovery code generated.");
      }
      setRevealedCode(code);
    } catch (err) {
      console.error("Failed to reveal recovery code:", err);
      toast.error("Failed to load recovery code.");
    } finally {
      revealingRef.current = false;
      setRevealing(false);
    }
  }

  async function handleRotate(): Promise<boolean> {
    if (rotatingRef.current) return false;
    rotatingRef.current = true;
    setRotating(true);
    try {
      const newCode = await rotateRecoveryCode(effectiveUserId);
      setRevealedCode(newCode);
      toast.success("Recovery code rotated. Write down your new code.");
      return true;
    } catch (err) {
      console.error("Failed to rotate recovery code:", err);
      toast.error("Failed to rotate recovery code. Please try again.");
      return false;
    } finally {
      rotatingRef.current = false;
      setRotating(false);
    }
  }

  async function handleCopyRecoveryCode() {
    if (!revealedCode) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(revealedCode);
      toast.success("Recovery code copied.");
    } catch (err) {
      console.error("Failed to copy recovery code:", err);
      toast.error("Failed to copy recovery code. Please copy it manually.");
    }
  }

  async function handleDisconnectDevice(
    confirmLastDevice = false
  ): Promise<"success" | "last-device" | "failed"> {
    if (disconnectingDeviceRef.current) return "failed";
    disconnectingDeviceRef.current = true;
    setDisconnectingDevice(true);
    try {
      await disconnect(confirmLastDevice);
      return "success";
    } catch (err) {
      if (err instanceof LastDeviceDisconnectError) {
        setLastDeviceWarningOpen(true);
        return "last-device";
      }
      console.error("Failed to disconnect device:", err);
      toast.error("Failed to disconnect device. Please try again.");
      return "failed";
    } finally {
      disconnectingDeviceRef.current = false;
      setDisconnectingDevice(false);
    }
  }

  function handleOpenManageDevices() {
    if (deviceListError || !devices) {
      toast.error("Failed to load connected devices. Please try again.");
      return;
    }
    setManageDevicesOpen(true);
  }

  function openRenameDevice(device: LinkedDevice) {
    setRenameTarget(device);
    setRenameDraft(device.name ?? "");
  }

  async function handleRenameDevice() {
    if (!renameTarget || renamingDeviceRef.current || !renameDraft.trim()) return;
    renamingDeviceRef.current = true;
    setRenamingDevice(true);
    try {
      const name = renameDraft.trim();
      await renameLinkedDevice(renameTarget.uid, name);
      setRenameTarget(null);
      setRenameDraft("");
      toast.success("Device name updated.");
    } catch (err) {
      console.error("Failed to rename device:", err);
      toast.error("Failed to rename device. Please try again.");
    } finally {
      renamingDeviceRef.current = false;
      setRenamingDevice(false);
    }
  }

  async function handleDisconnectOtherDevice() {
    if (!remoteDisconnectTarget || disconnectingOtherDeviceRef.current) return;
    disconnectingOtherDeviceRef.current = true;
    setDisconnectingOtherDevice(true);
    try {
      await disconnectOtherDevice(remoteDisconnectTarget.uid);
      setRemoteDisconnectTarget(null);
      toast.success("Device unlinked and recovery code rotated.");
    } catch (err) {
      console.error("Failed to unlink device:", err);
      toast.error("Failed to unlink device. Please try again.");
    } finally {
      disconnectingOtherDeviceRef.current = false;
      setDisconnectingOtherDevice(false);
    }
  }

  async function handleDeleteAccount(): Promise<boolean> {
    if (deletingAccountRef.current) return false;
    deletingAccountRef.current = true;
    setDeletingAccount(true);
    try {
      await deleteCurrentAccount();
      return true;
    } catch (err) {
      console.error("Failed to delete account:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to delete account. Please try again."
      );
      return false;
    } finally {
      deletingAccountRef.current = false;
      setDeletingAccount(false);
    }
  }

  const settingsBusy =
    savingName ||
    revealing ||
    rotating ||
    renamingDevice ||
    disconnectingDevice ||
    disconnectingOtherDevice ||
    deletingAccount;
  const childModalOpen =
    editNameOpen ||
    revealedCode !== null ||
    manageDevicesOpen ||
    renameTarget !== null ||
    remoteDisconnectTarget !== null ||
    disconnectConfirmOpen ||
    lastDeviceWarningOpen ||
    deleteConfirmOpen;
  const currentDeviceName =
    devices?.find((device) => device.isCurrentDevice)?.name ?? "Current device";

  return (
    <ManageModal
      title="Manage Account"
      ariaLabel="Manage Account"
      onClose={() => !settingsBusy && onClose()}
      suspended={childModalOpen}
    >
      {/* ── Display Name ───────────────────────────────────────────────── */}
      <ManageActionRow
        label="Edit Display Name"
        info="Shown on your dashboard and character sheets. If you DM a campaign, it's also shown to your players as the GM's name."
      >
        <EditButton
          label="Edit Display Name"
          onClick={() => {
            setNameDraft(firstName);
            setEditNameOpen(true);
          }}
        />
      </ManageActionRow>

      {editNameOpen && (
        <CustomFormShell
          title="Edit Display Name"
          canSubmit={Boolean(nameDraft.trim()) && nameDraft.trim() !== firstName}
          submitLabel="Save"
          saving={savingName}
          onSubmit={async () => {
            if (await handleSaveName()) setEditNameOpen(false);
          }}
          onClose={() => !savingName && setEditNameOpen(false)}
          maxWidth={uiWidthSmall}
        >
          <FormField
            label="Display Name"
            value={nameDraft}
            onChange={setNameDraft}
            liveTransform={formatFirstNameInput}
            autoCapitalize="words"
            placeholder="e.g. David"
            editable={!savingName}
            maxLength={PRODUCT_LIMITS.firstNameCharacters}
            required
            autoFocus
          />
        </CustomFormShell>
      )}

      {/* ── Recovery Code ───────────────────────────────────────────────── */}
      <ManageActionRow
        label="Reveal Account Recovery Code"
        info="Use this code to reconnect to your campaigns and characters if no device is still connected. Keep it somewhere safe and private."
      >
        <ViewButton
          label="Reveal Account Recovery Code"
          borderless
          onClick={handleReveal}
          disabled={revealing}
          loading={revealing}
        />
      </ManageActionRow>

      {revealedCode && (
        <RevealCodeModal
          code={revealedCode}
          rotating={rotating}
          onCopy={handleCopyRecoveryCode}
          onRotate={handleRotate}
          onClose={() => setRevealedCode(null)}
        />
      )}

      {/* ── Manage Devices ──────────────────────────────────────────────── */}
      <ManageActionRow
        label="Manage Devices"
        info="View and rename every device connected to your account, or unlink a device you no longer use. Unlinking another device also rotates your recovery code."
      >
        <ManageDevicesButton
          label="Manage Devices"
          onClick={handleOpenManageDevices}
          disabled={!devices || !!deviceListError}
        />
      </ManageActionRow>

      {manageDevicesOpen && devices && <WakeServer jobs={MANAGE_DEVICES_JOBS} />}
      {manageDevicesOpen && devices && (
        <PickerModal
          title="Manage Devices"
          query=""
          onQueryChange={() => undefined}
          onClose={() => setManageDevicesOpen(false)}
          isEmpty={devices.length === 0}
          emptyMessage="No connected devices found."
          hideSearch
          maxWidth={uiWidthMedium}
          suspended={
            renameTarget !== null ||
            remoteDisconnectTarget !== null ||
            disconnectConfirmOpen ||
            lastDeviceWarningOpen
          }
        >
          <PickerBody className={uiAfterHeadingPadding}>
            <DividedList followsHeading={false}>
              {devices.map((device) => (
                <DividedListRow key={device.uid}>
                  <div className={uiSplitRow}>
                    <div className="min-w-0">
                      <p className={`truncate font-semibold ${colourTextPrimary}`}>
                        {device.name ?? "Unnamed device"}
                      </p>
                      <p className={`mt-1 ${uiTextMeta}`}>
                        {device.linkedAt
                          ? `Linked ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(device.linkedAt)}`
                          : "Link date unavailable"}
                      </p>
                      {device.isCurrentDevice && (
                        <p className={`mt-1 ${uiTextMeta}`}>Current device</p>
                      )}
                      {device.isPrimary && <p className={`mt-1 ${uiTextMeta}`}>Primary device</p>}
                    </div>
                    <div className={`${uiButtonRow} shrink-0`}>
                      <EditButton
                        label={`Rename ${device.name ?? "unnamed device"}`}
                        onClick={() => openRenameDevice(device)}
                      />
                      <UnlinkButton
                        label={`Unlink ${device.name ?? "unnamed device"}`}
                        onClick={() => {
                          if (device.isCurrentDevice) {
                            if (devices.length === 1) setLastDeviceWarningOpen(true);
                            else setDisconnectConfirmOpen(true);
                          } else {
                            setRemoteDisconnectTarget(device);
                          }
                        }}
                      />
                    </div>
                  </div>
                </DividedListRow>
              ))}
            </DividedList>
          </PickerBody>
        </PickerModal>
      )}

      {renameTarget && (
        <CustomFormShell
          title={renameTarget.name ? "Rename Device" : "Name This Device"}
          canSubmit={Boolean(renameDraft.trim()) && renameDraft.trim() !== renameTarget.name}
          submitLabel="Save"
          saving={renamingDevice}
          onSubmit={handleRenameDevice}
          onClose={() => {
            if (renamingDevice) return;
            setRenameTarget(null);
            setRenameDraft("");
          }}
          maxWidth={uiWidthSmall}
        >
          {!renameTarget.name && (
            <p className={`text-sm ${uiTextBody} lg:text-base`}>
              Give this device a name so you can recognise it in your connected devices list.
            </p>
          )}
          <FormField
            label="Device Name"
            value={renameDraft}
            onChange={setRenameDraft}
            placeholder="e.g. Cormac's phone"
            editable={!renamingDevice}
            maxLength={PRODUCT_LIMITS.deviceNameCharacters}
            required
            autoFocus
          />
        </CustomFormShell>
      )}

      {remoteDisconnectTarget && (
        <ConfirmModal
          title="Unlink Other Device?"
          confirmLabel="Unlink"
          busy={disconnectingOtherDevice}
          loadingLabel="Unlinking"
          onConfirm={() => void handleDisconnectOtherDevice()}
          onCancel={() => setRemoteDisconnectTarget(null)}
        >
          <dl className={`${uiStackList} text-sm lg:text-base`}>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Device</dt>
              <dd className={uiTextBody}>{remoteDisconnectTarget.name ?? "Unnamed device"}</dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>What happens</dt>
              <dd className={uiTextBody}>
                This device will lose access to the account and return to Create Your Account.
              </dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Account data</dt>
              <dd className={uiTextBody}>
                Campaigns and characters remain available on the other connected devices.
              </dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Recovery code</dt>
              <dd className={uiTextBody}>
                The code will be replaced. The replacement remains available under View Account
                Recovery Code in Settings.
              </dd>
            </div>
          </dl>
        </ConfirmModal>
      )}

      {disconnectConfirmOpen && (
        <ConfirmModal
          title="Unlink This Device?"
          confirmLabel="Unlink"
          busy={disconnectingDevice}
          loadingLabel="Unlinking"
          onConfirm={async () => {
            const result = await handleDisconnectDevice(false);
            if (result !== "failed") setDisconnectConfirmOpen(false);
          }}
          onCancel={() => setDisconnectConfirmOpen(false)}
        >
          <dl className={`${uiStackList} text-sm lg:text-base`}>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Device</dt>
              <dd className={uiTextBody}>{currentDeviceName}</dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>What happens</dt>
              <dd className={uiTextBody}>
                This device will lose access to the account and return to Create Your Account.
              </dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Account data</dt>
              <dd className={uiTextBody}>
                Campaigns and characters remain available on the other connected devices.
              </dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Reconnect</dt>
              <dd className={uiTextBody}>
                Use the account recovery code to connect this device again.
              </dd>
            </div>
          </dl>
        </ConfirmModal>
      )}

      <ManageActionRow
        label="Delete Account"
        info="This releases your claimed characters, removes your profile and linked devices, revokes account recovery, and permanently deletes this anonymous account. You must delete or transfer every campaign you own first."
      >
        <RemoveButton label="Delete Account" onClick={() => setDeleteConfirmOpen(true)} />
      </ManageActionRow>

      {deleteConfirmOpen && <WakeServer jobs={DELETE_ACCOUNT_JOBS} />}
      {deleteConfirmOpen && (
        <DeleteConfirmModal
          title="Delete Account"
          message="This permanently deletes your account. This cannot be undone."
          typedLabel="Type DELETE to permanently delete this account"
          ready
          deleting={deletingAccount}
          onConfirm={async () => {
            if (await handleDeleteAccount()) setDeleteConfirmOpen(false);
          }}
          onCancel={() => setDeleteConfirmOpen(false)}
        />
      )}

      {lastDeviceWarningOpen && (
        <ConfirmModal
          title="Unlink Last Device"
          confirmLabel="Unlink anyway"
          cancelLabel="Keep connected"
          busy={disconnectingDevice}
          loadingLabel="Unlinking"
          onConfirm={() => void handleDisconnectDevice(true)}
          onCancel={() => setLastDeviceWarningOpen(false)}
        >
          <dl className={`${uiStackList} text-sm lg:text-base`}>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Device</dt>
              <dd className={uiTextBody}>{currentDeviceName}</dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>What happens</dt>
              <dd className={uiTextBody}>
                This device will lose access to the account and return to Create Your Account. No
                devices will remain connected.
              </dd>
            </div>
            <div>
              <dt className={`font-semibold ${colourMetadataLabelText}`}>Access</dt>
              <dd className={uiTextBody}>
                You will need the account recovery code to connect a device again.
              </dd>
            </div>
          </dl>
        </ConfirmModal>
      )}
    </ManageModal>
  );
}
