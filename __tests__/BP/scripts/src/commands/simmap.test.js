import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandPermissionLevel, CustomCommandStatus, Player } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { PlayerCommandOrigin } from '../../../../../Canopy[BP]/scripts/lib/canopy/Canopy';

const uiConstructor = vi.fn();
const show = vi.fn();
vi.mock('../../../../../Canopy[BP]/scripts/src/classes/simmap/SimulationMapUI', () => ({
    SimulationMapUI: class {
        constructor(player) { uiConstructor(player); }
        show(...a) { return show(...a); }
    }
}));

import { simmapCommand, openSimulationMapForm } from '../../../../../Canopy[BP]/scripts/src/commands/simmap';

describe('/simmap', () => {
    let player;
    let origin;

    beforeEach(() => {
        vi.clearAllMocks();
        scheduler.reset();
        player = new Player();
        origin = new PlayerCommandOrigin({ sourceType: 'Entity', sourceEntity: player });
    });

    it('takes no parameters', () => {
        const definition = simmapCommand.customCommand;
        expect(definition.name).toBe('canopy:simmap');
        expect(definition.description).toBe('commands.simmap');
        expect(definition.permissionLevel).toBe(CommandPermissionLevel.Any);
        expect(definition.optionalParameters).toBeUndefined();
        expect(definition.mandatoryParameters).toBeUndefined();
    });

    it('opens the form for the player', () => {
        expect(openSimulationMapForm(origin)).toEqual({ status: CustomCommandStatus.Success });
        scheduler.advanceTicks(1);
        expect(uiConstructor).toHaveBeenCalledWith(player);
        expect(show).toHaveBeenCalled();
    });
});
