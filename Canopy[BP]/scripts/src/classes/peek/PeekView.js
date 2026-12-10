import { ShulkerBoxNesting } from "../ShulkerBoxNesting";

export class PeekView {
    static MAX_SLOTS = 54;

    #container;
    #containerTypeId;

    constructor(container, containerTypeId = void 0) {
        this.#container = container;
        this.#containerTypeId = containerTypeId;
    }

    get size() {
        return Math.min(PeekView.MAX_SLOTS, this.#container.size);
    }

    getItem(slotIndex) {
        return this.#container.getItem(slotIndex);
    }

    setItem(slotIndex, itemStack) {
        if (ShulkerBoxNesting.isBannedIn(this.#containerTypeId, itemStack))
            return;
        this.#container.setItem(slotIndex, itemStack);
    }

    isPlaceholderSlot(slotIndex) {
        return this.#container.isSlotEnabled?.(slotIndex) === false;
    }
}
