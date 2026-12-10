import { PeekView } from "./PeekView";
import { InventoryUtils } from "../InventoryUtils";

export class PeekTarget {
    #target;

    constructor(target) {
        this.#target = target;
    }

    get target() {
        return this.#target;
    }

    static containerOf(target) {
        try {
            if (target === void 0 || target.isValid === false)
                return void 0;
            return InventoryUtils.getContainer(target);
        } catch {
            return void 0;
        }
    }

    title() {
        return this.#target?.localizationKey ?? this.#target?.typeId ?? "";
    }

    isAlive() {
        return PeekTarget.containerOf(this.#target) !== void 0;
    }

    resolveView() {
        const container = PeekTarget.containerOf(this.#target);
        if (container === void 0)
            return void 0;
        return new PeekView(container, this.#target.typeId);
    }
}
