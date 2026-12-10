import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandPermissionLevel, CustomCommandParamType, Player } from '@minecraft/server';
import { peekDisplayCommand, setPeekDisplayQuery, currentQuery } from '../../../../../Canopy[BP]/scripts/src/commands/peekdisplay';
import { PlayerCommandOrigin } from '../../../../../Canopy[BP]/scripts/lib/canopy/Canopy';

describe('/peekdisplay', () => {
    let player;
    let origin;

    beforeEach(() => {
        player = new Player();
        player.name = `player-${Math.random()}`;
        origin = new PlayerCommandOrigin({ sourceEntity: player });
    });

    it('takes an optional search term', () => {
        const definition = peekDisplayCommand.customCommand;
        expect(definition.name).toBe('canopy:peekdisplay');
        expect(definition.description).toBe('commands.peekdisplay');
        expect(definition.permissionLevel).toBe(CommandPermissionLevel.Any);
        expect(definition.optionalParameters).toEqual([{ name: 'searchTerm', type: CustomCommandParamType.String }]);
        expect(definition.contingentRules).toEqual(['allowPeekInventory']);
    });

    it('sets the search term', () => {
        const sendMessage = vi.spyOn(player, 'sendMessage');
        setPeekDisplayQuery(origin, 'diamond');
        expect(currentQuery[player.name]).toBe('diamond');
        expect(sendMessage).toHaveBeenCalledWith({ translate: 'commands.peek.query.set', with: ['diamond'] });
    });

    it('clears the search term when run bare', () => {
        setPeekDisplayQuery(origin, 'diamond');
        const sendMessage = vi.spyOn(player, 'sendMessage');
        setPeekDisplayQuery(origin);
        expect(currentQuery[player.name]).toBeNull();
        expect(sendMessage).toHaveBeenCalledWith({ translate: 'commands.peek.query.cleared' });
    });

    it('does nothing when run bare with no term set', () => {
        const sendMessage = vi.spyOn(player, 'sendMessage');
        setPeekDisplayQuery(origin);
        expect(currentQuery[player.name]).toBeUndefined();
        expect(sendMessage).not.toHaveBeenCalled();
    });
});
