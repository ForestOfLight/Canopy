import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, EquipmentSlot, ItemStack } from '@minecraft/server';
import { UnderstudyEditView } from '../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/editor/UnderstudyEditView';

describe('UnderstudyEditView', () => {
    let inventory;
    let equipment;
    let equippable;
    let view;

    beforeEach(() => {
        inventory = new Container({ size: 36 });
        equipment = new Map();
        equippable = {
            getEquipment: vi.fn(slot => equipment.get(slot)),
            setEquipment: vi.fn((slot, itemStack) => { equipment.set(slot, itemStack); return true; })
        };
        view = new UnderstudyEditView(inventory, equippable);
    });

    it('has 41 slots', () => {
        expect(UnderstudyEditView.SIZE).toBe(41);
        expect(view.size).toBe(41);
    });

    it.each([[0, 9], [26, 35], [27, 0], [35, 8]])('maps screen slot %i to inventory slot %i', (screenSlot, inventorySlot) => {
        inventory.setItem(inventorySlot, new ItemStack('minecraft:dirt', inventorySlot + 1));
        expect(view.getItem(screenSlot)?.amount).toBe(inventorySlot + 1);
        view.setItem(screenSlot, new ItemStack('minecraft:stone', 1));
        expect(inventory.getItem(inventorySlot)?.typeId).toBe('minecraft:stone');
    });

    it.each([
        [36, EquipmentSlot.Head],
        [37, EquipmentSlot.Chest],
        [38, EquipmentSlot.Legs],
        [39, EquipmentSlot.Feet],
        [40, EquipmentSlot.Offhand]
    ])('maps screen slot %i to %s equipment', (screenSlot, equipmentSlot) => {
        const itemStack = new ItemStack('minecraft:shield', 1);
        view.setItem(screenSlot, itemStack);
        expect(equippable.setEquipment).toHaveBeenCalledWith(equipmentSlot, itemStack);
        expect(view.getItem(screenSlot)).toBe(itemStack);
    });

    it('has 36 slots and no equipment without an equippable', () => {
        const bare = new UnderstudyEditView(inventory, void 0);
        expect(bare.size).toBe(36);
        expect(bare.getItem(36)).toBeUndefined();
        expect(() => bare.setItem(36, new ItemStack('minecraft:dirt', 1))).not.toThrow();
    });

    it('has no placeholder slots', () => {
        expect(view.isPlaceholderSlot(0)).toBe(false);
        expect(view.isPlaceholderSlot(40)).toBe(false);
    });
});
