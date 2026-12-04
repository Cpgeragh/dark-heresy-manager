// tests/integration/Settings.test.tsx
import { ServerWakeContext } from "../../src/context/useServerWake";
import {
  DELETE_ACCOUNT_JOBS,
  MANAGE_DEVICES_JOBS,
  SETTINGS_JOBS,
} from "../../src/context/wakeJobs";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

const getRecoveryCodeMock = vi.fn();
const rotateRecoveryCodeMock = vi.fn();
vi.mock("../../src/services/identityService", () => ({
  getRecoveryCode: (...args: unknown[]) => getRecoveryCodeMock(...args),
  rotateRecoveryCode: (...args: unknown[]) => rotateRecoveryCodeMock(...args),
}));

const deleteCurrentAccountMock = vi.fn();
vi.mock("../../src/services/userAccountService", () => ({
  deleteCurrentAccount: (...args: unknown[]) => deleteCurrentAccountMock(...args),
}));
const renameLinkedDeviceMock = vi.fn();
const disconnectOtherDeviceMock = vi.fn();
vi.mock("../../src/services/deviceLinkService", () => ({
  LastDeviceDisconnectError: class LastDeviceDisconnectError extends Error {},
  renameLinkedDevice: (...args: unknown[]) => renameLinkedDeviceMock(...args),
  disconnectOtherDevice: (...args: unknown[]) => disconnectOtherDeviceMock(...args),
}));

const saveFirstNameMock = vi.fn();
vi.mock("../../src/services/profileService", () => ({
  saveFirstName: (...args: unknown[]) => saveFirstNameMock(...args),
}));

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: mockToastError, success: mockToastSuccess }),
}));

import Settings from "../../src/pages/Settings";
import { uiWidthMedium } from "../../src/ui/styles/widthStyles";

beforeEach(() => {
  vi.clearAllMocks();
  renameLinkedDeviceMock.mockResolvedValue(undefined);
  disconnectOtherDeviceMock.mockResolvedValue({ remainingDeviceCount: 1 });
});

const wakeServer = vi.fn();

function renderSettings(props: Partial<React.ComponentProps<typeof Settings>> = {}) {
  const disconnect = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const view = render(
    <ServerWakeContext.Provider value={wakeServer}>
      <Settings
        effectiveUserId="user-1"
        firstName="Alice"
        devices={[
          { uid: "device-1", name: "Phone", linkedAt: 1_700_000_000_000, isCurrentDevice: true },
          {
            uid: "device-2",
            name: "Old laptop",
            linkedAt: 1_600_000_000_000,
            isCurrentDevice: false,
          },
        ]}
        deviceListError={null}
        disconnect={disconnect}
        onClose={onClose}
        {...props}
      />
    </ServerWakeContext.Provider>
  );
  return { disconnect, onClose, ...view };
}

