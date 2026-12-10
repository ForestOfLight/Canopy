import { EntityComponentTypes } from "@minecraft/server";
import { ItemEquality } from "./ItemEquality";
import { SlotPlaceholder } from "./SlotPlaceholder";

export class VirtualContainerSession {
    #player;
    #target;
    #container;
    #snapshot = void 0;
    #isDisposed = false;

    constructor(player, target, container) {
        this.#player = player;
        this.#target = target;
        this.#container = container;
    }

    get player() {
        return this.#player;
    }

    get playerId() {
        return this.#player.id;
    }

    get target() {
        return this.#target;
    }

    get container() {
        return this.#container;
    }

    get isDisposed() {
        return this.#isDisposed;
    }

    isAlive() {
        if (this.#player?.isValid !== true || this.#target?.isAlive() !== true)
            return false;
        return this.#resolveView()?.size === this.#container.size;
    }

    mirror() {
        const view = this.#resolveView();
        if (view === void 0)
            return;
        const isFirstMirror = this.#snapshot === void 0;
        if (isFirstMirror)
            this.#snapshot = [];
        for (let slotIndex = 0; slotIndex < view.size; slotIndex++)
            this.#mirrorSlot(view, slotIndex, isFirstMirror);
    }

    onItemChange({ slot, itemStack }) {
        const view = this.#resolveView();
        if (view === void 0) {
            this.#returnItem(itemStack);
            this.#trySetScreenItem(slot, void 0);
            this.close();
            return;
        }
        if (view.isPlaceholderSlot(slot)) {
            if (!SlotPlaceholder.is(itemStack))
                this.#returnItem(itemStack);
            this.#trySetScreenItem(slot, SlotPlaceholder.create());
            return;
        }
        if (this.#writeToTarget(view, slot, itemStack)) {
            this.#remember(slot, itemStack);
            this.#alignScreenSlot(slot, itemStack);
            return;
        }
        this.#trySetTargetItem(view, slot, void 0);
        this.#trySetScreenItem(slot, void 0);
        this.#remember(slot, void 0);
        this.#returnItem(itemStack);
    }

    close() {
        try {
            this.#container.clearAll();
        } catch (error) {
            console.warn("[Canopy] Failed to clear virtual container:", error);
        }
        try {
            this.#container.close(this.#player);
        } catch (error) {
            console.warn("[Canopy] Failed to close virtual container:", error);
        }
    }

    dispose() {
        this.#isDisposed = true;
    }

    #mirrorSlot(view, slotIndex, isFirstMirror) {
        try {
            if (view.isPlaceholderSlot(slotIndex)) {
                if (!SlotPlaceholder.is(this.#container.getItem(slotIndex)))
                    this.#container.setItem(slotIndex, SlotPlaceholder.create());
                return;
            }
            const itemStack = view.getItem(slotIndex);
            if (!isFirstMirror && ItemEquality.equal(itemStack, this.#snapshot[slotIndex]))
                return;
            this.#container.setItem(slotIndex, itemStack);
            this.#remember(slotIndex, itemStack);
        } catch (error) {
            console.warn(`[Canopy] Failed to mirror virtual container slot ${slotIndex}:`, error);
        }
    }

    #writeToTarget(view, slotIndex, itemStack) {
        if (!this.#trySetTargetItem(view, slotIndex, itemStack))
            return false;
        if (itemStack === void 0)
            return true;
        try {
            return ItemEquality.equal(view.getItem(slotIndex), itemStack);
        } catch (error) {
            console.warn(`[Canopy] Failed to read back virtual container target slot ${slotIndex}:`, error);
            return false;
        }
    }

    #alignScreenSlot(slotIndex, itemStack) {
        try {
            if (!ItemEquality.equal(this.#container.getItem(slotIndex), itemStack))
                this.#container.setItem(slotIndex, itemStack);
        } catch (error) {
            console.warn(`[Canopy] Failed to align virtual container slot ${slotIndex}:`, error);
        }
    }

    #remember(slotIndex, itemStack) {
        if (this.#snapshot !== void 0)
            this.#snapshot[slotIndex] = itemStack?.clone();
    }

    #resolveView() {
        try {
            return this.#target?.resolveView();
        } catch (error) {
            console.warn("[Canopy] Failed to read the virtual container target:", error);
            return void 0;
        }
    }

    #trySetTargetItem(view, slotIndex, itemStack) {
        try {
            view.setItem(slotIndex, itemStack);
            return true;
        } catch (error) {
            console.warn(`[Canopy] Failed to write virtual container target slot ${slotIndex}:`, error);
            return false;
        }
    }

    #trySetScreenItem(slotIndex, itemStack) {
        try {
            this.#container.setItem(slotIndex, itemStack);
        } catch (error) {
            console.warn(`[Canopy] Failed to set virtual container slot ${slotIndex}:`, error);
        }
    }

    #returnItem(itemStack) {
        if (itemStack === void 0)
            return;
        try {
            if (this.#player?.isValid !== true) {
                console.warn(`[Canopy] Lost virtual container item ${itemStack.typeId}: the player is no longer valid.`);
                return;
            }
            const inventory = this.#player.getComponent(EntityComponentTypes.Inventory)?.container;
            const leftover = inventory === void 0 ? itemStack : inventory.addItem(itemStack);
            if (leftover !== void 0)
                this.#player.dimension.spawnItem(leftover, this.#player.location);
        } catch (error) {
            console.warn("[Canopy] Failed to return a virtual container item:", error);
        }
    }
}
