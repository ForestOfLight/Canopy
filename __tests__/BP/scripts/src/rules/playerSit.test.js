import { playerSit } from "../../../../../Canopy[BP]/scripts/src/rules/playerSit";
import { expect, test, describe, vi, beforeAll, afterAll, afterEach } from "vitest";
import { playerStartSneakEvent } from "../../../../../Canopy[BP]/scripts/src/events/PlayerStartSneakEvent";

vi.mock('@minecraft/server', async (importOriginal) => {
    const original = await importOriginal();
    return {
        ...original,
        system: {
            ...original.system,
            currentTick: (Date.now() / 50),
            runInterval: vi.fn((callback, interval) => {
                const intervalId = setInterval(callback, interval * 50);
                return { clear: () => clearInterval(intervalId) };
            }),
            clearRun: vi.fn((runner) => { runner.clear(); })
        },
        world: {
            ...original.world,
            getAllPlayers: vi.fn(() => [
                undefined,
                { id: 'player1', inputInfo: { getButtonState: vi.fn(() => "Pressed") }, isOnGround: true, location: { x: 0, y: 0, z: 0 }, getRotation: vi.fn(() => ({ x: 0, y: 0 })) },
                { id: 'player2', inputInfo: { getButtonState: vi.fn(() => "Released") }, isOnGround: true, location: { x: 1, y: 1, z: 1 }, getRotation: vi.fn(() => ({ x: 0, y: 0 })) }
            ])
        },
        InputButton: { Sneak: 'sneak' },
        ButtonState: { Pressed: 'Pressed', Released: 'Released' },
        PassengerOfBlockEmoteType: { Laying: 'Laying', Riding: 'Riding', Standing: 'Standing' }
    };
});

describe('playerSit', () => {
    beforeAll(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2000, 1, 1, 0, 0,));
    });

    afterEach(() => {
        vi.clearAllMocks();
        vi.advanceTimersByTime(10000);
    });

    afterAll(() => {
        vi.useRealTimers();
    });

    test('should do nothing when rule is not enabled', () => {
        const onPlayerStartSneakSpy = vi.spyOn(playerSit, 'onPlayerStartSneakBound');
        playerSit.setValue(true);
        playerSit.setValue(false);
        playerStartSneakEvent.onTick();
        expect(onPlayerStartSneakSpy).not.toHaveBeenCalled();
    });

    test('should process rule when it is enabled', () => {
        const onPlayerStartSneakSpy = vi.spyOn(playerSit, 'onPlayerStartSneakBound');
        playerSit.setValue(true);
        playerStartSneakEvent.playersSneakingThisTick.push({ id: 'player1' });
        playerStartSneakEvent.onTick();
        expect(onPlayerStartSneakSpy).toHaveBeenCalled();
    })

    test('should have sneakCount and sneakSpeedMs properties', () => {
        expect(playerSit.sneakCount).toBe(3);
        expect(playerSit.sneakSpeedMs).toBe(200);
    });

    test('should make players sit who have sneaked with the correct timing', () => {
        const sitSpy = vi.spyOn(playerSit, 'sit');
        const player1 = {
            id: 'player1',
            isOnGround: true,
            location: { x: 0, y: 0, z: 0 },
            getRotation: () => ({ x: 0, y: 0 }),
            startPassengerOfBlock: vi.fn()
        };
        for (let i = 0; i < playerSit.sneakCount; i++) {
            vi.advanceTimersByTime(playerSit.sneakSpeedMs - 1);
            playerSit.onPlayerStartSneak({ player: player1 });
        }
        expect(sitSpy).toHaveBeenCalledWith(player1);
    });

    test('should seat the player on the block they are standing in, at their exact position and facing', () => {
        const player = {
            location: { x: 10.25, y: 64.5, z: -3.75 },
            getRotation: () => ({ x: 15, y: 90 }),
            startPassengerOfBlock: vi.fn()
        };
        playerSit.sit(player);
        expect(player.startPassengerOfBlock).toHaveBeenCalledWith(
            { x: 10, y: 64, z: -4 },
            { x: 0.25, y: 0.5, z: 0.25 },
            90,
            180,
            'Riding'
        );
    });

    test('should not make players sit who have not sneaked enough times', () => {
        const sitSpy = vi.spyOn(playerSit, 'sit');
        const player1 = {
            id: 'player1',
            isOnGround: true
        };
        for (let i = 0; i < playerSit.sneakCount - 1; i++) {
            vi.advanceTimersByTime(playerSit.sneakSpeedMs - 1);
            playerSit.onPlayerStartSneak({ player: player1 });
        }
        expect(sitSpy).not.toHaveBeenCalled();
    });

    test('should not make players sit who have sneaked too slowly', () => {
        const sitSpy = vi.spyOn(playerSit, 'sit');
        const player1 = {
            id: 'player1',
            isOnGround: true
        };
        for (let i = 0; i < playerSit.sneakCount; i++) {
            vi.advanceTimersByTime(playerSit.sneakSpeedMs + 1);
            playerSit.onPlayerStartSneak({ player: player1 });
        }
        expect(sitSpy).not.toHaveBeenCalled();
    });

    test('should reset sneak count if player does not sneak within the allowed time', () => {
        const sitSpy = vi.spyOn(playerSit, 'sit');
        const player1 = {
            id: 'player1',
            isOnGround: true
        };
        for (let i = 0; i < playerSit.sneakCount - 1; i++) {
            vi.advanceTimersByTime(playerSit.sneakSpeedMs - 1);
            playerSit.onPlayerStartSneak({ player: player1 });
        }
        vi.advanceTimersByTime(playerSit.sneakSpeedMs + 1);
        playerSit.onPlayerStartSneak({ player: player1 });
        vi.advanceTimersByTime(playerSit.sneakSpeedMs - 1);
        playerSit.onPlayerStartSneak({ player: player1 });
        expect(sitSpy).not.toHaveBeenCalled();
    });
});
