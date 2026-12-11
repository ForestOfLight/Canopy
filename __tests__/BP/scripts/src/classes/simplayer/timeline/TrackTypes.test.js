import { describe, it, expect } from 'vitest';
import { TrackTypes } from '../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/timeline/TrackTypes';

const cardinal = direction => ({ target: { kind: 'cardinal', direction } });

describe('TrackTypes', () => {
    describe('catalogue', () => {
        it('lists every track type in menu order', () => {
            expect(TrackTypes.ORDER).toEqual(['attack', 'interact', 'use', 'usehold', 'build', 'break', 'drop', 'dropstack', 'dropall', 'jump', 'sneak', 'sprint', 'glide', 'select', 'look', 'move', 'moveto']);
        });

        it('names each track type for menus', () => {
            expect(TrackTypes.typeLabel('jump')).toEqual({ translate: 'simplayer.action.jump' });
            expect(TrackTypes.typeLabel('usehold')).toEqual({ translate: 'simplayer.timeline.track.usehold' });
            expect(TrackTypes.typeLabel('select')).toEqual({ translate: 'simplayer.timeline.addtrack.select' });
            expect(TrackTypes.typeLabel('moveto')).toEqual({ translate: 'simplayer.timeline.addtrack.moveto' });
        });

        it('marks holds and events', () => {
            expect(TrackTypes.TYPES.jump.kind).toBe(TrackTypes.KINDS.EVENT);
            expect(TrackTypes.TYPES.select.kind).toBe(TrackTypes.KINDS.EVENT);
            expect(TrackTypes.TYPES.usehold.kind).toBe(TrackTypes.KINDS.HOLD);
            expect(TrackTypes.TYPES.move.kind).toBe(TrackTypes.KINDS.HOLD);
        });

        it('reasserts only sneak and sprint', () => {
            const reasserting = Object.values(TrackTypes.TYPES).filter(info => info.reassert).map(info => info.type);
            expect(reasserting).toEqual(['sneak', 'sprint']);
        });

        it('marks only the parameterised types as parameterised', () => {
            const parameterised = Object.values(TrackTypes.TYPES).filter(info => info.parameterised).map(info => info.type);
            expect(parameterised).toEqual(['select', 'look', 'move', 'moveto']);
        });
    });

    describe('key', () => {
        it('uses the bare type for a track without params', () => {
            expect(TrackTypes.key('jump')).toBe('jump');
        });

        it('keys a select by slot', () => {
            expect(TrackTypes.key('select', { slot: 3 })).toBe('select:3');
        });

        it('keys a move by direction', () => {
            expect(TrackTypes.key('move', { direction: 'backward' })).toBe('move:backward');
        });

        it('keys a cardinal look', () => {
            expect(TrackTypes.key('look', cardinal('north'))).toBe('look:cardinal:north');
        });

        it('keys a rotation look', () => {
            expect(TrackTypes.key('look', { target: { kind: 'rotation', rotation: { x: 10, y: 90 } } })).toBe('look:rotation:10,90');
        });

        it('keys a location look', () => {
            expect(TrackTypes.key('look', { target: { kind: 'location', location: { x: 1.5, y: 64, z: -3 } } })).toBe('look:location:1.5,64,-3');
        });

        it('keys a block moveto with its dimension', () => {
            const block = { location: { x: 1, y: 64, z: 2 }, dimension: { id: 'minecraft:overworld' } };
            expect(TrackTypes.key('moveto', { target: { kind: 'block', block } })).toBe('moveto:block:minecraft:overworld:1,64,2');
        });

        it('keys an entity target by id', () => {
            expect(TrackTypes.key('look', { target: { kind: 'entity', entity: { id: '-42' } } })).toBe('look:entity:-42');
        });

        it('returns equal keys for equal params', () => {
            expect(TrackTypes.key('look', cardinal('east'))).toBe(TrackTypes.key('look', cardinal('east')));
        });
    });

    describe('label', () => {
        it('uses the action label key for a plain action', () => {
            expect(TrackTypes.label('jump')).toEqual([{ translate: 'simplayer.action.jump' }]);
        });

        it('uses the timeline label key for use and holds', () => {
            expect(TrackTypes.label('use')).toEqual([{ translate: 'simplayer.timeline.track.use' }]);
            expect(TrackTypes.label('usehold')).toEqual([{ translate: 'simplayer.timeline.track.usehold' }]);
            expect(TrackTypes.label('glide')).toEqual([{ translate: 'simplayer.timeline.track.glide' }]);
        });

        it('shows a one-indexed slot for select', () => {
            expect(TrackTypes.label('select', { slot: 3 })).toEqual([{ translate: 'simplayer.timeline.track.select', with: ['4'] }]);
        });

        it('names the move direction', () => {
            expect(TrackTypes.label('move', { direction: 'left' })).toEqual([{ translate: 'simplayer.timeline.track.move.left' }]);
        });

        it('names a cardinal look target', () => {
            expect(TrackTypes.label('look', cardinal('north'))).toEqual([{ translate: 'simplayer.timeline.track.look.north' }]);
        });

        it('rounds location coordinates to one decimal', () => {
            const label = TrackTypes.label('moveto', { target: { kind: 'location', location: { x: 1.26, y: 64, z: -3.04 } } });
            expect(label).toEqual([{ translate: 'simplayer.timeline.track.moveto' }, { text: ' 1.3 64 -3' }]);
        });

        it('shows block coordinates', () => {
            const block = { location: { x: 1, y: 64, z: 2 }, dimension: { id: 'minecraft:overworld' } };
            expect(TrackTypes.label('moveto', { target: { kind: 'block', block } })).toEqual([{ translate: 'simplayer.timeline.track.moveto' }, { text: ' 1 64 2' }]);
        });

        it('shows a rotation', () => {
            expect(TrackTypes.label('look', { target: { kind: 'rotation', rotation: { x: 10, y: 90 } } })).toEqual([{ translate: 'simplayer.timeline.track.look' }, { text: ' 10 90' }]);
        });

        it('uses the entity name tag when present', () => {
            const entity = { id: '1', nameTag: 'Steve', typeId: 'minecraft:player' };
            expect(TrackTypes.label('look', { target: { kind: 'entity', entity } })).toEqual([{ translate: 'simplayer.timeline.track.look' }, { text: ' Steve' }]);
        });

        it('shortens a long entity name tag', () => {
            const entity = { id: '1', nameTag: 'A Very Long Custom Entity Name Tag That Goes On', typeId: 'minecraft:zombie' };
            expect(TrackTypes.label('look', { target: { kind: 'entity', entity } })).toEqual([{ translate: 'simplayer.timeline.track.look' }, { text: ' A Very Long Custom Enti…' }]);
        });

        it('falls back to the entity type without its namespace', () => {
            const entity = { id: '1', nameTag: '', typeId: 'minecraft:cow' };
            expect(TrackTypes.label('look', { target: { kind: 'entity', entity } })).toEqual([{ translate: 'simplayer.timeline.track.look' }, { text: ' cow' }]);
        });
    });
});
