import { GameMode, system, world } from "@minecraft/server";
import { getRaycastResults, getClosestTarget } from "../../../include/utils";
import { virtualContainerRegistry } from "../proxy/VirtualContainerRegistry";
import { PeekTarget } from "./PeekTarget";

export class PeekManager {
    static OWNER = "peek";
    static PEEK_ITEM_ID = "minecraft:spyglass";
    static RANGE = 6 * 16;

    #registry;
    #handlers = void 0;

    constructor(registry = virtualContainerRegistry) {
        this.#registry = registry;
    }

    static canPeek(player) {
        try {
            return player?.getGameMode() === GameMode.Creative;
        } catch {
            return false;
        }
    }

    static findTarget(player) {
        try {
            const { blockRayResult, entityRayResult } = getRaycastResults(player, PeekManager.RANGE);
            const hits = (entityRayResult ?? []).filter(hit => PeekManager.#isPeekableEntity(hit?.entity));
            if (!blockRayResult && hits.length === 0)
                return void 0;
            const target = getClosestTarget(player, blockRayResult, hits);
            if (PeekTarget.containerOf(target) === void 0)
                return void 0;
            return target;
        } catch {
            return void 0;
        }
    }

    start() {
        this.#registry.start();
        if (this.#handlers !== void 0)
            return;
        this.#handlers = {
            itemUse: event => this.onItemUse(event),
            interactWithBlock: event => this.onInteractWithBlock(event),
            interactWithEntity: event => this.onInteractWithEntity(event)
        };
        world.beforeEvents.itemUse.subscribe(this.#handlers.itemUse);
        world.beforeEvents.playerInteractWithBlock.subscribe(this.#handlers.interactWithBlock);
        world.beforeEvents.playerInteractWithEntity.subscribe(this.#handlers.interactWithEntity);
    }

    stop() {
        const handlers = this.#handlers;
        this.#handlers = void 0;
        if (handlers !== void 0) {
            world.beforeEvents.itemUse.unsubscribe(handlers.itemUse);
            world.beforeEvents.playerInteractWithBlock.unsubscribe(handlers.interactWithBlock);
            world.beforeEvents.playerInteractWithEntity.unsubscribe(handlers.interactWithEntity);
        }
        this.#registry.closeAll(PeekManager.OWNER);
    }

    openFor(player, target) {
        return this.#registry.open(player, new PeekTarget(target), PeekManager.OWNER);
    }

    onItemUse(event) {
        const player = event.source;
        if (!PeekManager.#canPeekWith(player, event.itemStack))
            return;
        const target = PeekManager.findTarget(player);
        if (target === void 0)
            return;
        this.#cancelAndOpen(event, player, target);
    }

    onInteractWithBlock(event) {
        if (!event.isFirstEvent || !PeekManager.#canPeekWith(event.player, event.itemStack))
            return;
        if (PeekTarget.containerOf(event.block) === void 0)
            return;
        this.#cancelAndOpen(event, event.player, event.block);
    }

    onInteractWithEntity(event) {
        if (!PeekManager.#canPeekWith(event.player, event.itemStack))
            return;
        if (!PeekManager.#isPeekableEntity(event.target) || PeekTarget.containerOf(event.target) === void 0)
            return;
        this.#cancelAndOpen(event, event.player, event.target);
    }

    #cancelAndOpen(event, player, target) {
        event.cancel = true;
        system.run(() => this.openFor(player, target));
    }

    static #canPeekWith(player, itemStack) {
        return itemStack?.typeId === PeekManager.PEEK_ITEM_ID && PeekManager.canPeek(player);
    }

    static #isPeekableEntity(entity) {
        return entity !== void 0 && entity.typeId !== "minecraft:player";
    }
}

export const peekManager = new PeekManager();
