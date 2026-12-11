import { TimelinePreset } from "./TimelinePreset";
import { Timeline } from "../Timeline";
import { Track } from "../Track";
import { TrackTypes } from "../TrackTypes";
import { Targeting } from "../../Targeting";
import Understudy from "../../Understudy";
import { HotbarView } from "../../../HotbarView";
import { InvalidPresetError } from "../../../errors/InvalidPresetError";

export class PresetV1 extends TimelinePreset {
    static #WHOLE_NUMBER = /^\d+$/;
    static #INTEGER = /^-?\d+$/;
    static #DECIMAL = /^-?\d+(\.\d+)?$/;
    static #DIMENSION = /^([A-Za-z0-9_.-]+:)?[A-Za-z0-9_.-]+$/;

    get version() {
        return 'v1';
    }

    encode(timeline) {
        const tracks = timeline.tracks.filter(track => track.loops).map(track => this.#encodeTrack(track));
        return [String(timeline.loopLength), ...tracks].join(';');
    }

    decode(body) {
        const [loopLengthText, ...segments] = body.split(';');
        const loopLength = this.#parseLoopLength(loopLengthText);
        const tracks = segments.filter(segment => segment !== '').map(segment => this.#parseTrack(segment, loopLength));
        return { loopLength, tracks };
    }

    #formatDecimal(value) {
        return String(Math.round(value * 1000) / 1000);
    }

    #formatTicks(offsets) {
        const runs = [];
        for (const offset of offsets) {
            const last = runs.at(-1);
            if (last !== void 0 && last[1] === offset - 1)
                last[1] = offset;
            else
                runs.push([offset, offset]);
        }
        return runs.map(([start, end]) => (start === end ? String(start) : `${start}-${end}`)).join(',');
    }