describe("Settings modal", () => {
  it("uses the standard modal shell and closes from its header", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSettings();

    const dialog = screen.getByRole("dialog", { name: "Manage Account" });
    await user.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("Settings display name", () => {
  it("pre-fills the input with the current first name", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));
    expect(screen.getByPlaceholderText("e.g. David")).toHaveValue("Alice");
  });

  it("draws a labelled, required and focused box with Save and Cancel in the footer", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));

    const dialog = within(screen.getByRole("dialog", { name: "Edit Display Name" }));
    const input = dialog.getByRole("textbox", { name: "Display Name" });
    expect(input).toHaveFocus();
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("autocapitalize", "words");
    expect(input).toHaveAttribute("placeholder", "e.g. David");
    expect(dialog.getByText("Required")).toBeInTheDocument();
    const save = dialog.getByRole("button", { name: "Save" });
    expect(save).toHaveAttribute("form", input.closest("form")!.id);
    expect(save.closest("form")).toBeNull();
    expect(dialog.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("throws away the typed name when cancelled, and shows the saved name next time", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));
    const input = screen.getByPlaceholderText("e.g. David");
    await user.clear(input);
    await user.type(input, "Cain");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Edit Display Name" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));
    expect(screen.getByPlaceholderText("e.g. David")).toHaveValue("Alice");
    expect(saveFirstNameMock).not.toHaveBeenCalled();
  });

  it("saves once with Enter, and not while the name is unchanged", async () => {
    const user = userEvent.setup();
    saveFirstNameMock.mockResolvedValue(undefined);
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));
    const input = screen.getByPlaceholderText("e.g. David");

    await user.type(input, "{Enter}");
    expect(saveFirstNameMock).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Cain{Enter}");
    expect(saveFirstNameMock).toHaveBeenCalledOnce();
    expect(saveFirstNameMock).toHaveBeenCalledWith("Cain");
  });

  it("disables Save until the draft actually changes", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("saves a changed name and shows a success toast", async () => {
    const user = userEvent.setup();
    saveFirstNameMock.mockResolvedValue(undefined);
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));

    const input = screen.getByPlaceholderText("e.g. David");
    await user.clear(input);
    await user.type(input, "Cain");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(saveFirstNameMock).toHaveBeenCalledWith("Cain");
    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Display name updated."));
  });

  it("strips spaces as they're typed", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));

    const input = screen.getByPlaceholderText("e.g. David");
    await user.clear(input);
    await user.type(input, "Cain Marko");

    expect(input).toHaveValue("CainMarko");
  });

  it("capitalizes the first letter as it is typed", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));

    const input = screen.getByPlaceholderText("e.g. David");
    await user.clear(input);
    await user.type(input, "cormac");

    expect(input).toHaveValue("Cormac");
  });

  it("shows an error when saving fails", async () => {
    const user = userEvent.setup();
    saveFirstNameMock.mockRejectedValue(new Error("network"));
    renderSettings();
    await user.click(screen.getByRole("button", { name: "Edit Display Name" }));

    const input = screen.getByPlaceholderText("e.g. David");
    await user.clear(input);
    await user.type(input, "Cain");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Failed to save display name. Please try again.")
    );
    expect(screen.getByRole("dialog", { name: "Edit Display Name" })).toBeVisible();
    expect(screen.getByPlaceholderText("e.g. David")).toHaveValue("Cain");
  });
});

describe("Settings recovery code", () => {
  it("reveals an existing code without generating a new one", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockResolvedValue("DH-AAAA-BBBB");
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));

    expect(await screen.findByText("DH-AAAA-BBBB")).toBeInTheDocument();
    expect(rotateRecoveryCodeMock).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it("generates a code via rotate when none exists, with a success toast", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockResolvedValue(null);
    rotateRecoveryCodeMock.mockResolvedValue("DH-CCCC-DDDD");
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));

    expect(await screen.findByText("DH-CCCC-DDDD")).toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith("Recovery code generated.");
  });

  it("shows an error toast when reveal fails", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockRejectedValue(new Error("network"));
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Failed to load recovery code.")
    );
  });

  it("hides the code again when the modal is closed", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockResolvedValue("DH-AAAA-BBBB");
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));
    await screen.findByText("DH-AAAA-BBBB");
    const revealDialog = screen.getByRole("dialog", { name: "Reveal Code" });
    await user.click(within(revealDialog).getByRole("button", { name: "Close" }));

    expect(screen.queryByText("DH-AAAA-BBBB")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reveal Account Recovery Code" })
    ).toBeInTheDocument();
  });

  it("rotates the code on confirm, replacing the revealed value", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockResolvedValue("DH-AAAA-BBBB");
    rotateRecoveryCodeMock.mockResolvedValue("DH-EEEE-FFFF");
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));
    await screen.findByText("DH-AAAA-BBBB");
    await user.click(screen.getByRole("button", { name: "Rotate Code" }));
    await user.click(screen.getByRole("button", { name: "Rotate" }));

    expect(rotateRecoveryCodeMock).toHaveBeenCalledWith("user-1");
    expect(await screen.findByText("DH-EEEE-FFFF")).toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Recovery code rotated. Write down your new code."
    );
  });

  it("shows an error toast when rotation fails", async () => {
    const user = userEvent.setup();
    getRecoveryCodeMock.mockResolvedValue("DH-AAAA-BBBB");
    rotateRecoveryCodeMock.mockRejectedValue(new Error("network"));
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));
    await screen.findByText("DH-AAAA-BBBB");
    await user.click(screen.getByRole("button", { name: "Rotate Code" }));
    await user.click(screen.getByRole("button", { name: "Rotate" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(
        "Failed to rotate recovery code. Please try again."
      )
    );
    expect(screen.getByRole("dialog", { name: "Rotate Code" })).toBeVisible();
  });
});

