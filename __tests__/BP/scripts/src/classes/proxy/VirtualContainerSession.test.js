import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, EntityComponentTypes, ItemStack, Player, VirtualContainer } from '@minecraft/server';
import { VirtualContainerSession } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerSession';
import { SlotPlaceholder } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/SlotPlaceholder';

const unstackable = typeId => {
    const itemStack = new ItemStack(typeId, 1);
    itemStack.maxAmount = 1;
    return itemStack;
};

describe('VirtualContainerSession', () => {
    let player;
    let playerInventory;
    let targetContainer;
    let placeholders;
    let view;
    let target;
    let screen;
    let session;

    const playerHas = typeId => {
        for (let slot = 0; slot < playerInventory.size; slot++) {
            if (playerInventory.getItem(slot)?.typeId === typeId)
                return true;
        }
        return false;
    };

    beforeEach(() => {
        playerInventory = new Container({ size: 36 });
        player = new Player();
        player.id = 'player-1';
        player.getComponent.mockImplementation(componentId => {
            if (componentId === EntityComponentTypes.Inventory)
                return { container: playerInventory };
            return void 0;
        });
        targetContainer = new Container({ size: 27 });
        placeholders = new Set();
        view = {
            get size() { return targetContainer.size; },
            getItem: slot => targetContainer.getItem(slot),
            setItem: (slot, itemStack) => targetContainer.setItem(slot, itemStack),
            isPlaceholderSlot: slot => placeholders.has(slot)
        };
        target = {
            title: () => 'Chest',
            isAlive: vi.fn(() => true),
            resolveView: vi.fn(() => view)
        };
        screen = new VirtualContainer({ size: 27, title: 'Chest' });
        session = new VirtualContainerSession(player, target, screen);
    });

    it('mirrors the whole target on the first mirror', () => {
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 5));
        session.mirror();
        expect(screen.getItem(0)?.typeId).toBe('minecraft:dirt');
        expect(screen.getItem(0)?.amount).toBe(5);
    });

    it('copies only target changes on later mirrors', () => {
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 5));
        session.mirror();
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 9));
        session.mirror();
        expect(screen.getItem(0)?.amount).toBe(9);
    });

    it('does not overwrite a pending player edit', () => {
        session.mirror();
        screen.setItem(1, new ItemStack('minecraft:stone', 1));
        session.mirror();
        expect(screen.getItem(1)?.typeId).toBe('minecraft:stone');
    });

    it('writes a player edit through to the target', () => {
        session.mirror();
        const apples = new ItemStack('minecraft:apple', 3);
        screen.setItem(2, apples);
        session.onItemChange({ slot: 2, beforeItemStack: void 0, itemStack: apples });
        expect(targetContainer.getItem(2)?.typeId).toBe('minecraft:apple');
        expect(targetContainer.getItem(2)?.amount).toBe(3);
        session.mirror();
        expect(screen.getItem(2)?.amount).toBe(3);
    });

    it('writes a player removal through to the target', () => {
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 5));
        session.mirror();
        screen.setItem(0, void 0);
        session.onItemChange({ slot: 0, beforeItemStack: new ItemStack('minecraft:dirt', 5), itemStack: void 0 });
        expect(targetContainer.getItem(0)).toBeUndefined();
    });

    it('clears the target and returns the item when a write is rejected', () => {
        const helmet = unstackable('minecraft:diamond_helmet');
        const sword = unstackable('minecraft:diamond_sword');
        view.setItem = (slot, itemStack) => {
            if (slot === 4 && itemStack !== void 0 && itemStack.typeId !== 'minecraft:diamond_helmet')
                return;
            targetContainer.setItem(slot, itemStack);
        };
        targetContainer.setItem(4, helmet);
        session.mirror();
        screen.setItem(4, sword);
        session.onItemChange({ slot: 4, beforeItemStack: helmet, itemStack: sword });
        expect(targetContainer.getItem(4)).toBeUndefined();
        expect(screen.getItem(4)).toBeUndefined();
        expect(playerHas('minecraft:diamond_sword')).toBe(true);
        expect(playerHas('minecraft:diamond_helmet')).toBe(false);
    });

    it('treats a throwing write as a rejection', () => {
        const sword = unstackable('minecraft:diamond_sword');
        view.setItem = () => { throw new Error('nope'); };
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        session.mirror();
        screen.setItem(4, sword);
        session.onItemChange({ slot: 4, beforeItemStack: void 0, itemStack: sword });
        expect(playerHas('minecraft:diamond_sword')).toBe(true);
        expect(screen.getItem(4)).toBeUndefined();
    });

    it('renders and protects placeholder slots', () => {
        placeholders.add(3);
        session.mirror();
        expect(SlotPlaceholder.is(screen.getItem(3))).toBe(true);
        const dirt = new ItemStack('minecraft:dirt', 1);
        screen.setItem(3, dirt);
        session.onItemChange({ slot: 3, beforeItemStack: SlotPlaceholder.create(), itemStack: dirt });
        expect(playerHas('minecraft:dirt')).toBe(true);
        expect(SlotPlaceholder.is(screen.getItem(3))).toBe(true);
        expect(targetContainer.getItem(3)).toBeUndefined();
    });

    it('does not return a picked-up placeholder', () => {
        placeholders.add(3);
        session.mirror();
        screen.setItem(3, void 0);
        session.onItemChange({ slot: 3, beforeItemStack: SlotPlaceholder.create(), itemStack: void 0 });
        expect(playerHas(SlotPlaceholder.TYPE_ID)).toBe(false);
        expect(SlotPlaceholder.is(screen.getItem(3))).toBe(true);
    });

    it('closes when the target dies', () => {
        target.isAlive.mockReturnValue(false);
        expect(session.isAlive()).toBe(false);
    });

    it('is not alive when the player is invalid', () => {
        player.isValid = false;
        expect(session.isAlive()).toBe(false);
    });

    it('returns an edit made after the target died', () => {
        session.mirror();
        target.resolveView.mockReturnValue(void 0);
        const dirt = new ItemStack('minecraft:dirt', 1);
        screen.setItem(0, dirt);
        session.onItemChange({ slot: 0, beforeItemStack: void 0, itemStack: dirt });
        expect(playerHas('minecraft:dirt')).toBe(true);
        expect(screen.getItem(0)).toBeUndefined();
        expect(screen.close).toHaveBeenCalledWith(player);
    });

    it('spawns leftovers at the player when their inventory is full', () => {
        playerInventory = new Container({ size: 0 });
        const sword = unstackable('minecraft:diamond_sword');
        view.setItem = () => {};
        session.mirror();
        session.onItemChange({ slot: 4, beforeItemStack: void 0, itemStack: sword });
        expect(player.dimension.spawnItem).toHaveBeenCalledWith(sword, player.location);
    });

    it('drops the item when the player is invalid', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        player.isValid = false;
        view.setItem = () => {};
        session.mirror();
        expect(() => session.onItemChange({ slot: 4, beforeItemStack: void 0, itemStack: unstackable('minecraft:diamond_sword') })).not.toThrow();
        expect(warn).toHaveBeenCalled();
    });

    it('close asks the container to close for the player and survives a throw', () => {
        session.close();
        expect(screen.close).toHaveBeenCalledWith(player);
        screen.close.mockImplementation(() => { throw new Error('gone'); });
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(() => session.close()).not.toThrow();
    });

    it('keeps the screen in line with the target after a racing target change', () => {
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 64));
        session.mirror();
        screen.setItem(0, void 0);
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 63));
        session.mirror();
        session.onItemChange({ slot: 0, beforeItemStack: new ItemStack('minecraft:dirt', 64), itemStack: void 0 });
        session.mirror();
        expect(targetContainer.getItem(0)).toBeUndefined();
        expect(screen.getItem(0)).toBeUndefined();
    });

    it('is not alive once the target size no longer matches the screen', () => {
        session.mirror();
        targetContainer = new Container({ size: 54 });
        expect(session.isAlive()).toBe(false);
    });

    it('close clears the screen so a dead target cannot be looted', () => {
        targetContainer.setItem(0, new ItemStack('minecraft:dirt', 5));
        session.mirror();
        session.close();
        expect(screen.getItem(0)).toBeUndefined();
        expect(targetContainer.getItem(0)?.amount).toBe(5);
    });

    it('dispose marks the session disposed', () => {
        session.dispose();
        expect(session.isDisposed).toBe(true);
    });
});
