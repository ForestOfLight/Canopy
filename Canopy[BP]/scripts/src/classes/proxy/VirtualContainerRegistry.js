import { system, world } from "@minecraft/server";
import { VirtualContainerSession } from "./VirtualContainerSession";

export class VirtualContainerRegistry {
    #entries = new Map();
    #runner = void 0;
    #handlers = void 0;

    get sessionCount() {
        return this.#entries.size;
    }

    get isTicking() {
        return this.#runner !== void 0;
    }

    start() {
        if (this.#handlers !== void 0)
            return;
        this.#handlers = {
            itemChange: event => this.onItemChange(event),
            close: event => this.onClose(event)
        };
        world.afterEvents.virtualContainerItemChange.subscribe(this.#handlers.itemChange);
        world.afterEvents.virtualContainerClose.subscribe(this.#handlers.close);
    }

    reset() {
        this.#entries.forEach(({ session }) => {
            session.close();
            session.dispose();
        });
        this.#entries.clear();
        this.#stopTicking();
        this.#unsubscribeAll();
    }

    open(player, target, owner) {
        if (player?.id === void 0 || this.#entries.has(player.id))
            return false;
        const view = target?.resolveView();
        if (view === void 0)
            return false;
        try {
            const container = world.virtualContainerManager.create({ size: view.size, title: target.title() });
            const session = new VirtualContainerSession(player, target, container);
            session.mirror();
            container.open(player);
            this.#entries.set(player.id, { session, owner });
        } catch (error) {
            console.warn("[Canopy] Failed to open virtual container:", error?.reason ?? error);
            return false;
        }
        this.#startTicking();
        return true;
    }

    closeAll(owner) {
        this.#entries.forEach(entry => {
            if (entry.owner === owner)
                entry.session.close();
        });
    }

    get(playerId) {
        return this.#entries.get(playerId)?.session;
    }

    ownerOf(playerId) {
        return this.#entries.get(playerId)?.owner;
    }

    countFor(owner) {
        let count = 0;
        this.#entries.forEach(entry => {
            if (entry.owner === owner)
                count++;
        });
        return count;
    }

    onItemChange(event) {
        this.#findForEvent(event)?.onItemChange(event);
    }

    onClose(event) {
        const session = this.#findForEvent(event);
        if (session === void 0)
            return;
        session.dispose();
        this.#entries.delete(session.playerId);
        if (this.#entries.size === 0)
            this.#stopTicking();
    }

    onTick() {
        [...this.#entries.values()].forEach(({ session }) => {
            if (session.isAlive())
                session.mirror();
            else
                session.close();
        });
    }

    #findForEvent(event) {
        const container = event?.container;
        if (container !== void 0) {
            for (const { session } of this.#entries.values()) {
                if (session.container === container)
                    return session;
            }
        }
        return this.get(VirtualContainerRegistry.#playerIdOf(event));
    }

    static #playerIdOf(event) {
        try {
            return event?.player?.id;
        } catch {
            return void 0;
        }
    }

    #startTicking() {
        if (this.#runner !== void 0)
            return;
        this.#runner = system.runInterval(() => this.onTick());
    }

    #stopTicking() {
        if (this.#runner === void 0)
            return;
        system.clearRun(this.#runner);
        this.#runner = void 0;
    }

    #unsubscribeAll() {
        const handlers = this.#handlers;
        this.#handlers = void 0;
        if (handlers === void 0)
            return;
        world.afterEvents.virtualContainerItemChange.unsubscribe(handlers.itemChange);
        world.afterEvents.virtualContainerClose.unsubscribe(handlers.close);
    }
}

export const virtualContainerRegistry = new VirtualContainerRegistry();
