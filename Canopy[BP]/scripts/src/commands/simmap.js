import { VanillaCommand, PlayerCommandOrigin } from "../../lib/canopy/Canopy";
import { CommandPermissionLevel, CustomCommandStatus, system } from "@minecraft/server";
import { SimulationMapUI } from "../classes/simmap/SimulationMapUI";

export const simmapCommand = new VanillaCommand({
    name: 'canopy:simmap',
    description: 'commands.simmap',
    permissionLevel: CommandPermissionLevel.Any,
    allowedSources: [PlayerCommandOrigin],
    callback: openSimulationMapForm,
    wikiDescription: 'Opens a form to set up a map of loaded chunks: its radius, and whether it follows you or stays on a fixed dimension and x/z. '
        + 'The form shows a live preview of the map. From there, send the map to your simulationMap InfoDisplay (enabling it if needed) or print it to chat.'
});

export function openSimulationMapForm(origin) {
    const player = origin.getSource();
    system.run(() => new SimulationMapUI(player).show());
    return { status: CustomCommandStatus.Success };
}
