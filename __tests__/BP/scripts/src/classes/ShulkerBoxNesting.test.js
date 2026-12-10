import { beforeEach, describe, expect, test, vi } from "vitest";
import { BlockComponentTypes, ButtonState, EntityComponentTypes, GameMode, VirtualContainer } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import { scheduler as mockScheduler } from "@forestoflight/minecraft-vitest-mocks";
import { ShulkerBoxNesting } from "../../../../../Canopy[BP]/scripts/src/classes/ShulkerBoxNesting";
import { QuickFillPlayer } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/QuickFillPlayer";
import { BulkMode } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/Modes/BulkMode";
import { ClipboardMode } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/Modes/ClipboardMode";
import { LogicalBulkMode } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/Modes/LogicalBulkMode";
import { MergeMode } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/Modes/MergeMode";
import { SlotTransferStrategy } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/TransferStrategies/SlotTransferStrategy";
import { VanillaTransferStrategy } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/TransferStrategies/VanillaTransferStrategy";
import { FirstEmptySlotTransferStrategy } from "../../../../../Canopy[BP]/scripts/src/classes/quickfill/TransferStrategies/FirstEmptySlotTransferStrategy";
import { PeekTarget } from "../../../../../Canopy[BP]/scripts/src/classes/peek/PeekTarget";
import { VirtualContainerSession } from "../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerSession";
import { containerOf, contents, countOf, playerWith, stack } from "./quickfill/Modes/helpers";

const shulkerBoxContainerOf = (size, items) => {
    const container = containerOf(size, items);
    ShulkerBoxNesting.markShulkerBoxContainer(container);
    return container;
};

const SURVIVAL_AND_CREATIVE = [GameMode.Survival, GameMode.Creative];

