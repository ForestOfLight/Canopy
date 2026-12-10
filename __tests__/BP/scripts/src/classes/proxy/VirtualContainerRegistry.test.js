import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container, ItemStack, Player, VirtualContainer, VirtualContainerCloseReason, VirtualContainerOpenError, VirtualContainerOpenErrorReason, world } from '@minecraft/server';
import { scheduler } from '@forestoflight/minecraft-vitest-mocks';
import { VirtualContainerRegistry } from '../../../../../../Canopy[BP]/scripts/src/classes/proxy/VirtualContainerRegistry';

describe('VirtualContainerRegistry', () => {
    let registry;
    let player;

    const makeTarget = ({ size = 27, title = 'Chest' } = {}) => {
        const container = new Container({ size });
        const view = {
            size,
            getItem: slot => container.getItem(slot),
            setItem: (slot, itemStack) => container.setItem(slot, itemStack),
            isPlaceholderSlot: () => false
        };
        return {
            container,
            title: () => title,
            isAlive: vi.fn(() => true),
            resolveView: vi.fn(() => view)
        };
    };

    const makePlayer = id => {
        const newPlayer = new Player();
        newPlayer.id = id;
        return newPlayer;
    };

    const lastCreated = () => world.virtualContainerManager.create.mock.results.at(-1).value;

    beforeEach(() => {
        registry = new VirtualContainerRegistry();
        player = makePlayer('player-1');
    });

    it('opens a container sized and titled from the target', () => {
        const opened = registry.open(player, makeTarget({ size: 41, title: 'Steve' }), 'understudy');
        expect(opened).toBe(true);
        expect(world.virtualContainerManager.create).toHaveBeenCalledWith({ size: 41, title: 'Steve' });
        expect(lastCreated().open).toHaveBeenCalledWith(player);
        expect(registry.get(player.id)).toBeDefined();
        expect(registry.ownerOf(player.id)).toBe('understudy');
        expect(registry.isTicking).toBe(true);
    });

    it('mirrors the target before opening', () => {
        const target = makeTarget();
        target.container.setItem(0, new ItemStack('minecraft:dirt', 4));
        registry.open(player, target, 'peek');
        expect(lastCreated().getItem(0)?.amount).toBe(4);
    });

    it('refuses a second session for the same player', () => {
        registry.open(player, makeTarget(), 'peek');
        expect(registry.open(player, makeTarget(), 'peek')).toBe(false);
        expect(world.virtualContainerManager.create).toHaveBeenCalledTimes(1);
    });

    it('returns false and keeps nothing when open throws', () => {
        world.virtualContainerManager.create.mockImplementationOnce(({ size, title }) => {
            const container = new VirtualContainer({ size, title });
            container.open.mockImplementation(() => {
                throw new VirtualContainerOpenError(VirtualContainerOpenErrorReason.ContainerScreenOpen);
            });
            return container;
        });
        expect(registry.open(player, makeTarget(), 'peek')).toBe(false);
        expect(registry.sessionCount).toBe(0);
        expect(registry.isTicking).toBe(false);
    });

    it('returns false when the target has no view', () => {
        const target = makeTarget();
        target.resolveView.mockReturnValue(void 0);
        expect(registry.open(player, target, 'peek')).toBe(false);
        expect(world.virtualContainerManager.create).not.toHaveBeenCalled();
    });

    it('routes item changes to the owning session', () => {
        const target = makeTarget();
        registry.open(player, target, 'peek');
        const dirt = new ItemStack('minecraft:dirt', 1);
        registry.onItemChange({ container: lastCreated(), player, slot: 0, itemStack: dirt });
        expect(target.container.getItem(0)?.typeId).toBe('minecraft:dirt');
        const stranger = new Player();
        stranger.id = 'player-9';
        expect(() => registry.onItemChange({ container: new VirtualContainer(), player: stranger, slot: 1, itemStack: dirt })).not.toThrow();
        expect(target.container.getItem(1)).toBeUndefined();
    });

    it('routes events by player when the event carries a different container object', () => {
        const target = makeTarget();
        registry.open(player, target, 'peek');
        const otherWrapper = new VirtualContainer();
        registry.onItemChange({ container: otherWrapper, player, slot: 0, itemStack: new ItemStack('minecraft:dirt', 1) });
        expect(target.container.getItem(0)?.typeId).toBe('minecraft:dirt');
        registry.onClose({ container: otherWrapper, player, reason: VirtualContainerCloseReason.PlayerClosed, items: [] });
        expect(registry.sessionCount).toBe(0);
    });

    it('routes a close event whose player is no longer readable by container', () => {
        registry.open(player, makeTarget(), 'peek');
        const leftPlayer = { get id() { throw new Error('invalid'); } };
        registry.onClose({ container: lastCreated(), player: leftPlayer, reason: VirtualContainerCloseReason.PlayerLeft, items: [] });
        expect(registry.sessionCount).toBe(0);
    });

    it('drops the session and stops ticking on close', () => {
        registry.open(player, makeTarget(), 'peek');
        registry.onClose({ container: lastCreated(), player, reason: VirtualContainerCloseReason.PlayerClosed, items: [] });
        expect(registry.sessionCount).toBe(0);
        expect(registry.get(player.id)).toBeUndefined();
        expect(registry.isTicking).toBe(false);
    });

    it('ignores close events for unknown containers', () => {
        registry.open(player, makeTarget(), 'peek');
        const stranger = new Player();
        stranger.id = 'player-9';
        registry.onClose({ container: new VirtualContainer(), player: stranger, reason: VirtualContainerCloseReason.PlayerClosed, items: [] });
        expect(registry.sessionCount).toBe(1);
    });

    it('mirrors target changes on tick', () => {
        const target = makeTarget();
        registry.open(player, target, 'peek');
        target.container.setItem(2, new ItemStack('minecraft:stone', 7));
        scheduler.advanceTicks(1);
        expect(lastCreated().getItem(2)?.amount).toBe(7);
    });

    it('closes sessions whose target died on tick', () => {
        const target = makeTarget();
        registry.open(player, target, 'peek');
        target.isAlive.mockReturnValue(false);
        scheduler.advanceTicks(1);
        expect(lastCreated().close).toHaveBeenCalledWith(player);
    });

    it('closeAll closes only that owner\'s sessions', () => {
        registry.open(player, makeTarget(), 'peek');
        const peekContainer = lastCreated();
        const otherPlayer = makePlayer('player-2');
        registry.open(otherPlayer, makeTarget(), 'understudy');
        const understudyContainer = lastCreated();
        registry.closeAll('peek');
        expect(peekContainer.close).toHaveBeenCalledWith(player);
        expect(understudyContainer.close).not.toHaveBeenCalled();
    });

    it('counts sessions per owner', () => {
        registry.open(player, makeTarget(), 'peek');
        registry.open(makePlayer('player-2'), makeTarget(), 'understudy');
        expect(registry.countFor('peek')).toBe(1);
        expect(registry.countFor('understudy')).toBe(1);
        expect(registry.sessionCount).toBe(2);
    });

    it('start subscribes once and reset unsubscribes', () => {
        registry.start();
        registry.start();
        expect(world.afterEvents.virtualContainerItemChange.subscribe).toHaveBeenCalledTimes(1);
        expect(world.afterEvents.virtualContainerClose.subscribe).toHaveBeenCalledTimes(1);
        registry.open(player, makeTarget(), 'peek');
        const container = lastCreated();
        registry.reset();
        expect(world.afterEvents.virtualContainerItemChange.unsubscribe).toHaveBeenCalledTimes(1);
        expect(world.afterEvents.virtualContainerClose.unsubscribe).toHaveBeenCalledTimes(1);
        expect(container.close).toHaveBeenCalledWith(player);
        expect(registry.sessionCount).toBe(0);
        expect(registry.isTicking).toBe(false);
    });

    it('subscribed handlers route to the registry', () => {
        registry.start();
        const target = makeTarget();
        registry.open(player, target, 'peek');
        const onItemChange = world.afterEvents.virtualContainerItemChange.subscribe.mock.calls[0][0];
        const onClose = world.afterEvents.virtualContainerClose.subscribe.mock.calls[0][0];
        onItemChange({ container: lastCreated(), player, slot: 0, itemStack: new ItemStack('minecraft:dirt', 1) });
        expect(target.container.getItem(0)?.typeId).toBe('minecraft:dirt');
        onClose({ container: lastCreated(), player, reason: VirtualContainerCloseReason.ServerClosed, items: [] });
        expect(registry.sessionCount).toBe(0);
    });
});
