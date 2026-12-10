import { InventoryUtils } from "../../InventoryUtils";
import { TransferStrategy } from "./TransferStrategy";
import { ShulkerBoxNesting } from "../../ShulkerBoxNesting";

export class VanillaTransferStrategy extends TransferStrategy {
    static ignoresSlotIndex = true;

    static put(container, slotIndex, itemStack, containerTypeId = void 0) {
        if (ShulkerBoxNesting.isBannedIn(containerTypeId, itemStack))
            return itemStack;
        return InventoryUtils.addItemLikeVanilla(container, itemStack);
    }
}
