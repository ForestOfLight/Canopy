import { PresetV1 } from "./PresetV1";
import { InvalidPresetError } from "../../../errors/InvalidPresetError";

export class TimelinePresets {
    static #PRESETS = Object.freeze([new PresetV1()]);

    static LATEST = TimelinePresets.#PRESETS.at(-1);

    static export(timeline) {
        return TimelinePresets.LATEST.export(timeline);
    }

    static apply(timeline, text) {
        const trimmed = text.trim();
        const separator = trimmed.indexOf(';');
        const version = separator === -1 ? trimmed : trimmed.slice(0, separator);
        const preset = TimelinePresets.#PRESETS.find(candidate => candidate.version === version);
        if (preset === void 0)
            throw new InvalidPresetError({ translate: 'simplayer.timeline.preset.error.version', with: [version] });
        return preset.apply(timeline, separator === -1 ? '' : trimmed.slice(separator + 1));
    }
}
