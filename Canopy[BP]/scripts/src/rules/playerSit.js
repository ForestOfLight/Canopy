import { PassengerOfBlockEmoteType, system } from "@minecraft/server";
import { BooleanRule, GlobalRule } from "../../lib/canopy/Canopy";
import { playerStartSneakEvent } from "../events/PlayerStartSneakEvent";

const ruleID = 'playerSit';
const SNEAK_COUNT = 3;
const ROTATION_LIMIT = 180;

class PlayerSit extends BooleanRule {
    sneakCount = SNEAK_COUNT;
    sneakSpeedMs = 4*50;
    playerSneaks = {};
    onPlayerStartSneakBound;

    constructor() {
        super(GlobalRule.morphOptions({
            identifier: ruleID,
            wikiDescription: 'Allows players to sit down anywhere after 3 quick sneaks. Also determines whether the `/sit` command can be used.',
            description: { translate: `rules.${ruleID}`, with: [SNEAK_COUNT.toString()] },
            onEnableCallback: () => playerStartSneakEvent.subscribe(this.onPlayerStartSneakBound),
            onDisableCallback: () => playerStartSneakEvent.unsubscribe(this.onPlayerStartSneakBound)
        }));
        this.onPlayerStartSneakBound = this.onPlayerStartSneak.bind(this);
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
        const blockPosition = { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) };
        const offset = { x: x - blockPosition.x, y: y - blockPosition.y, z: z - blockPosition.z };
        player.startPassengerOfBlock(blockPosition, offset, player.getRotation().y, ROTATION_LIMIT, PassengerOfBlockEmoteType.Riding);
    }
}

export const playerSit = new PlayerSit();