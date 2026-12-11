import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Direction } from '@minecraft/server';
import { Targeting } from '../../../../../../Canopy[BP]/scripts/src/classes/simplayer/Targeting';

describe('Targeting', () => {
    let source;
    let block;

    beforeEach(() => {
        block = { location: { x: 1, y: 64, z: 2 } };
        source = {
            getBlockFromViewDirection: vi.fn(() => ({ block, face: Direction.Up, faceLocation: { x: 0.5, y: 1, z: 0.5 } })),
            getEntitiesFromViewDirection: vi.fn(() => [])
        };
    });

    it('views up to 1024 blocks away', () => {
        expect(Targeting.VIEW_DISTANCE).toBe(1024);
        Targeting.getViewedBlockHit(source);
        Targeting.getViewedEntity(source);
        expect(source.getBlockFromViewDirection).toHaveBeenCalledWith({ maxDistance: 1024 });
        expect(source.getEntitiesFromViewDirection).toHaveBeenCalledWith({ maxDistance: 1024 });
    });

    it('keeps the cardinal rotations', () => {
        expect(Targeting.CARDINAL_ROTATIONS).toEqual({
            up: { x: -90, y: 0 }, down: { x: 90, y: 0 }, north: { x: 0, y: 180 },
            south: { x: 0, y: 0 }, east: { x: 0, y: -90 }, west: { x: 0, y: 90 }
        });
    });

    it('returns the viewed block', () => {
        expect(Targeting.getViewedBlock(source)).toBe(block);
    });

    it('returns the viewed block face location', () => {
        const location = Targeting.getViewedBlockFaceLocation(source);
        expect({ x: location.x, y: location.y, z: location.z }).toEqual({ x: 1.5, y: 66, z: 2.5 });
    });

    it('returns undefined when no block is viewed', () => {
        source.getBlockFromViewDirection.mockReturnValue(void 0);
        expect(Targeting.getViewedBlockHit(source)).toBeUndefined();
        expect(Targeting.getViewedBlock(source)).toBeUndefined();
        expect(Targeting.getViewedBlockFaceLocation(source)).toBeUndefined();
    });

    it('returns undefined when no entity is viewed', () => {
        expect(Targeting.getViewedEntity(source)).toBeUndefined();
    });

    it('skips proxy inventory entities', () => {
        const cow = { typeId: 'minecraft:cow' };
        source.getEntitiesFromViewDirection.mockReturnValue([{ entity: { typeId: 'canopy:inventory_proxy' } }, { entity: cow }]);
        expect(Targeting.getViewedEntity(source)).toBe(cow);
    });
});
