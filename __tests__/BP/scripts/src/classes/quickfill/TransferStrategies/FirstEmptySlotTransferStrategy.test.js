import { describe, expect, test } from "vitest";
import { FirstEmptySlotTransferStrategy } from "../../../../../../../Canopy[BP]/scripts/src/classes/quickfill/TransferStrategies/FirstEmptySlotTransferStrategy";
import { containerOf, countOf, stack } from "../Modes/helpers";

describe('FirstEmptySlotTransferStrategy', () => {
    describe('put()', () => {
        test('refuses a shulker box into a shulker box and returns all of it', () => {
            const container = containerOf(3);
            const itemStack = stack('red_shulker_box');

            const remainder = FirstEmptySlotTransferStrategy.put(container, 0, itemStack, 'minecraft:blue_shulker_box');

            expect(remainder).toBe(itemStack);
            expect(container.emptySlotsCount).toBe(3);
        });

        test('puts shulker boxes into other containers', () => {
            const container = containerOf(3);

            expect(FirstEmptySlotTransferStrategy.put(container, 0, stack('red_shulker_box'), 'minecraft:chest')).toBeUndefined();
            expect(countOf(container, 'red_shulker_box')).toBe(1);
        });
    });
});
