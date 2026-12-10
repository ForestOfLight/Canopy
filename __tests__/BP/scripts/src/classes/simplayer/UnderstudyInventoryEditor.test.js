import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, ItemStack, Player, world } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { UnderstudyInventoryEditor } from '../../../../../../Canopy[BP]/scripts/src/classes/simplayer/UnderstudyInventoryEditor';
import { VirtualContainerRegistry } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerRegistry';
import Understudies from '../../../../../../Canopy[BP]/scripts/src/classes/simplayer/Understudies';

describe('UnderstudyInventoryEditor', () => {
    let registry;
    let editor;
    let player;
    let understudy;
    let understudyPlayer;

    const interact = (itemTypeId = 'minecraft:arrow', target = understudyPlayer) => {
        const event = { player, target, itemStack: itemTypeId === null ? void 0 : new ItemStack(itemTypeId, 1), cancel: false };
        editor.onInteractWithEntity(event);
        return event;
    };

    beforeEach(() => {
        vi.restoreAllMocks();
        registry = new VirtualContainerRegistry();
        editor = new UnderstudyInventoryEditor(registry);
        player = new Player();
        player.id = 'player-1';
        understudyPlayer = new Player();
        understudyPlayer.id = 'understudy-1';
        understudyPlayer.name = 'Steve';
        const inventory = new Container({ size: 36 });
        understudy = {
            name: 'Steve',
            isConnected: vi.fn(() => true),
            getInventory: vi.fn(() => inventory),
            getEquippable: vi.fn(() => ({ getEquipment: vi.fn(), setEquipment: vi.fn(() => true) }))
        };
        vi.spyOn(Understudies, 'isUnderstudy').mockImplementation(candidate => candidate?.name === 'Steve');
        vi.spyOn(Understudies, 'get').mockImplementation(name => (name === 'Steve' ? understudy : void 0));
    });

    it('opens a 41-slot container titled with the simplayer name', () => {
        const event = interact();
        expect(event.cancel).toBe(true);
        scheduler.advanceTicks(1);
        expect(world.virtualContainerManager.create).toHaveBeenCalledWith({ size: 41, title: 'Steve' });
        expect(registry.ownerOf(player.id)).toBe(UnderstudyInventoryEditor.OWNER);
        expect(editor.sessionCount).toBe(1);
    });

    it('opens with a spyglass too', () => {
        expect(interact('minecraft:spyglass').cancel).toBe(true);
    });

    it('ignores non-understudy players', () => {
        const stranger = new Player();
        stranger.name = 'Alex';
        expect(interact('minecraft:arrow', stranger).cancel).toBe(false);
    });

    it('ignores items that are not tools', () => {
        expect(interact('minecraft:dirt').cancel).toBe(false);
        expect(interact(null).cancel).toBe(false);
    });

    it('does not open when the player already has a peek session', () => {
        registry.open(player, { title: () => 'Chest', isAlive: () => true, resolveView: () => ({ size: 27, getItem: () => void 0, setItem: () => {}, isPlaceholderSlot: () => false }) }, 'peek');
        interact();
        scheduler.advanceTicks(1);
        expect(registry.ownerOf(player.id)).toBe('peek');
        expect(world.virtualContainerManager.create).toHaveBeenCalledTimes(1);
    });

    it('start subscribes once', () => {
        editor.start();
        editor.start();
        expect(world.beforeEvents.playerInteractWithEntity.subscribe).toHaveBeenCalledTimes(1);
    });

    it('reset closes understudy sessions and unsubscribes', () => {
        editor.start();
        interact();
        scheduler.advanceTicks(1);
        const container = world.virtualContainerManager.create.mock.results[0].value;
        editor.reset();
        expect(world.beforeEvents.playerInteractWithEntity.unsubscribe).toHaveBeenCalledTimes(1);
        expect(container.close).toHaveBeenCalledWith(player);
    });
});
