import { describe, it, expect, beforeAll, vi } from 'vitest';
import { startWorldSystems } from '../../../../Canopy[BP]/scripts/src/onWorldStartup';
import { understudyInventoryEditor } from '../../../../Canopy[BP]/scripts/src/classes/simplayer/UnderstudyInventoryEditor';

describe('onWorldStartup', () => {
    let editorStartCount;
    let editorStartCountAfterSecondStartup;

    beforeAll(() => {
        const startSpy = vi.spyOn(understudyInventoryEditor, 'start');
        startWorldSystems();
        editorStartCount = startSpy.mock.calls.length;
        startWorldSystems();
        editorStartCountAfterSecondStartup = startSpy.mock.calls.length;
    });

    it('starts the understudy inventory editor', () => {
        expect(editorStartCount).toBe(1);
    });

    it('starts world systems only once', () => {
        expect(editorStartCountAfterSecondStartup).toBe(1);
    });
});
