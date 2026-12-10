import { simplayerRejoining } from "./rules/simplayer/simplayerRejoining";
import { understudyInventoryEditor } from "./classes/simplayer/UnderstudyInventoryEditor";

let hasStarted = false;

export function startWorldSystems() {
    if (hasStarted)
        return;
    hasStarted = true;
    simplayerRejoining.onStartup();
    understudyInventoryEditor.start();
}
