const shulkerBoxContainers = new WeakSet();

export class ShulkerBoxNesting {
    static isShulkerBox(typeId) {
        return typeof typeId === 'string' && typeId.endsWith('shulker_box');
    }

    static markShulkerBoxContainer(container) {
        shulkerBoxContainers.add(container);
    }

    static isBanned(container, itemStack) {
        return shulkerBoxContainers.has(container) && this.isShulkerBox(itemStack?.typeId);
    }

    static isBannedIn(containerTypeId, itemStack) {
        return this.isShulkerBox(containerTypeId) && this.isShulkerBox(itemStack?.typeId);
    }
}
