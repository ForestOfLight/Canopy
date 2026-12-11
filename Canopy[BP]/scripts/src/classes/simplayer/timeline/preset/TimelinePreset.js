import { world } from "@minecraft/server";
import { TrackTypes } from "../TrackTypes";
import { InvalidPresetError } from "../../../errors/InvalidPresetError";

export class TimelinePreset {
    get version() {
        throw new Error('version must be implemented');
    }

    encode() {
        throw new Error('encode() must be implemented');
    }

    decode() {
        throw new Error('decode() must be implemented');
    }

    export(timeline) {
        return `${this.version};${this.encode(timeline)}`;
    }

    apply(timeline, body) {
        const { loopLength, tracks } = this.decode(body);
        const resolved = [];
        const dropped = [];
        const keys = new Set();
        for (const spec of tracks) {
            const track = this.#resolveSpec(spec);
            if (track === void 0) {
                dropped.push(spec.source);
                continue;
            }
            const key = TrackTypes.key(track.type, track.params);
            if (keys.has(key))
                throw new InvalidPresetError({ translate: 'simplayer.timeline.preset.error.duplicate', with: [spec.source] });
            keys.add(key);
            resolved.push(track);
        }
        timeline.replace(loopLength, resolved);
        return { dropped };
    }

    #resolveSpec(spec) {
        if (spec.params?.target === void 0)
            return spec;
        const target = this.#resolveTarget(spec.params.target);
        return target && { ...spec, params: { ...spec.params, target } };
    }

    #resolveTarget(target) {
        switch (target.kind) {
            case 'entity': {
                const entity = world.getEntity(target.id);
                return entity && { kind: 'entity', entity };
            }
            case 'block': {
                const block = this.#findBlock(target.dimension, target.location);
                return block && { kind: 'block', block };
            }
            default:
                return target;
        }
    }

    #findBlock(dimensionId, location) {
        try {
            return world.getDimension(dimensionId.includes(':') ? dimensionId : `minecraft:${dimensionId}`).getBlock(location);
        } catch {
            return void 0;
        }
    }
}
