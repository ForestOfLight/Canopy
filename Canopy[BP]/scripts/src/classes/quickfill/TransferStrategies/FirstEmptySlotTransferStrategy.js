import { TransferStrategy } from "./TransferStrategy";
import { ShulkerBoxNesting } from "../../ShulkerBoxNesting";

export class FirstEmptySlotTransferStrategy extends TransferStrategy {
    static ignoresSlotIndex = true;

    static put(container, slotIndex, itemStack, containerTypeId = void 0) {
        if (ShulkerBoxNesting.isBannedIn(containerTypeId, itemStack))
            return itemStack;
        const emptySlotIndex = container.firstEmptySlot();
        if (emptySlotIndex === void 0)
            return itemStack;
        container.setItem(emptySlotIndex, itemStack);
        return void 0;
    }
}
