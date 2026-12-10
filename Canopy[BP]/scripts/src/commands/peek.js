import { VanillaCommand, PlayerCommandOrigin } from "../../lib/canopy/Canopy";
import { PeekManager, peekManager } from "../classes/peek/PeekManager";
import { PeekTarget } from "../classes/peek/PeekTarget";
import { CommandPermissionLevel, CustomCommandParamType, system } from "@minecraft/server";

export const peekCommand = new VanillaCommand({
    name: 'canopy:peek',
    description: 'commands.peek',
    optionalParameters: [{ name: 'target', type: CustomCommandParamType.EntitySelector }],
    permissionLevel: CommandPermissionLevel.Any,
    allowedSources: [PlayerCommandOrigin],
    contingentRules: ['allowPeekInventory'],
    callback: openPeek,
    wikiDescription: `Opens a mirrored container for the block or entity you are looking at, up to ${PeekManager.RANGE} blocks away, or for the entity you select. `
        + `Changes you make are written back to the real container. Requires creative mode.`
});

export function openPeek(origin, selectedEntities) {
    const player = origin.getSource();
    if (!PeekManager.canPeek(player)) {
        player.sendMessage({ translate: 'commands.peek.fail.notcreative' });
        return void 0;
    }
    const target = selectedEntities === void 0
        ? PeekManager.findTarget(player)
        : selectedEntities.find(isPeekableEntity);
    if (target === void 0) {
        player.sendMessage({ translate: 'commands.peek.fail.notarget' });
        return void 0;
    }
    system.run(() => peekManager.openFor(player, target));
    return void 0;
}

function isPeekableEntity(entity) {
    return entity?.typeId !== 'minecraft:player' && PeekTarget.containerOf(entity) !== void 0;
}
