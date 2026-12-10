import { VanillaCommand, PlayerCommandOrigin } from "../../lib/canopy/Canopy";
import { CommandPermissionLevel, CustomCommandParamType } from "@minecraft/server";

const currentQuery = {};

export const peekDisplayCommand = new VanillaCommand({
    name: 'canopy:peekdisplay',
    description: 'commands.peekdisplay',
    optionalParameters: [{ name: 'searchTerm', type: CustomCommandParamType.String }],
    permissionLevel: CommandPermissionLevel.Any,
    allowedSources: [PlayerCommandOrigin],
    contingentRules: ['allowPeekInventory'],
    callback: setPeekDisplayQuery,
    wikiDescription: 'Sets the search term your peekInventory InfoDisplay highlights. Run it without a search term to clear it.'
});

export function setPeekDisplayQuery(origin, searchTerm) {
    const source = origin.getSource();
    const oldQuery = currentQuery[source.name];
    if ([null, void 0].includes(oldQuery) && !searchTerm)
        return void 0;
    if (!searchTerm) {
        currentQuery[source.name] = null;
        source.sendMessage({ translate: 'commands.peek.query.cleared' });
        return void 0;
    }
    currentQuery[source.name] = searchTerm;
    source.sendMessage({ translate: 'commands.peek.query.set', with: [searchTerm] });
    return void 0;
}

export { currentQuery };
