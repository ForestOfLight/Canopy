import { REPEATABLE_ACTIONS } from "../RepeatableAction";

export class TrackTypes {
    static #MAX_TARGET_NAME_LENGTH = 24;

    static KINDS = Object.freeze({ EVENT: 'event', HOLD: 'hold' });

    static TYPES = Object.freeze({
        [REPEATABLE_ACTIONS.ATTACK]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.ATTACK),
        [REPEATABLE_ACTIONS.INTERACT]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.INTERACT),
        [REPEATABLE_ACTIONS.USE]: TrackTypes.#trackType(REPEATABLE_ACTIONS.USE, TrackTypes.KINDS.EVENT, 'simplayer.timeline.track.use'),
        usehold: TrackTypes.#timelineHold('usehold'),
        [REPEATABLE_ACTIONS.BUILD]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.BUILD),
        [REPEATABLE_ACTIONS.BREAK]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.BREAK),
        [REPEATABLE_ACTIONS.DROP]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.DROP),
        [REPEATABLE_ACTIONS.DROP_STACK]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.DROP_STACK),
        [REPEATABLE_ACTIONS.DROP_ALL]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.DROP_ALL),
        [REPEATABLE_ACTIONS.JUMP]: TrackTypes.#actionEvent(REPEATABLE_ACTIONS.JUMP),
        sneak: TrackTypes.#timelineHold('sneak', true),
        sprint: TrackTypes.#timelineHold('sprint', true),
        glide: TrackTypes.#timelineHold('glide'),
        select: TrackTypes.#trackType('select', TrackTypes.KINDS.EVENT, 'simplayer.timeline.track.select', { parameterised: true }),
        look: TrackTypes.#trackType('look', TrackTypes.KINDS.EVENT, 'simplayer.timeline.track.look', { parameterised: true }),
        move: TrackTypes.#trackType('move', TrackTypes.KINDS.HOLD, 'simplayer.timeline.track.move', { parameterised: true }),
        moveto: TrackTypes.#trackType('moveto', TrackTypes.KINDS.EVENT, 'simplayer.timeline.track.moveto', { parameterised: true })
    });

    static ORDER = Object.freeze(Object.keys(TrackTypes.TYPES));

    static key(type, params) {
        switch (type) {
            case 'select':
                return `select:${params.slot}`;
            case 'move':
                return `move:${params.direction}`;
            case 'look':
            case 'moveto':
                return `${type}:${TrackTypes.#targetKey(params.target)}`;
            default:
                return type;
        }
    }

    static label(type, params) {
        switch (type) {
            case 'select':
                return [{ translate: TrackTypes.TYPES.select.labelKey, with: [String(params.slot + 1)] }];
            case 'move':
                return [{ translate: `${TrackTypes.TYPES.move.labelKey}.${params.direction}` }];
            case 'look':
            case 'moveto':
                if (params.target.kind === 'cardinal')
                    return [{ translate: `${TrackTypes.TYPES[type].labelKey}.${params.target.direction}` }];
                return [{ translate: TrackTypes.TYPES[type].labelKey }, ...TrackTypes.#targetLabel(params.target)];
            default:
                return [{ translate: TrackTypes.TYPES[type].labelKey }];
        }
    }

    static typeLabel(type) {
        if (TrackTypes.TYPES[type].parameterised)
            return { translate: `simplayer.timeline.addtrack.${type}` };
        return { translate: TrackTypes.TYPES[type].labelKey };
    }

    static #trackType(type, kind, labelKey, { parameterised = false, reassert = false } = {}) {
        return Object.freeze({ type, kind, labelKey, parameterised, reassert });
    }

    static #actionEvent(type) {
        return TrackTypes.#trackType(type, TrackTypes.KINDS.EVENT, `simplayer.action.${type}`);
    }

    static #timelineHold(type, reassert = false) {
        return TrackTypes.#trackType(type, TrackTypes.KINDS.HOLD, `simplayer.timeline.track.${type}`, { reassert });
    }

    static #joinCoordinates(location, separator) {
        return [location.x, location.y, location.z].join(separator);
    }

    static #roundCoordinate(value) {
        return String(Math.round(value * 10) / 10);
    }

    static #targetKey(target) {
        switch (target.kind) {
            case 'cardinal':
                return `cardinal:${target.direction}`;
            case 'rotation':
                return `rotation:${target.rotation.x},${target.rotation.y}`;
            case 'location':
                return `location:${TrackTypes.#joinCoordinates(target.location, ',')}`;
            case 'block':
                return `block:${target.block.dimension.id}:${TrackTypes.#joinCoordinates(target.block.location, ',')}`;
            case 'entity':
                return `entity:${target.entity.id}`;
            default:
                throw new Error(`[Canopy] Unknown track target kind: ${target.kind}`);
        }
    }

    static #shorten(text) {
        const maxLength = TrackTypes.#MAX_TARGET_NAME_LENGTH;
        return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
    }

    static #targetLabel(target) {
        switch (target.kind) {
            case 'rotation':
                return [{ text: ` ${TrackTypes.#roundCoordinate(target.rotation.x)} ${TrackTypes.#roundCoordinate(target.rotation.y)}` }];
            case 'location':
                return [{ text: ` ${[target.location.x, target.location.y, target.location.z].map(TrackTypes.#roundCoordinate).join(' ')}` }];
            case 'block':
                return [{ text: ` ${TrackTypes.#joinCoordinates(target.block.location, ' ')}` }];
            case 'entity':
                return [{ text: ` ${TrackTypes.#shorten(target.entity.nameTag || target.entity.typeId.replace(/^minecraft:/, ''))}` }];
            default:
                throw new Error(`[Canopy] Unknown track target kind: ${target.kind}`);
        }
    }
}
