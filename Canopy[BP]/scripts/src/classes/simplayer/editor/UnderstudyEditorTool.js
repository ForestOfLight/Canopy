export class UnderstudyEditorTool {
    static ITEM_IDS = Object.freeze(["minecraft:spyglass", "minecraft:arrow"]);

    static isTool(itemStack) {
        return UnderstudyEditorTool.ITEM_IDS.includes(itemStack?.typeId);
    }
}
