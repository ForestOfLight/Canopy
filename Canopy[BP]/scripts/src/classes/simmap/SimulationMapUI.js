import { CustomForm, ObservableBoolean, ObservableNumber, ObservableString, ObservableUIRawMessage } from '@minecraft/server-ui';
import { DimensionTypes, system } from '@minecraft/server';
import { InfoDisplayRule } from '../../../lib/canopy/Canopy';
import { getColoredDimensionName } from '../../../include/utils';
import { infoCommand } from '../../commands/info';
import { getConfig, setConfig, resolveView, getLoadedChunksMessage, getChunkMapMessage, MAX_CHUNK_DISTANCE } from './SimulationMapView';

export const PREVIEW_REFRESH_TICKS = 20;
const INFO_DISPLAY_RULE = 'simulationMap';

export class SimulationMapUI {
    constructor(player) {
        this.player = player;
    }

    show() {
        const form = new CustomForm(this.player, { translate: 'commands.simmap.ui.title' });
        const inputs = this.#createInputs(getConfig(this.player));
        const summary = new ObservableUIRawMessage({ text: '' });
        const preview = new ObservableUIRawMessage({ text: '' });

        form.label(summary);
        form.divider();
        form.label(preview);
        form.spacer();
        this.#addInputControls(form, inputs);
        const showError = this.#addErrorLabel(form);
        form.button({ translate: 'commands.simmap.ui.send' }, () => this.#sendToInfoDisplay(form, inputs, showError));
        form.button({ translate: 'commands.simmap.ui.print' }, () => this.#printToChat(form, inputs, showError));
        form.closeButton();

        const refresh = () => {
            const config = this.readConfig(inputs);
            summary.setData(this.describe(config));
            preview.setData(config ? this.#previewMessage(config) : { text: '' });
        };
        for (const observable of [inputs.distance, inputs.follow, inputs.dimensionIndex, inputs.x, inputs.z])
            observable.subscribe(refresh);
        refresh();
        const runner = system.runInterval(refresh, PREVIEW_REFRESH_TICKS);
        const stop = () => system.clearRun(runner);
        Promise.resolve(form.show()).then(stop, stop);
        return { form, inputs, summary, preview };
    }

    #createInputs(config) {
        const dimensions = DimensionTypes.getAll().map((dimensionType) => dimensionType.typeId);
        const startDimension = config.isLocked ? config.dimension : this.player.dimension.id;
        const startLocation = config.isLocked ? config.location : this.player.location;
        const follow = new ObservableBoolean(!config.isLocked, { clientWritable: true });
        const fixedVisible = new ObservableBoolean(config.isLocked);
        follow.subscribe((isFollowing) => fixedVisible.setData(!isFollowing));
        return {
            dimensions,
            follow,
            fixedVisible,
            distance: new ObservableNumber(config.distance, { clientWritable: true }),
            dimensionIndex: new ObservableNumber(Math.max(0, dimensions.indexOf(startDimension)), { clientWritable: true }),
            x: new ObservableString(String(Math.floor(startLocation.x)), { clientWritable: true }),
            z: new ObservableString(String(Math.floor(startLocation.z)), { clientWritable: true })
        };
    }

    #addInputControls(form, inputs) {
        const visible = inputs.fixedVisible;
        const dimensionItems = inputs.dimensions.map((id, index) => ({ label: id.replace('minecraft:', ''), value: index }));
        form.slider({ translate: 'commands.simmap.ui.distance' }, inputs.distance, 1, MAX_CHUNK_DISTANCE, { step: 1 });
        form.toggle({ translate: 'commands.simmap.ui.follow' }, inputs.follow);
        form.dropdown({ translate: 'commands.simmap.ui.dimension' }, inputs.dimensionIndex, dimensionItems, { visible });
        form.textField({ translate: 'commands.simmap.ui.x' }, inputs.x, { visible });
        form.textField({ translate: 'commands.simmap.ui.z' }, inputs.z, { visible });
        form.spacer();
        form.button({ translate: 'commands.simmap.ui.usePosition' }, () => this.#useCurrentPosition(inputs), { visible });
        form.divider();
    }

    readConfig(inputs) {
        const distance = Math.min(MAX_CHUNK_DISTANCE, Math.max(1, Math.round(inputs.distance.getData())));
        if (inputs.follow.getData())
            return { isLocked: false, distance };
        const x = parseCoordinate(inputs.x.getData());
        const z = parseCoordinate(inputs.z.getData());
        if (x === void 0 || z === void 0)
            return void 0;
        return { isLocked: true, dimension: inputs.dimensions[inputs.dimensionIndex.getData()], location: { x, z }, distance };
    }

    describe(config) {
        if (!config)
            return { translate: 'commands.simmap.ui.invalidCoordinates' };
        const size = `${config.distance * 2 + 1}x${config.distance * 2 + 1}`;
        if (!config.isLocked)
            return { translate: 'commands.simmap.ui.summary.follow', with: [String(config.distance), size] };
        const { x, z } = config.location;
        return { translate: 'commands.simmap.ui.summary.fixed', with: [`[${x}, ${z}]`, getColoredDimensionName(config.dimension), String(config.distance), size] };
    }

    #previewMessage(config) {
        const { dimension, location, distance } = resolveView(this.player, config);
        return getLoadedChunksMessage(dimension, location, distance);
    }

    #useCurrentPosition(inputs) {
        const { location, dimension } = this.player;
        inputs.x.setData(String(Math.floor(location.x)));
        inputs.z.setData(String(Math.floor(location.z)));
        inputs.dimensionIndex.setData(Math.max(0, inputs.dimensions.indexOf(dimension.id)));
    }

    #sendToInfoDisplay(form, inputs, showError) {
        const config = this.readConfig(inputs);
        if (!config) {
            showError({ translate: 'commands.simmap.ui.invalidCoordinates' });
            return;
        }
        form.close();
        system.run(() => {
            setConfig(this.player, config);
            this.player.sendMessage({ rawtext: [{ translate: 'commands.simmap.ui.sent' }, { text: ' ' }, this.describe(config)] });
            if (!InfoDisplayRule.getValue(this.player, INFO_DISPLAY_RULE))
                infoCommand.handleRuleChange(this.player, INFO_DISPLAY_RULE, true);
        });
    }

    #printToChat(form, inputs, showError) {
        const config = this.readConfig(inputs);
        if (!config) {
            showError({ translate: 'commands.simmap.ui.invalidCoordinates' });
            return;
        }
        form.close();
        system.run(() => {
            const { dimension, location, distance } = resolveView(this.player, config);
            this.player.sendMessage(getChunkMapMessage(dimension, location, distance));
        });
    }

    #addErrorLabel(form) {
        const text = new ObservableUIRawMessage({ text: '' });
        const visible = new ObservableBoolean(false);
        form.label(text, { visible });
        return (message) => {
            text.setData(message);
            visible.setData(true);
        };
    }
}

function parseCoordinate(raw) {
    const trimmed = String(raw).trim();
    if (trimmed.length === 0)
        return void 0;
    const value = Number(trimmed);
    return Number.isFinite(value) ? value : void 0;
}
