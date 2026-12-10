import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Player, Dimension, system } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { InfoDisplayRule } from '../../../../../../Canopy[BP]/scripts/lib/canopy/Canopy';

const handleRuleChange = vi.fn();
vi.mock('../../../../../../Canopy[BP]/scripts/src/commands/info', () => ({ infoCommand: { handleRuleChange: (...a) => handleRuleChange(...a) } }));

import { SimulationMapUI, PREVIEW_REFRESH_TICKS } from '../../../../../../Canopy[BP]/scripts/src/classes/simmap/SimulationMapUI.js';
import { getConfig, setConfig } from '../../../../../../Canopy[BP]/scripts/src/classes/simmap/SimulationMapView.js';

const buttonByLabel = (form, key) => form.controls.find((control) => control.type === 'button' && control.label?.translate === key);

describe('SimulationMapUI', () => {
    let player;

    beforeEach(() => {
        vi.clearAllMocks();
        scheduler.reset();
        player = new Player();
        player.dimension = new Dimension('minecraft:overworld');
        player.location = { x: 100.7, y: 64, z: -33.2 };
        vi.spyOn(InfoDisplayRule, 'getValue').mockReturnValue(true);
    });

    it('starts in follow mode with the fixed-location controls hidden', () => {
        const { inputs, summary } = new SimulationMapUI(player).show();
        expect(inputs.follow.getData()).toBe(true);
        expect(inputs.fixedVisible.getData()).toBe(false);
        expect(inputs.x.getData()).toBe('100');
        expect(inputs.z.getData()).toBe('-34');
        expect(summary.getData()).toEqual({ translate: 'commands.simmap.ui.summary.follow', with: ['7', '15x15'] });
    });

    it('prefills a saved locked location', () => {
        setConfig(player, { isLocked: true, dimension: 'minecraft:the_end', location: { x: 5, z: 6 }, distance: 2 });
        const { inputs } = new SimulationMapUI(player).show();
        expect(inputs.follow.getData()).toBe(false);
        expect(inputs.fixedVisible.getData()).toBe(true);
        expect(inputs.dimensions[inputs.dimensionIndex.getData()]).toBe('minecraft:the_end');
        expect([inputs.x.getData(), inputs.z.getData(), inputs.distance.getData()]).toEqual(['5', '6', 2]);
    });

    it('updates the summary and preview as inputs change', () => {
        const { inputs, summary, preview } = new SimulationMapUI(player).show();
        inputs.follow.setData(false);
        expect(inputs.fixedVisible.getData()).toBe(true);
        expect(summary.getData().translate).toBe('commands.simmap.ui.summary.fixed');
        inputs.distance.setData(1);
        expect(preview.getData().text.split('\n')).toHaveLength(3);
        inputs.x.setData('abc');
        expect(summary.getData()).toEqual({ translate: 'commands.simmap.ui.invalidCoordinates' });
        expect(preview.getData()).toEqual({ text: '' });
    });

    it('refreshes the preview on an interval so it tracks chunk loading', () => {
        let loaded = false;
        player.dimension.isChunkLoaded = () => loaded;
        const { inputs, preview } = new SimulationMapUI(player).show();
        inputs.distance.setData(1);
        expect(preview.getData().text).not.toContain('§a');
        expect(system.runInterval).toHaveBeenCalledWith(expect.any(Function), PREVIEW_REFRESH_TICKS);
        loaded = true;
        system.runInterval.mock.calls[0][0]();
        expect(preview.getData().text).not.toContain('§c');
    });

    it('stops refreshing once the form closes', async () => {
        new SimulationMapUI(player).show();
        await Promise.resolve();
        expect(system.clearRun).toHaveBeenCalled();
    });

    it('sends the view to the InfoDisplay and enables the rule if needed', () => {
        InfoDisplayRule.getValue.mockReturnValue(false);
        const { form, inputs } = new SimulationMapUI(player).show();
        inputs.follow.setData(false);
        inputs.x.setData('16');
        inputs.z.setData('-16');
        inputs.distance.setData(4);
        buttonByLabel(form, 'commands.simmap.ui.send').onClick();
        expect(form.close).toHaveBeenCalled();
        scheduler.advanceTicks(1);
        expect(getConfig(player)).toMatchObject({ isLocked: true, dimension: 'minecraft:overworld', location: { x: 16, z: -16 }, distance: 4 });
        expect(handleRuleChange).toHaveBeenCalledWith(player, 'simulationMap', true);
    });

    it('does not touch the rule when it is already enabled', () => {
        const { form } = new SimulationMapUI(player).show();
        buttonByLabel(form, 'commands.simmap.ui.send').onClick();
        scheduler.advanceTicks(1);
        expect(getConfig(player)).toMatchObject({ isLocked: false, distance: 7 });
        expect(handleRuleChange).not.toHaveBeenCalled();
    });

    it('shows an error instead of saving invalid coordinates', () => {
        const { form, inputs } = new SimulationMapUI(player).show();
        inputs.follow.setData(false);
        inputs.z.setData('');
        buttonByLabel(form, 'commands.simmap.ui.send').onClick();
        expect(form.close).not.toHaveBeenCalled();
        const errorLabel = form.controls.find((control) => control.type === 'label' && control.options?.visible);
        expect(errorLabel.options.visible.getData()).toBe(true);
        expect(errorLabel.label.getData()).toEqual({ translate: 'commands.simmap.ui.invalidCoordinates' });
    });

    it('prints the map to chat', () => {
        const sendMessage = vi.spyOn(player, 'sendMessage');
        const { form } = new SimulationMapUI(player).show();
        buttonByLabel(form, 'commands.simmap.ui.print').onClick();
        scheduler.advanceTicks(1);
        expect(sendMessage.mock.calls[0][0].rawtext[0].translate).toBe('commands.simmap.header');
    });

    it('fills the fixed location from the player position', () => {
        const { form, inputs } = new SimulationMapUI(player).show();
        inputs.x.setData('0');
        player.location = { x: -5.5, y: 0, z: 9.9 };
        buttonByLabel(form, 'commands.simmap.ui.usePosition').onClick();
        expect([inputs.x.getData(), inputs.z.getData()]).toEqual(['-6', '9']);
    });
});
