import { describe, expect, test } from "vitest";
import { ShulkerBoxNesting } from "../../../../../Canopy[BP]/scripts/src/classes/ShulkerBoxNesting";
import { stack } from "./quickfill/Modes/helpers";

describe('ShulkerBoxNesting', () => {
    describe('isShulkerBox()', () => {
        test.each(['minecraft:shulker_box', 'minecraft:undyed_shulker_box', 'minecraft:red_shulker_box', 'minecraft:light_gray_shulker_box'])('recognises %s', (typeId) => {
            expect(ShulkerBoxNesting.isShulkerBox(typeId)).toBe(true);
        });

        test.each(['minecraft:chest', 'minecraft:barrel', 'minecraft:shulker_shell', 'minecraft:bundle', 'minecraft:shulker', void 0])('does not recognise %s', (typeId) => {
            expect(ShulkerBoxNesting.isShulkerBox(typeId)).toBe(false);
        });
    });

    describe('isBannedIn()', () => {
        test('bans shulker boxes from a shulker box type', () => {
            expect(ShulkerBoxNesting.isBannedIn('minecraft:red_shulker_box', stack('blue_shulker_box'))).toBe(true);
        });

        test('allows other items in a shulker box type', () => {
            expect(ShulkerBoxNesting.isBannedIn('minecraft:red_shulker_box', stack('bundle'))).toBe(false);
            expect(ShulkerBoxNesting.isBannedIn('minecraft:red_shulker_box', void 0)).toBe(false);
        });

        test('allows shulker boxes in other types', () => {
            expect(ShulkerBoxNesting.isBannedIn('minecraft:chest', stack('blue_shulker_box'))).toBe(false);
            expect(ShulkerBoxNesting.isBannedIn(void 0, stack('blue_shulker_box'))).toBe(false);
        });
    });
});
