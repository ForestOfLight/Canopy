import { EquipmentSlot } from "@minecraft/server";

export class UnderstudyEditView {
    static SIZE = 41;
    static #HOTBAR_SLOT_COUNT = 9;
    static #INVENTORY_SLOT_COUNT = 36;
    static #EQUIPMENT_SLOTS = [
        EquipmentSlot.Head,
        EquipmentSlot.Chest,
        EquipmentSlot.Legs,
        EquipmentSlot.Feet,
        EquipmentSlot.Offhand
    ];

    #inventory;
    #equippable;

    constructor(inventoryContainer, equippable) {
        this.#inventory = inventoryContainer;
        this.#equippable = equippable;
    }

    get size() {
        if (this.#equippable === void 0)
            return UnderstudyEditView.#INVENTORY_SLOT_COUNT;
        return UnderstudyEditView.SIZE;
    }

    getItem(slotIndex) {
        const equipmentSlot = this.#equipmentSlotFor(slotIndex);
        if (equipmentSlot !== void 0)
            return this.#equippable.getEquipment(equipmentSlot);
        const inventorySlot = UnderstudyEditView.#inventorySlotFor(slotIndex);
        if (inventorySlot === void 0)
            return void 0;
        return this.#inventory.getItem(inventorySlot);
    }

    setItem(slotIndex, itemStack) {
        const equipmentSlot = this.#equipmentSlotFor(slotIndex);
        if (equipmentSlot !== void 0) {
            this.#equippable.setEquipment(equipmentSlot, itemStack);
            return;
        }
        const inventorySlot = UnderstudyEditView.#inventorySlotFor(slotIndex);
        if (inventorySlot !== void 0)
            this.#inventory.setItem(inventorySlot, itemStack);
    }

    isPlaceholderSlot() {
        return false;
    }

    static #inventorySlotFor(slotIndex) {
        const mainSlotCount = UnderstudyEditView.#INVENTORY_SLOT_COUNT - UnderstudyEditView.#HOTBAR_SLOT_COUNT;
        if (slotIndex < 0 || slotIndex >= UnderstudyEditView.#INVENTORY_SLOT_COUNT)
            return void 0;
        if (slotIndex < mainSlotCount)
            return slotIndex + UnderstudyEditView.#HOTBAR_SLOT_COUNT;
        return slotIndex - mainSlotCount;
    }

    #equipmentSlotFor(slotIndex) {
        if (this.#equippable === void 0)
            return void 0;
        return UnderstudyEditView.#EQUIPMENT_SLOTS[slotIndex - UnderstudyEditView.#INVENTORY_SLOT_COUNT];
    }
}
