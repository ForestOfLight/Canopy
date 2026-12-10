import { InfoDisplayTextElement } from "./InfoDisplayTextElement";
import { getRaycastResults, getClosestTarget } from "../../../include/utils";
import { currentQuery } from "../../commands/peekdisplay";
import { ItemComponentTypes, ItemStack } from "@minecraft/server";
import { InventoryUtils } from "../../classes/InventoryUtils";

class PeekInventory extends InfoDisplayTextElement {
    static getRuleIdentifier() {
        return 'peekInventory';
    }

    player;

    constructor(player, displayLine) {
		const ruleData = {			description: { translate: 'rules.infoDisplay.peekInventory' },
			contingentRules: ['target'],
			globalContingentRules: ['allowPeekInventory'],
			wikiDescription: 'Shows the inventory of the block or entity you are targeting in your InfoDisplay. Use `/peekdisplay` to highlight items that match a search term. Requires the `allowPeekInventory` global rule to be enabled.'
		};
        super(ruleData, displayLine, false);
        this.player = player;
    }

    getFormattedDataOwnLine() {
        return this.parsePeekInventory() || { text: '' };
    }

    getFormattedDataSharedLine() {
        return this.getFormattedDataOwnLine();
    }

    parsePeekInventory() {
        const { blockRayResult, entityRayResult } = getRaycastResults(this.player, 7);
		if (!blockRayResult && !entityRayResult)
			return;
		const target = getClosestTarget(this.player, blockRayResult, entityRayResult);
		if (!target)
			return;
        let container;
		try {
			container = InventoryUtils.getContainer(target);
			if (!container)
				return;
		} catch {
			return;
		}
		const itemCounts = this.countItems(container);
		return this.formatCountedItems(itemCounts);
	}

	countItems(container) {
		const items = {};
		for (let i = 0; i < container.size; i++) {
			try {
				const itemStack = container.getItem(i);
				const typeId = itemStack.typeId;
				const slotUsage = this.getSlotUsage(itemStack);
				const key = slotUsage === void 0 ? typeId : `${typeId}|${slotUsage}`;
				items[key] ??= { typeId, slotUsage, amount: 0 };
				items[key].amount += itemStack.amount;
			} catch {
				continue;
			}
		}
		return items;
	}

	getSlotUsage(itemStack) {
		try {
			const container = itemStack.getComponent(ItemComponentTypes.Inventory)?.container;
			if (!container)
				return void 0;
			return `${container.size - container.emptySlotsCount}/${container.size}`;
		} catch {
			return void 0;
		}
	}

	formatCountedItems(itemCounts) {
		const output = { rawtext: [{ text: `§r` }] };
		const entries = Object.values(itemCounts);
		if (entries.length > 0) {
			for (const { typeId, slotUsage, amount } of entries) {
				if (this.includesQuery(typeId, currentQuery[this.player.name]))
					output.rawtext.push({ text: `§c` });
				else
					output.rawtext.push({ text: `§r` });
				output.rawtext.push({ translate: new ItemStack(typeId).localizationKey });
				const slotUsageText = slotUsage === void 0 ? '' : ` (${slotUsage})`;
				output.rawtext.push({ text: `${slotUsageText}: ${amount}\n` });
			}
		} else {
			output.rawtext.push({ translate: 'rules.infoDisplay.peekInventory.empty' });
		}
		return output;
	}

	includesQuery(itemType, query) {
		return itemType?.replace('minecraft:', '').toLowerCase().includes(query?.toLowerCase());
	}
}

export { PeekInventory };