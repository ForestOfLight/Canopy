import { system, world } from "@minecraft/server";
import { virtualContainerRegistry } from "../proxy/VirtualContainerRegistry";
import { UnderstudyTarget } from "./editor/UnderstudyTarget";
import { UnderstudyEditorTool } from "./editor/UnderstudyEditorTool";
import Understudies from "./Understudies";

export class UnderstudyInventoryEditor {
    static OWNER = "understudy";

    #registry;
    #interactHandler = void 0;

    constructor(registry = virtualContainerRegistry) {
        this.#registry = registry;
    }

    get sessionCount() {
        return this.#registry.countFor(UnderstudyInventoryEditor.OWNER);
    }

    start() {
        this.#registry.start();
        if (this.#interactHandler !== void 0)
            return;
        this.#interactHandler = event => this.onInteractWithEntity(event);
        world.beforeEvents.playerInteractWithEntity.subscribe(this.#interactHandler);
    }

    reset() {
        if (this.#interactHandler !== void 0) {
            world.beforeEvents.playerInteractWithEntity.unsubscribe(this.#interactHandler);
            this.#interactHandler = void 0;
        }
        this.#registry.closeAll(UnderstudyInventoryEditor.OWNER);
    }

    onInteractWithEntity(event) {
        if (!UnderstudyEditorTool.isTool(event.itemStack) || !Understudies.isUnderstudy(event.target))
            return;
        const understudy = Understudies.get(event.target.name);
        if (understudy === void 0)
            return;
        event.cancel = true;
        const player = event.player;
        system.run(() => this.#registry.open(player, new UnderstudyTarget(understudy), UnderstudyInventoryEditor.OWNER));
    }
}

export const understudyInventoryEditor = new UnderstudyInventoryEditor();
