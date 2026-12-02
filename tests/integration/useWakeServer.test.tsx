import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { ServerWakeContext, useWakeServer } from "../../src/context/useServerWake";
import { WakeServer } from "../../src/context/WakeServer";
import { CHARACTER_SAVE_JOBS } from "../../src/context/wakeJobs";
import { PickerModal } from "../../src/ui/pickers/PickerModal";

function Screen({ names }: { names: readonly string[] }) {
  useWakeServer(names);
  return <p>Screen</p>;
}

describe("useWakeServer", () => {
  it("wakes the named jobs once when the screen opens", () => {
    const wake = vi.fn();
    const { rerender } = render(
      <ServerWakeContext.Provider value={wake}>
        <Screen names={["claimCharacter", "lookupRecoveryCode"]} />
      </ServerWakeContext.Provider>
    );

    expect(wake).toHaveBeenCalledOnce();
    expect(wake).toHaveBeenCalledWith(["claimCharacter", "lookupRecoveryCode"]);

    rerender(
      <ServerWakeContext.Provider value={wake}>
        <Screen names={["claimCharacter", "lookupRecoveryCode"]} />
      </ServerWakeContext.Provider>
    );
    expect(wake).toHaveBeenCalledOnce();
  });

  it("wakes nothing for an empty list of jobs", () => {
    const wake = vi.fn();
    render(
      <ServerWakeContext.Provider value={wake}>
        <Screen names={[]} />
      </ServerWakeContext.Provider>
    );

    expect(wake).not.toHaveBeenCalled();
  });

  it("wakes the jobs of a WakeServer only while it is drawn", () => {
    const wake = vi.fn();
    const { rerender } = render(
      <ServerWakeContext.Provider value={wake}>
        <p>Closed</p>
      </ServerWakeContext.Provider>
    );
    expect(wake).not.toHaveBeenCalled();

    rerender(
      <ServerWakeContext.Provider value={wake}>
        <WakeServer jobs={["createCampaign"]} />
      </ServerWakeContext.Provider>
    );

    expect(wake).toHaveBeenCalledWith(["createCampaign"]);
  });

  it("does nothing, and does not fail, when the app has not provided a wake-up", () => {
    render(<Screen names={["claimCharacter"]} />);

    expect(screen.getByText("Screen")).toBeInTheDocument();
  });

  it("is used by every picker window to wake the character save job", () => {
    const wake = vi.fn();
    render(
      <ServerWakeContext.Provider value={wake}>
        <PickerModal
          title="Add Item"
          query=""
          onQueryChange={() => undefined}
          onClose={() => undefined}
          isEmpty={false}
        >
          <p>Rows</p>
        </PickerModal>
      </ServerWakeContext.Provider>
    );

    expect(wake).toHaveBeenCalledWith(CHARACTER_SAVE_JOBS);
    expect(CHARACTER_SAVE_JOBS).toEqual(["patchCharacterField"]);
  });
});
