export class ShulkerBoxNesting {
    static isShulkerBox(typeId) {
        return typeof typeId === 'string' && typeId.endsWith('shulker_box');
    }

    static isBannedIn(containerTypeId, itemStack) {
        return this.isShulkerBox(containerTypeId) && this.isShulkerBox(itemStack?.typeId);
    }
}
