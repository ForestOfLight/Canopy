import { InfoDisplayTextElement } from './InfoDisplayTextElement.js';
import { getConfig, resolveView, getLoadedChunksMessage } from '../../classes/simmap/SimulationMapView.js';

class SimulationMap extends InfoDisplayTextElement {
    static getRuleIdentifier() {
        return 'simulationMap';
    }

    player;

    constructor(player, displayLine) {
        const ruleData = { description: { translate: 'rules.infoDisplay.simulationMap' }, wikiDescription: 'Shows a map of loaded chunks around you or a configured location. Ticking chunks are green; non-ticking chunks are red. Configure it with the `/simmap` form. **Warning:** This rule is performance-intensive.' };
        super(ruleData, displayLine);
        this.player = player;
    }

    getFormattedDataOwnLine() {
        const { dimension, location, distance } = resolveView(this.player, getConfig(this.player));
        return getLoadedChunksMessage(dimension, location, distance);
    }

    getFormattedDataSharedLine() {
        return { text: `§cSimulationMap should always be on its own InfoDisplay line.§r` };
    }
}

export default SimulationMap;
