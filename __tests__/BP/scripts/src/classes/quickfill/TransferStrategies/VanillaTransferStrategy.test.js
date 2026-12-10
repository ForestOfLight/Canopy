import { describe, expect, test } from "vitest";
import { VanillaTransferStrategy } from "../../../../../../../Canopy[BP]/scripts/src/classes/quickfill/TransferStrategies/VanillaTransferStrategy";
import { containerOf, countOf, stack } from "../Modes/helpers";

describe('VanillaTransferStrategy', () => {
    describe('put()', () => {
        test('refuses a shulker box into a shulker box and returns all of it', () => {
            const container = containerOf(3);
            const itemStack = stack('red_shulker_box');

            const remainder = VanillaTransferStrategy.put(container, 0, itemStack, 'minecraft:blue_shulker_box');

            expect(remainder).toBe(itemStack);
            expect(container.emptySlotsCount).toBe(3);
        });

        test('puts shulker boxes into other containers', () => {
            const container = containerOf(3);

            expect(VanillaTransferStrategy.put(container, 0, stack('red_shulker_box'), 'minecraft:chest')).toBeUndefined();
            expect(countOf(container, 'red_shulker_box')).toBe(1);
        });
    });
});
