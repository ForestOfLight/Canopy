import { world } from '@minecraft/server';
import { getColoredDimensionName } from '../../../include/utils';

export const DEFAULT_CHUNK_DISTANCE = 7;
export const MAX_CHUNK_DISTANCE = 30;
const PROPERTY_KEY = 'simulationMapConfig';

export function getConfig(player) {
    const defaults = {
        isLocked: false,
        dimension: player.dimension.id,
        location: { x: 0, z: 0 },
        distance: DEFAULT_CHUNK_DISTANCE
    };
    const stored = player.getDynamicProperty(PROPERTY_KEY);
    if (!stored)
        return defaults;
    return { ...defaults, ...JSON.parse(stored) };
}

export function setConfig(player, config) {
    player.setDynamicProperty(PROPERTY_KEY, JSON.stringify(config));
}

export function resolveView(player, config) {
    if (config.isLocked)
        return { dimension: world.getDimension(config.dimension), location: config.location, distance: config.distance };
    return { dimension: player.dimension, location: player.location, distance: config.distance };
}

export function getLoadedChunksMessage(dimension, location, distance) {
    const center = coordsToChunkLocation(location);
    return formatVisualChunkMap(getLoadedChunkSet(dimension, center, distance), center, distance);
}

export function getChunkMapMessage(dimension, location, distance) {
    const center = coordsToChunkLocation(location);
    const loadedChunks = getLoadedChunkSet(dimension, center, distance);
    return { rawtext: [
        { translate: 'commands.simmap.header', with: [getColoredDimensionName(dimension.id), `[${center.x}, ${center.z}]`] },
        { text: ` §7(r${distance}): §a${loadedChunks.size}\n\n` },
        formatVisualChunkMap(loadedChunks, center, distance)
    ] };
}

function coordsToChunkLocation(location) {
    return { x: Math.floor(location.x / 16), z: Math.floor(location.z / 16) };
}

function getLoadedChunkSet(dimension, center, distance) {
    const loaded = new Set();
    for (let x = center.x - distance; x <= center.x + distance; x++) {
        for (let z = center.z - distance; z <= center.z + distance; z++) {
            if (dimension.isChunkLoaded({ x: x * 16, y: 100, z: z * 16 }))
                loaded.add(`${x},${z}`);
        }
    }
    return loaded;
}

function formatVisualChunkMap(loadedSet, center, distance) {
    const rows = [];
    for (let x = center.x - distance; x <= center.x + distance; x++) {
        let row = '§7[';
        for (let z = center.z - distance; z <= center.z + distance; z++)
            row += loadedSet.has(`${x},${z}`) ? '§a▒' : '§c▒';
        rows.push(row + '§7]');
    }
    return { text: rows.join('\n') };
}
