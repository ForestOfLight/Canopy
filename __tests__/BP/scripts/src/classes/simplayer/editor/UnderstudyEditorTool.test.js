import { describe, it, expect } from 'vitest';
import { ItemStack } from '@minecraft/server';
import { UnderstudyEditorTool } from '../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/editor/UnderstudyEditorTool';

describe('UnderstudyEditorTool', () => {
    it.each(['minecraft:spyglass', 'minecraft:arrow'])('accepts %s', typeId => {
        expect(UnderstudyEditorTool.isTool(new ItemStack(typeId, 1))).toBe(true);
    });

    it.each(['minecraft:tipped_arrow', 'minecraft:spectral_arrow', 'minecraft:dirt'])('rejects %s', typeId => {
        expect(UnderstudyEditorTool.isTool(new ItemStack(typeId, 1))).toBe(false);
    });

    it('rejects an empty hand', () => {
        expect(UnderstudyEditorTool.isTool(void 0)).toBe(false);
    });
});
