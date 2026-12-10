import { expect, it, describe, vi, beforeEach } from "vitest";
import { allowPeekInventory } from "../../../../../Canopy[BP]/scripts/src/rules/allowPeekInventory";
import { peekManager } from "../../../../../Canopy[BP]/scripts/src/classes/peek/PeekManager";

describe('allowPeekInventory', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('starts peeking when enabled', () => {
        const startSpy = vi.spyOn(peekManager, 'start').mockImplementation(() => void 0);
        allowPeekInventory.onEnable();
        expect(startSpy).toHaveBeenCalled();
    });

    it('stops peeking when disabled', () => {
        const stopSpy = vi.spyOn(peekManager, 'stop').mockImplementation(() => void 0);
        allowPeekInventory.onDisable();
        expect(stopSpy).toHaveBeenCalled();
    });
});