describe("Settings linked device", () => {
  it("opens with the live device list already available", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));

    expect(await screen.findByRole("dialog", { name: "Manage Devices" })).toBeVisible();
    expect(screen.getByText("Phone")).toBeVisible();
    expect(screen.getByText("Old laptop")).toBeVisible();
    expect(screen.getByText("Current device")).toBeVisible();
    for (const linkedDate of screen.getAllByText(/^Linked /)) {
      expect(linkedDate).toHaveClass("text-sky-300/85");
    }
  });

  it("opens Manage Devices at the medium size", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));

    const dialog = await screen.findByRole("dialog", { name: "Manage Devices" });
    expect(dialog).toHaveClass(uiWidthMedium);
    expect(dialog).not.toHaveClass("max-w-md");
  });

  it("reports a device-list error when Manage Devices is requested", async () => {
    renderSettings({ devices: null, deviceListError: new Error("network") });
    expect(screen.getByRole("button", { name: "Manage Devices" })).toBeDisabled();
  });

  it("updates the open list when a linked device changes elsewhere", async () => {
    const user = userEvent.setup();
    const view = renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    view.rerender(
      <ServerWakeContext.Provider value={wakeServer}>
        <Settings
          effectiveUserId="user-1"
          firstName="Alice"
          disconnect={view.disconnect}
          onClose={view.onClose}
          deviceListError={null}
          devices={[
            { uid: "device-1", name: "Phone", linkedAt: 1_700_000_000_000, isCurrentDevice: true },
            {
              uid: "device-3",
              name: "New laptop",
              linkedAt: 1_800_000_000_000,
              isCurrentDevice: false,
            },
          ]}
        />
      </ServerWakeContext.Provider>
    );

    expect(await screen.findByText("New laptop")).toBeVisible();
    expect(screen.queryByText("Old laptop")).not.toBeInTheDocument();
  });

  it("renames any device on the account", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Rename Old laptop" }));
    const input = screen.getByPlaceholderText("e.g. Cormac's phone");
    await user.clear(input);
    await user.type(input, "Home laptop");
    renameLinkedDeviceMock.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(renameLinkedDeviceMock).toHaveBeenCalledWith("device-2", "Home laptop");
  });

  it("draws Rename Device like the other name pop-ups, with Save and Cancel in the footer", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Rename Old laptop" }));

    const dialog = within(screen.getByRole("dialog", { name: "Rename Device" }));
    const input = dialog.getByRole("textbox", { name: "Device Name" });
    expect(input).toHaveFocus();
    expect(input).toBeRequired();
    expect(input).toHaveValue("Old laptop");
    expect(dialog.getByText("Required")).toBeInTheDocument();
    const save = dialog.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute("form", input.closest("form")!.id);
    expect(save.closest("form")).toBeNull();

    await user.clear(input);
    await user.type(input, "Home laptop{Enter}");
    expect(renameLinkedDeviceMock).toHaveBeenCalledOnce();
    expect(renameLinkedDeviceMock).toHaveBeenCalledWith("device-2", "Home laptop");
  });

  it("unlinks another device, keeps Manage Devices open, and leaves the code in Settings", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Unlink Old laptop" }));
    await user.click(screen.getByRole("button", { name: "Unlink" }));

    expect(disconnectOtherDeviceMock).toHaveBeenCalledWith("device-2");
    const manageDevices = screen.getByRole("dialog", { name: "Manage Devices" });
    expect(manageDevices).toBeVisible();
    expect(within(manageDevices).getByText("Phone")).toBeVisible();
    expect(screen.queryByRole("dialog", { name: "Unlink Other Device?" })).not.toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith("Device unlinked and recovery code rotated.");

    getRecoveryCodeMock.mockResolvedValue("DH-NEWW-CODE");
    await user.click(within(manageDevices).getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Reveal Account Recovery Code" }));
    expect(await screen.findByText("DH-NEWW-CODE")).toBeVisible();
  });

  it("disconnects this device through the shared account flow", async () => {
    const user = userEvent.setup();
    const { disconnect } = renderSettings();

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Unlink Phone" }));
    await user.click(screen.getByRole("button", { name: "Unlink" }));

    expect(disconnect).toHaveBeenCalledWith(false);
  });

  it("keeps the current-device confirmation open when disconnecting fails", async () => {
    const user = userEvent.setup();
    const disconnect = vi.fn().mockRejectedValue(new Error("network"));
    renderSettings({ disconnect });

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Unlink Phone" }));
    await user.click(screen.getByRole("button", { name: "Unlink" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Failed to disconnect device. Please try again.")
    );
    expect(screen.getByRole("dialog", { name: "Unlink This Device?" })).toBeVisible();
  });

  it("warns before unlinking the account's last device", async () => {
    const user = userEvent.setup();
    const singleDevice = [
      { uid: "device-1", name: "Phone", linkedAt: null, isCurrentDevice: true },
    ];
    const { disconnect } = renderSettings({ devices: singleDevice });

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));
    await user.click(await screen.findByRole("button", { name: "Unlink Phone" }));

    expect(await screen.findByRole("heading", { name: "Unlink Last Device" })).toBeVisible();
    const unlinkAnyway = screen.getByRole("button", { name: "Unlink anyway" });
    expect(unlinkAnyway).toHaveClass("border-red-500", "text-red-500");
    expect(unlinkAnyway).not.toHaveClass("bg-red-700");
    await user.click(unlinkAnyway);
    expect(disconnect).toHaveBeenCalledWith(true);
  });
});

