import { describe, it, expect, beforeAll, vi } from 'vitest';
import { world, resetWorldState } from '@minecraft/server';
import { startWorldSystems } from '../../../../Canopy[BP]/scripts/src/onWorldStartup';
import { understudyInventoryEditor } from '../../../../Canopy[BP]/scripts/src/classes/simplayer/UnderstudyInventoryEditor';

function spawnOrphan(dimensionId, typeId, family) {
    const dimension = world.getDimension(dimensionId);
    const entity = dimension.spawnEntity(typeId, { x: 0, y: 64, z: 0 });
    entity.typeFamilies = [family];
    return entity;
}

function proxyEntitiesIn(dimensionId, family) {
    return world.getDimension(dimensionId).getEntities({ families: [family] });
}

describe('onWorldStartup', () => {
    let editorStartCount;

    beforeAll(() => {
        const startSpy = vi.spyOn(understudyInventoryEditor, 'start');
        resetWorldState();
        spawnOrphan('minecraft:overworld', 'canopy:inventory_proxy', 'canopy:inventory_proxy');
        spawnOrphan('minecraft:nether', 'canopy:inventory_proxy_hopper', 'canopy:inventory_proxy');
        startWorldSystems();
        editorStartCount = startSpy.mock.calls.length;
    });

    it('starts the understudy inventory editor', () => {
        expect(editorStartCount).toBe(1);
    });

    it('removes orphaned inventory proxies from the overworld', () => {
        expect(proxyEntitiesIn('minecraft:overworld', 'canopy:inventory_proxy')).toHaveLength(0);
    });

    it('removes orphaned inventory proxies from the nether', () => {
        expect(proxyEntitiesIn('minecraft:nether', 'canopy:inventory_proxy')).toHaveLength(0);
    });

    it('does not sweep entities after the first startup', () => {
        const orphan = spawnOrphan('minecraft:overworld', 'canopy:inventory_proxy', 'canopy:inventory_proxy');
        startWorldSystems();
        expect(orphan.remove).toHaveBeenCalledTimes(0);
    });
});

