import { VanillaCommand, PlayerCommandOrigin } from "../../lib/canopy/Canopy";
import { playerSit } from "../rules/playerSit";
import { CommandPermissionLevel, CustomCommandStatus, EntityComponentTypes, system } from "@minecraft/server";

new VanillaCommand({
    name: 'canopy:sit',
    description: 'commands.sit',
    permissionLevel: CommandPermissionLevel.Any,
    allowedSources: [PlayerCommandOrigin],
    callback: sitCommand,
    contingentRules: ['playerSit']
});

function sitCommand(origin) {
    const player = origin.getSource();
    if (player.isPassengerOfBlock || player.getComponent(EntityComponentTypes.Riding)?.entityRidingOn)
        return { status: CustomCommandStatus.Failure, message: 'commands.sit.busy' };
    system.run(() => playerSit.sit(player));
}