describe("Settings account deletion", () => {
  it("requires typing DELETE before deleting the account", async () => {
    const user = userEvent.setup();
    deleteCurrentAccountMock.mockResolvedValue(undefined);
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Delete Account" }));
    const confirm = screen.getByRole("button", { name: "Delete Permanently" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByPlaceholderText("DELETE"), "DELETE");
    await user.click(confirm);

    expect(deleteCurrentAccountMock).toHaveBeenCalledOnce();
  });

  it("offers account deletion on every connected device", () => {
    renderSettings();

    expect(screen.getByRole("button", { name: "Delete Account" })).toBeInTheDocument();
  });

  it("shows the server rejection when account deletion is blocked", async () => {
    const user = userEvent.setup();
    deleteCurrentAccountMock.mockRejectedValue(
      new Error("Delete or transfer every campaign you own before deleting your account.")
    );
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Delete Account" }));
    await user.type(screen.getByPlaceholderText("DELETE"), "DELETE");
    await user.click(screen.getByRole("button", { name: "Delete Permanently" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(
        "Delete or transfer every campaign you own before deleting your account."
      )
    );
    expect(screen.getByRole("dialog", { name: "Delete Account" })).toBeVisible();
    expect(screen.getByPlaceholderText("DELETE")).toHaveValue("DELETE");
  });
});

describe("Settings server wake-ups", () => {
  it("wakes the name and recovery code jobs when Settings opens", () => {
    renderSettings();
    expect(wakeServer).toHaveBeenCalledWith(SETTINGS_JOBS);
  });

  it("wakes the device jobs only once Manage Devices opens", async () => {
    const user = userEvent.setup();
    renderSettings();
    expect(wakeServer).not.toHaveBeenCalledWith(MANAGE_DEVICES_JOBS);

    await user.click(screen.getByRole("button", { name: "Manage Devices" }));

    expect(wakeServer).toHaveBeenCalledWith(MANAGE_DEVICES_JOBS);
  });

  it("wakes the delete job only once the Delete Account confirmation opens", async () => {
    const user = userEvent.setup();
    renderSettings();
    expect(wakeServer).not.toHaveBeenCalledWith(DELETE_ACCOUNT_JOBS);

    await user.click(screen.getByRole("button", { name: "Delete Account" }));

    expect(wakeServer).toHaveBeenCalledWith(DELETE_ACCOUNT_JOBS);
  });
});
