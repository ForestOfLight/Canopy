import { describe, it, expect } from 'vitest';
import { Container, ItemStack } from '@minecraft/server';
import { PeekView } from '../../../../../../Canopy[BP]/scripts/src/classes/peek/PeekView';

describe('PeekView', () => {
    it.each([5, 9, 27, 54])('matches a %i-slot container', size => {
        expect(new PeekView(new Container({ size })).size).toBe(size);
    });

    it('caps containers larger than a virtual container at 54 slots', () => {
        expect(PeekView.MAX_SLOTS).toBe(54);
        expect(new PeekView(new Container({ size: 60 })).size).toBe(54);
    });

    it('reads and writes the same slot of the container', () => {
        const container = new Container({ size: 54 });
        const view = new PeekView(container);
        container.setItem(40, new ItemStack('minecraft:dirt', 3));
        expect(view.getItem(40)?.amount).toBe(3);
        view.setItem(41, new ItemStack('minecraft:stone', 2));
        expect(container.getItem(41)?.typeId).toBe('minecraft:stone');
    });

    it('treats a disabled crafter slot as a placeholder', () => {
        const container = new Container({ size: 9 });
        container.isSlotEnabled = slot => slot !== 4;
        const view = new PeekView(container);
        expect(view.isPlaceholderSlot(4)).toBe(true);
        expect(view.isPlaceholderSlot(3)).toBe(false);
    });

    it('has no placeholders for ordinary containers', () => {
        expect(new PeekView(new Container({ size: 27 })).isPlaceholderSlot(0)).toBe(false);
    });

    describe('mirroring a shulker box', () => {
        it.each(['minecraft:red_shulker_box', 'minecraft:undyed_shulker_box'])('refuses to write a shulker box into %s', typeId => {
            const container = new Container({ size: 27 });
            new PeekView(container, typeId).setItem(0, new ItemStack('minecraft:blue_shulker_box'));
            expect(container.getItem(0)).toBeUndefined();
        });

        it('still writes other items, including bundles', () => {
            const container = new Container({ size: 27 });
            const view = new PeekView(container, 'minecraft:red_shulker_box');
            view.setItem(0, new ItemStack('minecraft:stone', 3));
            view.setItem(1, new ItemStack('minecraft:bundle'));
            expect(container.getItem(0)?.typeId).toBe('minecraft:stone');
            expect(container.getItem(1)?.typeId).toBe('minecraft:bundle');
        });

        it('still clears slots', () => {
            const container = new Container({ size: 27 });
            container.setItem(0, new ItemStack('minecraft:stone'));
            new PeekView(container, 'minecraft:red_shulker_box').setItem(0, void 0);
            expect(container.getItem(0)).toBeUndefined();
        });
    });

    it('writes shulker boxes into other containers', () => {
        const container = new Container({ size: 27 });
        new PeekView(container, 'minecraft:chest').setItem(0, new ItemStack('minecraft:blue_shulker_box'));
        expect(container.getItem(0)?.typeId).toBe('minecraft:blue_shulker_box');
    });
});
