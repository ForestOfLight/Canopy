import { InventoryUtils } from "../../InventoryUtils";
import { TransferStrategy } from "./TransferStrategy";
import { ShulkerBoxNesting } from "../../ShulkerBoxNesting";

export class VanillaTransferStrategy extends TransferStrategy {
    static ignoresSlotIndex = true;

    static put(container, slotIndex, itemStack) {
        if (ShulkerBoxNesting.isBanned(container, itemStack))
            return itemStack;
        return InventoryUtils.addItemLikeVanilla(container, itemStack);
    }
}
