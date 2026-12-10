export class PeekView {
    static MAX_SLOTS = 54;

    #container;

    constructor(container) {
        this.#container = container;
    }

    get size() {
        return Math.min(PeekView.MAX_SLOTS, this.#container.size);
    }

    getItem(slotIndex) {
        return this.#container.getItem(slotIndex);
    }

    setItem(slotIndex, itemStack) {
        this.#container.setItem(slotIndex, itemStack);
    }

    isPlaceholderSlot(slotIndex) {
        return this.#container.isSlotEnabled?.(slotIndex) === false;
    }
}
