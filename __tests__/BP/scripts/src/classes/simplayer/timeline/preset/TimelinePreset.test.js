import { describe, it, expect } from 'vitest';
import { TimelinePreset } from '../../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/timeline/preset/TimelinePreset';
import { PresetV1 } from '../../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/timeline/preset/PresetV1';
import { TimelinePresets } from '../../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/timeline/preset/TimelinePresets';
import { Timeline } from '../../../../../../../../Canopy[BP]/scripts/src/classes/simplayer/timeline/Timeline';

describe('TimelinePreset', () => {
    it('requires subclasses to name a version and implement the codec', () => {
        const preset = new TimelinePreset();
        expect(() => preset.version).toThrow('version must be implemented');
        expect(() => preset.encode(new Timeline())).toThrow('encode() must be implemented');
        expect(() => preset.decode('20')).toThrow('decode() must be implemented');
    });

    it('is the base of every registered preset', () => {
        expect(new PresetV1()).toBeInstanceOf(TimelinePreset);
        expect(TimelinePresets.LATEST).toBeInstanceOf(TimelinePreset);
    });

    it('prefixes exports with the preset version', () => {
        const preset = new PresetV1();
        expect(preset.version).toBe('v1');
        expect(preset.export(new Timeline())).toBe('v1;20');
    });

    it('applies a decoded body to the timeline', () => {
        const timeline = new Timeline();
        expect(new PresetV1().apply(timeline, '40;jump:0')).toEqual({ dropped: [] });
        expect(timeline.loopLength).toBe(40);
        expect(timeline.tracks.map(track => track.key)).toEqual(['jump']);
    });
});