    #encodeTarget(target) {
        switch (target.kind) {
            case 'cardinal':
                return target.direction;
            case 'rotation':
                return `rot/${[target.rotation.x, target.rotation.y].map(value => this.#formatDecimal(value)).join(',')}`;
            case 'location':
                return `pos/${[target.location.x, target.location.y, target.location.z].map(value => this.#formatDecimal(value)).join(',')}`;
            case 'block': {
                const { x, y, z } = target.block.location;
                return `block/${target.block.dimension.id.replace(/^minecraft:/, '')}/${x},${y},${z}`;
            }
            case 'entity':
                return `entity/${target.entity.id}`;
            default:
                throw new Error(`[Canopy] Unknown track target kind: ${target.kind}`);
        }
    }

    #encodePath(track) {
        switch (track.type) {
            case 'select':
                return `select/${track.params.slot + 1}`;
            case 'move':
                return `move/${track.params.direction}`;
            case 'look':
            case 'moveto':
                return `${track.type}/${this.#encodeTarget(track.params.target)}`;
            default:
                return track.type;
        }
    }

    #encodeTrack(track) {
        const length = track.length === Track.SHARED ? '' : `@${track.length}`;
        return `${this.#encodePath(track)}${length}:${this.#formatTicks(track.activeOffsets())}`;
    }

    #parseLoopLength(text) {
        const length = PresetV1.#WHOLE_NUMBER.test(text) ? Number(text) : NaN;
        if (!Timeline.isValidLoopLength(length))
            throw new InvalidPresetError({ translate: 'simplayer.timeline.preset.error.looplength' });
        return length;
    }

    #parseNumbers(text, count, pattern) {
        const parts = text.split(',');
        if (parts.length !== count || !parts.every(part => pattern.test(part)))
            return void 0;
        return parts.map(Number);
    }

    #parseTarget(type, args) {
        const [kind, ...rest] = args;
        if (type === 'look' && rest.length === 0 && Targeting.CARDINAL_DIRECTIONS.includes(kind))
            return { kind: 'cardinal', direction: kind };
        if (type === 'look' && kind === 'rot' && rest.length === 1) {
            const numbers = this.#parseNumbers(rest[0], 2, PresetV1.#DECIMAL);
            return numbers && { kind: 'rotation', rotation: { x: numbers[0], y: numbers[1] } };
        }
        if (kind === 'pos' && rest.length === 1) {
            const numbers = this.#parseNumbers(rest[0], 3, PresetV1.#DECIMAL);
            return numbers && { kind: 'location', location: { x: numbers[0], y: numbers[1], z: numbers[2] } };
        }
        if (type === 'moveto' && kind === 'block' && rest.length === 2 && PresetV1.#DIMENSION.test(rest[0])) {
            const numbers = this.#parseNumbers(rest[1], 3, PresetV1.#INTEGER);
            return numbers && { kind: 'block', dimension: rest[0], location: { x: numbers[0], y: numbers[1], z: numbers[2] } };
        }
        if (kind === 'entity' && rest.length === 1 && PresetV1.#INTEGER.test(rest[0]))
            return { kind: 'entity', id: rest[0] };
        return void 0;
    }

    #parseParams(type, args) {
        if (!Object.hasOwn(TrackTypes.TYPES, type))
            return { valid: false };
        switch (type) {
            case 'select': {
                const slot = args.length === 1 && PresetV1.#WHOLE_NUMBER.test(args[0]) ? Number(args[0]) : NaN;
                return { valid: slot >= 1 && slot <= HotbarView.HOTBAR_SLOT_COUNT, params: { slot: slot - 1 } };
            }
            case 'move':
                return { valid: args.length === 1 && Object.hasOwn(Understudy.RELATIVE_DIRECTIONS, args[0]), params: { direction: args[0] } };
            case 'look':
            case 'moveto': {
                const target = this.#parseTarget(type, args);
                return { valid: target !== void 0, params: { target } };
            }
            default:
                return { valid: args.length === 0, params: void 0 };
        }
    }

    #parseOwnLength(text) {
        const length = PresetV1.#WHOLE_NUMBER.test(text) ? Number(text) : NaN;
        return Number.isSafeInteger(length) && length >= 1 ? length : void 0;
    }

    #parseRanges(text) {
        if (text === '')
            return [];
        const ranges = [];
        for (const part of text.split(',')) {
            const bounds = part.split('-');
            if (bounds.length > 2 || !bounds.every(bound => PresetV1.#WHOLE_NUMBER.test(bound)))
                return void 0;
            const [start, end = start] = bounds.map(Number);
            if (start > end)
                return void 0;
            ranges.push([start, end]);
        }
        return ranges;
    }

    #expandRanges(ranges) {
        const ticks = new Set();
        for (const [start, end] of ranges) {
            for (let tick = start; tick <= end; tick++)
                ticks.add(tick);
        }
        return [...ticks].sort((a, b) => a - b);
    }

    #parseTrack(source, loopLength) {
        const unreadable = new InvalidPresetError({ translate: 'simplayer.timeline.preset.error.track', with: [source] });
        const colon = source.lastIndexOf(':');
        if (colon === -1)
            throw unreadable;
        const [path, lengthText, ...extra] = source.slice(0, colon).split('@');
        if (extra.length > 0)
            throw unreadable;
        const [type, ...args] = path.split('/');
        const { valid, params } = this.#parseParams(type, args);
        const ranges = this.#parseRanges(source.slice(colon + 1));
        const length = lengthText === void 0 ? Track.SHARED : this.#parseOwnLength(lengthText);
        if (!valid || ranges === void 0 || length === void 0)
            throw unreadable;
        const tickLimit = Math.min(length ?? loopLength, Timeline.MAX_LOOP_LENGTH);
        if (ranges.some(([, end]) => end >= tickLimit))
            throw new InvalidPresetError({ translate: 'simplayer.timeline.preset.error.tick', with: [source] });
        return { source, type, params, length, ticks: this.#expandRanges(ranges) };
    }
}
