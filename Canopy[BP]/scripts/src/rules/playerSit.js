import { PassengerOfBlockEmoteType, system } from "@minecraft/server";
import { BooleanRule, GlobalRule } from "../../lib/canopy/Canopy";
import { playerStartSneakEvent } from "../events/PlayerStartSneakEvent";
import { Vector } from "../../lib/Vector";

const ruleID = 'playerSit';
const SNEAK_COUNT = 3;
const ROTATION_LIMIT = 180;
const SEAT_HEIGHT = 1;
const SEAT_TIMEOUT_TICKS = 20;
const MAX_STAND_UP_DISTANCE = 5;

class PlayerSit extends BooleanRule {
    sneakCount = SNEAK_COUNT;
    sneakSpeedMs = 4*50;
    playerSneaks = {};
    sitters = {};
    seatTimeoutTicks = SEAT_TIMEOUT_TICKS;
    standUpRunner;
    onPlayerStartSneakBound;
    onTickBound;

    constructor() {
        super(GlobalRule.morphOptions({
            identifier: ruleID,
            wikiDescription: 'Allows players to sit down anywhere after 3 quick sneaks. Also determines whether the `/sit` command can be used.',
            description: { translate: `rules.${ruleID}`, with: [SNEAK_COUNT.toString()] },
            onEnableCallback: () => playerStartSneakEvent.subscribe(this.onPlayerStartSneakBound),
            onDisableCallback: () => playerStartSneakEvent.unsubscribe(this.onPlayerStartSneakBound)
        }));
        this.onPlayerStartSneakBound = this.onPlayerStartSneak.bind(this);
        this.onTickBound = this.onTick.bind(this);
    }

    onPlayerStartSneak(event) {
        this.handlePlayerSneak(event.player);
    }

    handlePlayerSneak(player) {
        const currentTimeMs = Date.now();
        const sneakTracker = this.playerSneaks[player.id] || { count: 0, lastTimeMs: currentTimeMs, lastTick: system.currentTick };
        if (player.isOnGround && currentTimeMs - sneakTracker.lastTimeMs < this.sneakSpeedMs) {
            sneakTracker.count++;
            if (sneakTracker.count >= this.sneakCount) {
                this.sit(player);
                sneakTracker.count = 0;
            }
        } else {
            sneakTracker.count = 1;
        }
        sneakTracker.lastTimeMs = currentTimeMs;
        sneakTracker.lastTick = system.currentTick;
        this.playerSneaks[player.id] = sneakTracker;
    }
    
    sit(player) {
        const { x, y, z } = player.location;
        const blockPosition = { x: Math.floor(x), y: Math.floor(y) - 1, z: Math.floor(z) };
        const offset = { x: x - blockPosition.x, y: y + SEAT_HEIGHT - blockPosition.y, z: z - blockPosition.z };
        player.startPassengerOfBlock(blockPosition, offset, player.getRotation().y, ROTATION_LIMIT, PassengerOfBlockEmoteType.Riding);
        this.trackSitter(player, { x, y, z });
    }

    trackSitter(player, location) {
        this.sitters[player.id] = { player, location, dimension: player.dimension, hasSat: false, ticksWaiting: 0 };
        if (!this.standUpRunner)
            this.standUpRunner = system.runInterval(this.onTickBound);
    }

    onTick() {
        for (const [playerId, sitter] of Object.entries(this.sitters)) {
            const { player } = sitter;
            if (!player.isValid) {
                delete this.sitters[playerId];
            } else if (player.isPassengerOfBlock) {
                sitter.hasSat = true;
            } else if (sitter.hasSat) {
                delete this.sitters[playerId];
                this.standUp(sitter);
            } else if (++sitter.ticksWaiting > this.seatTimeoutTicks) {
                delete this.sitters[playerId];
            }
        }
        if (Object.keys(this.sitters).length === 0 && this.standUpRunner) {
            system.clearRun(this.standUpRunner);
            this.standUpRunner = void 0;
        }
    }

    standUp({ player, location, dimension }) {
        if (player.dimension.id !== dimension.id || Vector.distance(player.location, location) > MAX_STAND_UP_DISTANCE)
            return;
        player.teleport(location, { dimension });
    }
}

export const playerSit = new PlayerSit();