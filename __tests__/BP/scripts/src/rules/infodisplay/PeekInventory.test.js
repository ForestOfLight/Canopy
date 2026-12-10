import { PeekInventory } from '../../../../../../Canopy[BP]/scripts/src/rules/infodisplay/PeekInventory';
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { InfoDisplayTextElement } from '../../../../../../Canopy[BP]/scripts/src/rules/infodisplay/InfoDisplayTextElement';
import { Rules } from '../../../../../../Canopy[BP]/scripts/lib/canopy/rules/Rules';

vi.mock('@minecraft/server', async (importOriginal) => {
    const original = await importOriginal();
    return {
        ...original,
        world: {
            ...original.world,
            afterEvents: {
                ...original.world.afterEvents,
                worldLoad: { subscribe: (callback) => callback() }
            }
        },
        ItemStack: vi.fn((typeId, amount) => ({
            typeId: typeId,
            amount: amount || 1,
            localizationKey: `item.${typeId.replace("minecraft:", '')}.name`
        })),
        CommandPermissionLevel: { Any: 'Any' },
        CustomCommandParamType: { String: 'String' }
    };
});

const mockPlayer = {
    getBlockFromViewDirection: vi.fn(() => ({
        block: {
            typeId: 'minecraft:chest',
            localizationKey: 'tile.chest.name',
            getComponent: vi.fn(() => ({
                container: {
                    size: 27,
                    getItem: vi.fn((index) => {
                        if (index < 27)
                            return { typeId: 'minecraft:grass_block', amount: 1 };
                        return void 0;
                    })
                }
            }))
        }
    })),
    getEntitiesFromViewDirection: vi.fn(() => [])
};

describe('BlockStates', () => {
    let peekInventory;
    beforeAll(() => {
        peekInventory = new PeekInventory(mockPlayer, 0);
    });

    it('should inherit from InfoDisplayTextElement', () => {
        expect(peekInventory).toBeInstanceOf(InfoDisplayTextElement);
    });

    it('should create a new InfoDisplay rule', () => {
        expect(Rules.get(peekInventory.identifier)).toBeDefined();
    });

    it('should have a method to return formatted chunk coordinates', () => {
        expect(peekInventory.getFormattedDataOwnLine()).toEqual({ rawtext: [
            { text: "§r" },
            { text: "§r" },
            { translate: "item.grass_block.name" },
            { text: ": 27\n" }
        ]});
    });
});

describe('PeekInventory items with inventories', () => {
    const storageItem = (typeId, filledSlots, size = 27) => ({
        typeId,
        amount: 1,
        getComponent: vi.fn((componentId) => componentId === 'minecraft:inventory'
            ? { container: { size, emptySlotsCount: size - filledSlots } }
            : void 0)
    });

    const playerLookingAt = (items) => ({
        name: 'shulkerPeeker',
        getBlockFromViewDirection: vi.fn(() => ({
            block: {
                typeId: 'minecraft:chest',
                getComponent: vi.fn(() => ({
                    container: { size: items.length, getItem: vi.fn((index) => items[index]) }
                }))
            }
        })),
        getEntitiesFromViewDirection: vi.fn(() => [])
    });

    it('should show the non-empty and total slot counts next to items with inventories', () => {
        const peek = new PeekInventory(playerLookingAt([storageItem('minecraft:red_shulker_box', 5)]), 0);
        expect(peek.getFormattedDataOwnLine()).toEqual({ rawtext: [
            { text: "§r" },
            { text: "§r" },
            { translate: "item.red_shulker_box.name" },
            { text: " (5/27): 1\n" }
        ]});
    });

    it('should group items with inventories by type and slot usage', () => {
        const peek = new PeekInventory(playerLookingAt([
            storageItem('minecraft:undyed_shulker_box', 0),
            storageItem('minecraft:undyed_shulker_box', 27),
            storageItem('minecraft:undyed_shulker_box', 0),
            void 0,
            { typeId: 'minecraft:stone', amount: 64 }
        ]), 0);
        expect(peek.getFormattedDataOwnLine()).toEqual({ rawtext: [
            { text: "§r" },
            { text: "§r" },
            { translate: "item.undyed_shulker_box.name" },
            { text: " (0/27): 2\n" },
            { text: "§r" },
            { translate: "item.undyed_shulker_box.name" },
            { text: " (27/27): 1\n" },
            { text: "§r" },
            { translate: "item.stone.name" },
            { text: ": 64\n" }
        ]});
    });

    it('should omit the count when the item inventory cannot be read', () => {
        const unreadable = { typeId: 'minecraft:blue_shulker_box', amount: 1, getComponent: vi.fn(() => { throw new Error('invalid'); }) };
        const peek = new PeekInventory(playerLookingAt([unreadable]), 0);
        expect(peek.getFormattedDataOwnLine().rawtext[3]).toEqual({ text: ": 1\n" });
    });

    it('should show slot usage for non-shulker items with inventories', () => {
        const peek = new PeekInventory(playerLookingAt([storageItem('minecraft:bundle', 3, 64)]), 0);
        expect(peek.getFormattedDataOwnLine().rawtext.slice(2)).toEqual([
            { translate: "item.bundle.name" },
            { text: " (3/64): 1\n" }
        ]);
    });

    it('should omit the count for items without an inventory', () => {
        const noInventory = { typeId: 'minecraft:diamond', amount: 5, getComponent: vi.fn(() => void 0) };
        const peek = new PeekInventory(playerLookingAt([noInventory]), 0);
        expect(peek.getFormattedDataOwnLine().rawtext[3]).toEqual({ text: ": 5\n" });
    });
});
