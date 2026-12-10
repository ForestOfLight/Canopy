import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandPermissionLevel, CustomCommandParamType, Container, EntityComponentTypes, GameMode, Player } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { peekCommand, openPeek } from '../../../../../Canopy[BP]/scripts/src/commands/peek';
import { peekManager } from '../../../../../Canopy[BP]/scripts/src/classes/peek/PeekManager';
import { PlayerCommandOrigin } from '../../../../../Canopy[BP]/scripts/lib/canopy/Canopy';

describe('/peek', () => {
    let player;
    let origin;
    let openFor;

    const makeContainerTarget = (typeId = 'minecraft:chest') => {
        const container = new Container({ size: 27 });
        return {
            typeId,
            isValid: true,
            location: { x: 5, y: 64, z: 0 },
            getComponent: vi.fn(componentId => (componentId === EntityComponentTypes.Inventory ? { container } : void 0))
        };
    };

    beforeEach(() => {
        vi.restoreAllMocks();
        player = new Player();
        player.id = 'player-1';
        player.getGameMode.mockReturnValue(GameMode.Creative);
        player.getHeadLocation.mockReturnValue({ x: 0, y: 66, z: 0 });
        player.getBlockFromViewDirection.mockReturnValue(void 0);
        player.getEntitiesFromViewDirection.mockReturnValue([]);
        origin = new PlayerCommandOrigin({ sourceEntity: player });
        openFor = vi.spyOn(peekManager, 'openFor').mockImplementation(() => true);
    });

    it('takes only an optional entity selector', () => {
        const definition = peekCommand.customCommand;
        expect(definition.name).toBe('canopy:peek');
        expect(definition.permissionLevel).toBe(CommandPermissionLevel.Any);
        expect(definition.optionalParameters).toEqual([{ name: 'target', type: CustomCommandParamType.EntitySelector }]);
        expect(definition.contingentRules).toEqual(['allowPeekInventory']);
    });

    it('opens the looked-at container', () => {
        const chest = makeContainerTarget();
        player.getBlockFromViewDirection.mockReturnValue({ block: chest });
        openPeek(origin);
        expect(openFor).not.toHaveBeenCalled();
        scheduler.advanceTicks(1);
        expect(openFor).toHaveBeenCalledWith(player, chest);
    });

    it('opens the first selected entity with a container', () => {
        const otherPlayer = new Player();
        otherPlayer.getComponent.mockImplementation(() => ({ container: new Container({ size: 36 }) }));
        const zombie = { typeId: 'minecraft:zombie', isValid: true, getComponent: () => void 0 };
        const minecart = makeContainerTarget('minecraft:chest_minecart');
        openPeek(origin, [otherPlayer, zombie, minecart]);
        scheduler.advanceTicks(1);
        expect(openFor).toHaveBeenCalledWith(player, minecart);
    });

    it('reports notarget when nothing is found', () => {
        const sendMessage = vi.spyOn(player, 'sendMessage');
        openPeek(origin);
        scheduler.advanceTicks(1);
        expect(sendMessage).toHaveBeenCalledWith({ translate: 'commands.peek.fail.notarget' });
        expect(openFor).not.toHaveBeenCalled();
    });

    it('reports notarget when the selector matches no container', () => {
        const sendMessage = vi.spyOn(player, 'sendMessage');
        openPeek(origin, [{ typeId: 'minecraft:zombie', isValid: true, getComponent: () => void 0 }]);
        expect(sendMessage).toHaveBeenCalledWith({ translate: 'commands.peek.fail.notarget' });
    });

    it('reports notcreative in survival', () => {
        player.getGameMode.mockReturnValue(GameMode.Survival);
        player.getBlockFromViewDirection.mockReturnValue({ block: makeContainerTarget() });
        const sendMessage = vi.spyOn(player, 'sendMessage');
        openPeek(origin);
        scheduler.advanceTicks(1);
        expect(sendMessage).toHaveBeenCalledWith({ translate: 'commands.peek.fail.notcreative' });
        expect(openFor).not.toHaveBeenCalled();
    });
});