describe('ShulkerBoxNesting', () => {
    describe('isShulkerBox()', () => {
        test.each(['minecraft:shulker_box', 'minecraft:undyed_shulker_box', 'minecraft:red_shulker_box', 'minecraft:light_gray_shulker_box'])('recognises %s', (typeId) => {
            expect(ShulkerBoxNesting.isShulkerBox(typeId)).toBe(true);
        });

        test.each(['minecraft:chest', 'minecraft:barrel', 'minecraft:shulker_shell', 'minecraft:bundle', 'minecraft:shulker', void 0])('does not recognise %s', (typeId) => {
            expect(ShulkerBoxNesting.isShulkerBox(typeId)).toBe(false);
        });
    });

    describe('isBanned()', () => {
        test('bans shulker boxes from a shulker box container', () => {
            expect(ShulkerBoxNesting.isBanned(shulkerBoxContainerOf(3), stack('red_shulker_box'))).toBe(true);
        });

        test('allows other items, including bundles, in a shulker box container', () => {
            const container = shulkerBoxContainerOf(3);

            expect(ShulkerBoxNesting.isBanned(container, stack('stone'))).toBe(false);
            expect(ShulkerBoxNesting.isBanned(container, stack('bundle'))).toBe(false);
        });

        test('allows shulker boxes in other containers', () => {
            expect(ShulkerBoxNesting.isBanned(containerOf(3), stack('red_shulker_box'))).toBe(false);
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

    describe('put strategies', () => {
        test.each([
            ['SlotTransferStrategy', SlotTransferStrategy],
            ['VanillaTransferStrategy', VanillaTransferStrategy],
            ['FirstEmptySlotTransferStrategy', FirstEmptySlotTransferStrategy]
        ])('%s refuses a shulker box into a shulker box container and returns all of it', (_, strategy) => {
            const container = shulkerBoxContainerOf(3);
            const itemStack = stack('red_shulker_box');

            const remainder = strategy.put(container, 0, itemStack);

            expect(remainder).toBe(itemStack);
            expect(container.emptySlotsCount).toBe(3);
        });

        test.each([
            ['SlotTransferStrategy', SlotTransferStrategy],
            ['VanillaTransferStrategy', VanillaTransferStrategy],
            ['FirstEmptySlotTransferStrategy', FirstEmptySlotTransferStrategy]
        ])('%s still puts shulker boxes into other containers', (_, strategy) => {
            const container = containerOf(3);

            expect(strategy.put(container, 0, stack('red_shulker_box'))).toBeUndefined();
            expect(countOf(container, 'red_shulker_box')).toBe(1);
        });
    });

    describe('modes filling a shulker box container', () => {
        beforeEach(() => {
            CustomForm.instances.length = 0;
        });

        test.each(SURVIVAL_AND_CREATIVE)('BulkMode does not fill with a held (wildcard) shulker box in %s', (gameMode) => {
            const { player, inventory } = playerWith(gameMode, { 0: stack('red_shulker_box'), 1: stack('red_shulker_box') });
            const container = shulkerBoxContainerOf(3);

            new BulkMode(player).onFillInteraction(container, stack('red_shulker_box'));

            expect(container.emptySlotsCount).toBe(3);
            expect(countOf(inventory, 'red_shulker_box')).toBe(2);
        });

        test('BulkMode still fills a shulker box container with other items', () => {
            const { player } = playerWith(GameMode.Survival, { 0: stack('stone', 64) });
            const container = shulkerBoxContainerOf(3);

            new BulkMode(player).onFillInteraction(container, stack('stone'));

            expect(countOf(container, 'stone')).toBe(64);
        });

        test.each(SURVIVAL_AND_CREATIVE)('LogicalBulkMode does not fill an empty shulker box container with a held shulker box in %s', (gameMode) => {
            const { player, inventory } = playerWith(gameMode, { 0: stack('red_shulker_box') });
            const container = shulkerBoxContainerOf(3);

            new LogicalBulkMode(player).onFillInteraction(container, stack('red_shulker_box'));

            expect(container.emptySlotsCount).toBe(3);
            expect(countOf(inventory, 'red_shulker_box')).toBe(1);
        });

        test.each(SURVIVAL_AND_CREATIVE)('ClipboardMode skips copied shulker boxes but fills the rest in %s', (gameMode) => {
            const { player, inventory } = playerWith(gameMode, { 0: stack('red_shulker_box'), 1: stack('stone', 5) });
            const mode = new ClipboardMode(player);
            mode.clipboard.copy(containerOf(2, { 0: stack('red_shulker_box'), 1: stack('stone', 5) }));
            const container = shulkerBoxContainerOf(2);

            mode.onFillInteraction(container, stack('dirt'));

            expect(countOf(container, 'red_shulker_box')).toBe(0);
            expect(countOf(container, 'stone')).toBe(5);
            expect(countOf(inventory, 'red_shulker_box')).toBe(1);
        });

        test.each(SURVIVAL_AND_CREATIVE)('ClipboardMode does not fill with a held shulker box standing in for a wildcard in %s', (gameMode) => {
            const { player, inventory } = playerWith(gameMode, { 0: stack('red_shulker_box') });
            const mode = new ClipboardMode(player);
            mode.clipboard.copy(containerOf(2, { 0: stack('stone'), 1: stack('stone') }));
            mode.clipboard.setWildcardTypeId('minecraft:stone');
            const container = shulkerBoxContainerOf(2);

            mode.onFillInteraction(container, stack('red_shulker_box'));

            expect(container.emptySlotsCount).toBe(2);
            expect(countOf(inventory, 'red_shulker_box')).toBe(1);
        });

        test('MergeMode does not merge shulker boxes into a shulker box container', () => {
            const { player, inventory } = playerWith(GameMode.Survival, { 0: stack('red_shulker_box'), 1: stack('stone', 10) });
            const container = shulkerBoxContainerOf(3, { 0: stack('red_shulker_box'), 1: stack('stone', 1) });

            new MergeMode(player).onFillInteraction(container, stack('stone'));

            expect(countOf(container, 'red_shulker_box')).toBe(1);
            expect(countOf(container, 'stone')).toBe(11);
            expect(countOf(inventory, 'red_shulker_box')).toBe(1);
        });

        test('taking shulker boxes out of a shulker box container into the player is still allowed', () => {
            const { player, inventory } = playerWith(GameMode.Survival);
            const container = shulkerBoxContainerOf(2, { 0: stack('red_shulker_box') });

            new BulkMode(player).onTakeInteraction(container, stack('red_shulker_box'));

            expect(container.emptySlotsCount).toBe(2);
            expect(countOf(inventory, 'red_shulker_box')).toBe(1);
        });
    });

    describe('through QuickFillPlayer', () => {
        const blockWith = (container, typeId) => ({
            typeId,
            localizationKey: `tile.${typeId.replace('minecraft:', '')}.name`,
            getComponent: vi.fn(type => type === BlockComponentTypes.Inventory ? { container } : void 0)
        });

        const fill = (gameMode, block, heldItemStack, inventoryItems) => {
            const { player, inventory } = playerWith(gameMode, inventoryItems);
            player.inputInfo.getButtonState.mockReturnValue(ButtonState.Released);
            const quickFillPlayer = new QuickFillPlayer(player);
            quickFillPlayer.setMode(BulkMode);
            quickFillPlayer.onInteractWithBlock({ block, itemStack: heldItemStack, cancel: false, isFirstEvent: true });
            mockScheduler.advanceTicks(1);
            return inventory;
        };

        beforeEach(() => {
            mockScheduler.reset();
        });

        test.each(SURVIVAL_AND_CREATIVE)('does not bulk fill a shulker box block with shulker boxes in %s', (gameMode) => {
            const container = containerOf(3);

            const inventory = fill(gameMode, blockWith(container, 'minecraft:red_shulker_box'), stack('blue_shulker_box'), { 0: stack('blue_shulker_box') });

            expect(contents(container)).toEqual([void 0, void 0, void 0]);
            expect(countOf(inventory, 'blue_shulker_box')).toBe(1);
        });

        test('still bulk fills a chest with shulker boxes', () => {
            const container = containerOf(3);

            fill(GameMode.Survival, blockWith(container, 'minecraft:chest'), stack('blue_shulker_box'), { 0: stack('blue_shulker_box') });

            expect(countOf(container, 'blue_shulker_box')).toBe(1);
        });
    });

    describe('through a peek session', () => {
        const peekSessionOn = (typeId) => {
            const blockContainer = containerOf(27);
            const block = {
                typeId,
                isValid: true,
                localizationKey: `tile.${typeId.replace('minecraft:', '')}.name`,
                getComponent: vi.fn(type => type === BlockComponentTypes.Inventory ? { container: blockContainer } : void 0)
            };
            const { player, inventory } = playerWith(GameMode.Creative);
            player.isValid = true;
            player.getComponent.mockImplementation(type => type === EntityComponentTypes.Inventory ? { container: inventory } : void 0);
            const screen = new VirtualContainer({ size: 27, title: block.localizationKey });
            const session = new VirtualContainerSession(player, new PeekTarget(block), screen);
            session.mirror();
            const place = (slot, itemStack) => {
                screen.setItem(slot, itemStack);
                session.onItemChange({ slot, beforeItemStack: void 0, itemStack });
            };
            return { blockContainer, inventory, screen, place };
        };

        test('rejects a shulker box placed into a peeked shulker box and gives it back to the player', () => {
            const { blockContainer, inventory, screen, place } = peekSessionOn('minecraft:red_shulker_box');

            place(0, stack('blue_shulker_box'));

            expect(blockContainer.getItem(0)).toBeUndefined();
            expect(screen.getItem(0)).toBeUndefined();
            expect(countOf(inventory, 'blue_shulker_box')).toBe(1);
        });

        test('still accepts other items in a peeked shulker box', () => {
            const { blockContainer, inventory, place } = peekSessionOn('minecraft:red_shulker_box');

            place(0, stack('stone', 5));

            expect(blockContainer.getItem(0)?.typeId).toBe('minecraft:stone');
            expect(countOf(inventory, 'stone')).toBe(0);
        });

        test('still accepts shulker boxes in a peeked chest', () => {
            const { blockContainer, inventory, place } = peekSessionOn('minecraft:chest');

            place(0, stack('blue_shulker_box'));

            expect(blockContainer.getItem(0)?.typeId).toBe('minecraft:blue_shulker_box');
            expect(countOf(inventory, 'blue_shulker_box')).toBe(0);
        });
    });
});
