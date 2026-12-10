import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, EntityComponentTypes, GameMode, ItemStack, Player, world } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { PeekManager } from '../../../../../../Canopy[BP]/scripts/src/classes/peek/PeekManager';
import { VirtualContainerRegistry } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerRegistry';

describe('PeekManager', () => {
    let registry;
    let manager;
    let player;

    const makeContainerTarget = ({ typeId = 'minecraft:chest', size = 27, location = { x: 10, y: 64, z: 10 } } = {}) => {
        const container = new Container({ size });
        return {
            typeId,
            isValid: true,
            localizationKey: 'tile.chest.name',
            location,
            getComponent: vi.fn(componentId => {
                if (componentId === EntityComponentTypes.Inventory)
                    return { container };
                return void 0;
            })
        };
    };

    const lookAtBlock = block => {
        player.getBlockFromViewDirection.mockReturnValue(block === void 0 ? void 0 : { block });
        player.getEntitiesFromViewDirection.mockReturnValue([]);
    };

    const lookAtEntity = entity => {
        player.getBlockFromViewDirection.mockReturnValue(void 0);
        player.getEntitiesFromViewDirection.mockReturnValue([{ entity }]);
    };

    const spyglass = () => new ItemStack('minecraft:spyglass', 1);

    beforeEach(() => {
        registry = new VirtualContainerRegistry();
        manager = new PeekManager(registry);
        player = new Player();
        player.id = 'player-1';
        player.getGameMode.mockReturnValue(GameMode.Creative);
        player.getHeadLocation.mockReturnValue({ x: 0, y: 66, z: 0 });
        lookAtBlock(void 0);
    });

    describe('itemUse', () => {
        it('opens a far container', () => {
            lookAtBlock(makeContainerTarget({ location: { x: 90, y: 64, z: 0 } }));
            const event = { source: player, itemStack: spyglass(), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(true);
            scheduler.advanceTicks(1);
            expect(registry.get(player.id)).toBeDefined();
            expect(registry.ownerOf(player.id)).toBe(PeekManager.OWNER);
            expect(world.virtualContainerManager.create).toHaveBeenCalledWith({ size: 27, title: 'tile.chest.name' });
        });

        it('raycasts the peek range', () => {
            lookAtBlock(makeContainerTarget());
            manager.onItemUse({ source: player, itemStack: spyglass(), cancel: false });
            expect(PeekManager.RANGE).toBe(96);
            expect(player.getBlockFromViewDirection).toHaveBeenCalledWith(expect.objectContaining({ maxDistance: 96 }));
        });

        it('does not cancel itemUse without a target', () => {
            const event = { source: player, itemStack: spyglass(), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(false);
            scheduler.advanceTicks(1);
            expect(registry.sessionCount).toBe(0);
        });

        it('does not cancel when the looked-at block has no container', () => {
            lookAtBlock({ typeId: 'minecraft:stone', isValid: true, location: { x: 1, y: 1, z: 1 }, getComponent: () => void 0 });
            const event = { source: player, itemStack: spyglass(), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(false);
        });

        it('ignores non-creative players', () => {
            player.getGameMode.mockReturnValue(GameMode.Survival);
            lookAtBlock(makeContainerTarget());
            const event = { source: player, itemStack: spyglass(), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(false);
        });

        it('ignores items other than the spyglass', () => {
            lookAtBlock(makeContainerTarget());
            const event = { source: player, itemStack: new ItemStack('minecraft:stick', 1), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(false);
        });

        it('never targets players', () => {
            const otherPlayer = new Player();
            otherPlayer.location = { x: 2, y: 64, z: 0 };
            otherPlayer.getComponent.mockImplementation(() => ({ container: new Container({ size: 36 }) }));
            lookAtEntity(otherPlayer);
            const event = { source: player, itemStack: spyglass(), cancel: false };
            manager.onItemUse(event);
            expect(event.cancel).toBe(false);
        });
    });

    describe('playerInteractWithBlock', () => {
        it('opens an in-reach block', () => {
            const event = { player, block: makeContainerTarget({ size: 5, typeId: 'minecraft:hopper' }), itemStack: spyglass(), isFirstEvent: true, cancel: false };
            manager.onInteractWithBlock(event);
            expect(event.cancel).toBe(true);
            scheduler.advanceTicks(1);
            expect(world.virtualContainerManager.create).toHaveBeenCalledWith(expect.objectContaining({ size: 5 }));
        });

        it('ignores repeat interact events', () => {
            const event = { player, block: makeContainerTarget(), itemStack: spyglass(), isFirstEvent: false, cancel: false };
            manager.onInteractWithBlock(event);
            expect(event.cancel).toBe(false);
        });

        it('ignores blocks without a container', () => {
            const event = { player, block: { typeId: 'minecraft:stone', isValid: true, getComponent: () => void 0 }, itemStack: spyglass(), isFirstEvent: true, cancel: false };
            manager.onInteractWithBlock(event);
            expect(event.cancel).toBe(false);
        });
    });

    describe('playerInteractWithEntity', () => {
        it('opens an entity container', () => {
            const minecart = makeContainerTarget({ typeId: 'minecraft:chest_minecart' });
            const event = { player, target: minecart, itemStack: spyglass(), cancel: false };
            manager.onInteractWithEntity(event);
            expect(event.cancel).toBe(true);
            scheduler.advanceTicks(1);
            expect(registry.get(player.id)?.target.resolveView().size).toBe(27);
        });

        it('ignores players', () => {
            const otherPlayer = new Player();
            otherPlayer.getComponent.mockImplementation(() => ({ container: new Container({ size: 36 }) }));
            const event = { player, target: otherPlayer, itemStack: spyglass(), cancel: false };
            manager.onInteractWithEntity(event);
            expect(event.cancel).toBe(false);
        });
    });

    it('opens once when two triggers fire in one tick', () => {
        const chest = makeContainerTarget({ location: { x: 2, y: 66, z: 0 } });
        lookAtBlock(chest);
        manager.onItemUse({ source: player, itemStack: spyglass(), cancel: false });
        manager.onInteractWithBlock({ player, block: chest, itemStack: spyglass(), isFirstEvent: true, cancel: false });
        scheduler.advanceTicks(1);
        expect(world.virtualContainerManager.create).toHaveBeenCalledTimes(1);
        expect(registry.sessionCount).toBe(1);
    });

    it('start subscribes to the interaction before-events', () => {
        manager.start();
        expect(world.beforeEvents.itemUse.subscribe).toHaveBeenCalledTimes(1);
        expect(world.beforeEvents.playerInteractWithBlock.subscribe).toHaveBeenCalledTimes(1);
        expect(world.beforeEvents.playerInteractWithEntity.subscribe).toHaveBeenCalledTimes(1);
        manager.start();
        expect(world.beforeEvents.itemUse.subscribe).toHaveBeenCalledTimes(1);
    });

    it('stop closes peek sessions and unsubscribes', () => {
        manager.start();
        manager.openFor(player, makeContainerTarget());
        const container = world.virtualContainerManager.create.mock.results[0].value;
        const closeAll = vi.spyOn(registry, 'closeAll');
        manager.stop();
        expect(closeAll).toHaveBeenCalledWith(PeekManager.OWNER);
        expect(container.close).toHaveBeenCalledWith(player);
        expect(world.beforeEvents.itemUse.unsubscribe).toHaveBeenCalledTimes(1);
        expect(world.beforeEvents.playerInteractWithBlock.unsubscribe).toHaveBeenCalledTimes(1);
        expect(world.beforeEvents.playerInteractWithEntity.unsubscribe).toHaveBeenCalledTimes(1);
    });

    it('canPeek is false when reading the game mode throws', () => {
        player.getGameMode.mockImplementation(() => { throw new Error('invalid'); });
        expect(PeekManager.canPeek(player)).toBe(false);
    });
});
