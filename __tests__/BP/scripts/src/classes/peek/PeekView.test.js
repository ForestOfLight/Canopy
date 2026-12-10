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
});
