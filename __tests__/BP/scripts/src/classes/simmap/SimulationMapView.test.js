import { describe, it, expect, beforeEach } from 'vitest';
import { Player, Dimension, world } from '@minecraft/server';
import { getConfig, setConfig, resolveView, getLoadedChunksMessage, getChunkMapMessage, DEFAULT_CHUNK_DISTANCE } from '../../../../../../Canopy[BP]/scripts/src/classes/simmap/SimulationMapView.js';

describe('SimulationMapView', () => {
    let player;

    beforeEach(() => {
        player = new Player();
        player.dimension = new Dimension('minecraft:nether');
        player.location = { x: 40, y: 64, z: -20 };
    });

    it('defaults to following the player', () => {
        expect(getConfig(player)).toEqual({ isLocked: false, dimension: 'minecraft:nether', location: { x: 0, z: 0 }, distance: DEFAULT_CHUNK_DISTANCE });
    });

    it('round-trips a saved config and fills in missing fields', () => {
        setConfig(player, { isLocked: false, distance: 3 });
        expect(getConfig(player)).toEqual({ isLocked: false, dimension: 'minecraft:nether', location: { x: 0, z: 0 }, distance: 3 });
    });

    it('resolves a following view to the player position', () => {
        const view = resolveView(player, { isLocked: false, distance: 4 });
        expect(view).toEqual({ dimension: player.dimension, location: player.location, distance: 4 });
    });

    it('resolves a locked view to the configured dimension and location', () => {
        const view = resolveView(player, { isLocked: true, dimension: 'minecraft:the_end', location: { x: 1, z: 2 }, distance: 5 });
        expect(view.dimension).toBe(world.getDimension('minecraft:the_end'));
        expect(view.location).toEqual({ x: 1, z: 2 });
        expect(view.distance).toBe(5);
    });

    it('draws loaded chunks green and unloaded chunks red', () => {
        const dimension = new Dimension();
        dimension.isChunkLoaded = ({ x, z }) => x === 0 && z === 0;
        expect(getLoadedChunksMessage(dimension, { x: 5, z: 5 }, 1)).toEqual({ text: [
            '§7[§c▒§c▒§c▒§7]',
            '§7[§c▒§a▒§c▒§7]',
            '§7[§c▒§c▒§c▒§7]'
        ].join('\n') });
    });

    it('adds a header with the chunk center and loaded count for chat', () => {
        const dimension = new Dimension();
        dimension.isChunkLoaded = ({ x }) => x < 0;
        const message = getChunkMapMessage(dimension, { x: -1, z: 17 }, 1);
        expect(message.rawtext[0]).toEqual({ translate: 'commands.simmap.header', with: [expect.any(String), '[-1, 1]'] });
        expect(message.rawtext[1]).toEqual({ text: ' §7(r1): §a6\n\n' });
        expect(message.rawtext[2].text.split('\n')).toHaveLength(3);
    });
});
