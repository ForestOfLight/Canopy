import { UnderstudyEditView } from "./UnderstudyEditView";

export class UnderstudyTarget {
    #understudy;

    constructor(understudy) {
        this.#understudy = understudy;
    }

    get understudy() {
        return this.#understudy;
    }

    title() {
        return this.#understudy?.name ?? "";
    }

    isAlive() {
        return this.#understudy?.isConnected() === true;
    }

    resolveView() {
        const inventoryContainer = this.#understudy?.getInventory();
        if (inventoryContainer === void 0)
            return void 0;
        return new UnderstudyEditView(inventoryContainer, this.#understudy.getEquippable());
    }
}
