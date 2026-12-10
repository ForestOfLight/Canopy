import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, EntityComponentTypes, ItemStack, Player, VirtualContainer } from '@minecraft/server';
import { PeekTarget } from '../../../../../../Canopy[BP]/scripts/src/classes/peek/PeekTarget';
import { PeekView } from '../../../../../../Canopy[BP]/scripts/src/classes/peek/PeekView';
import { VirtualContainerSession } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerSession';

describe('PeekTarget', () => {
    let container;

    const makeTarget = (overrides = {}) => ({
        typeId: 'minecraft:chest',
        isValid: true,
        localizationKey: 'tile.chest.name',
        getComponent: vi.fn(componentId => {
            if (componentId === EntityComponentTypes.Inventory)
                return { container };
            return void 0;
        }),
        ...overrides
    });

    beforeEach(() => {
        container = new Container({ size: 27 });
    });

    it('titles the screen with the target localization key', () => {
        expect(new PeekTarget(makeTarget()).title()).toBe('tile.chest.name');
    });

    it('falls back to the type id for the title', () => {
        expect(new PeekTarget(makeTarget({ localizationKey: void 0 })).title()).toBe('minecraft:chest');
    });

    it('resolves a PeekView over the target container', () => {
        const view = new PeekTarget(makeTarget()).resolveView();
        expect(view).toBeInstanceOf(PeekView);
        expect(view.size).toBe(27);
    });

    it('resolves a view that refuses shulker boxes when the target is a shulker box', () => {
        const view = new PeekTarget(makeTarget({ typeId: 'minecraft:red_shulker_box' })).resolveView();
        view.setItem(0, new ItemStack('minecraft:blue_shulker_box'));
        expect(container.getItem(0)).toBeUndefined();
    });

    it('has no view once the target lost its inventory', () => {
        expect(new PeekTarget(makeTarget({ getComponent: vi.fn(() => void 0) })).resolveView()).toBeUndefined();
    });

    it('is alive while the target has a container', () => {
        expect(new PeekTarget(makeTarget()).isAlive()).toBe(true);
    });

    it('is dead once the target is invalid', () => {
        expect(new PeekTarget(makeTarget({ isValid: false })).isAlive()).toBe(false);
    });

    it('is dead when reading the container throws', () => {
        const target = makeTarget({ getComponent: vi.fn(() => { throw new Error('unloaded'); }) });
        expect(new PeekTarget(target).isAlive()).toBe(false);
    });

    it('finds no container for an undefined target', () => {
        expect(PeekTarget.containerOf(void 0)).toBeUndefined();
    });

    describe('in a VirtualContainerSession', () => {
        const peekSessionOn = typeId => {
            const playerInventory = new Container({ size: 36 });
            const player = new Player();
            player.isValid = true;
            player.getComponent.mockImplementation(componentId => componentId === EntityComponentTypes.Inventory ? { container: playerInventory } : void 0);
            const screen = new VirtualContainer({ size: 27, title: typeId });
            const session = new VirtualContainerSession(player, new PeekTarget(makeTarget({ typeId })), screen);
            session.mirror();
            const place = (slot, itemStack) => {
                screen.setItem(slot, itemStack);
                session.onItemChange({ slot, beforeItemStack: void 0, itemStack });
            };
            const playerCountOf = itemTypeId => {
                let total = 0;
                for (let slot = 0; slot < playerInventory.size; slot++) {
                    const itemStack = playerInventory.getItem(slot);
                    if (itemStack?.typeId === itemTypeId)
                        total += itemStack.amount;
                }
                return total;
            };
            return { screen, place, playerCountOf };
        };

        it('rejects a shulker box placed into a peeked shulker box and gives it back to the player', () => {
            const { screen, place, playerCountOf } = peekSessionOn('minecraft:red_shulker_box');
            place(0, new ItemStack('minecraft:blue_shulker_box'));
            expect(container.getItem(0)).toBeUndefined();
            expect(screen.getItem(0)).toBeUndefined();
            expect(playerCountOf('minecraft:blue_shulker_box')).toBe(1);
        });

        it('accepts other items in a peeked shulker box', () => {
            const { place, playerCountOf } = peekSessionOn('minecraft:red_shulker_box');
            place(0, new ItemStack('minecraft:stone', 5));
            expect(container.getItem(0)?.typeId).toBe('minecraft:stone');
            expect(playerCountOf('minecraft:stone')).toBe(0);
        });

        it('accepts shulker boxes in a peeked chest', () => {
            const { place, playerCountOf } = peekSessionOn('minecraft:chest');
            place(0, new ItemStack('minecraft:blue_shulker_box'));
            expect(container.getItem(0)?.typeId).toBe('minecraft:blue_shulker_box');
            expect(playerCountOf('minecraft:blue_shulker_box')).toBe(0);
        });
    });
});
