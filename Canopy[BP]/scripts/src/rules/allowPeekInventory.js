import { BooleanRule, GlobalRule } from '../../lib/canopy/Canopy';
import { peekManager } from '../classes/peek/PeekManager';

class AllowPeekInventory extends BooleanRule {
    constructor() {
        super(GlobalRule.morphOptions({
            identifier: 'allowPeekInventory',
            wikiDescription: 'Enables all peek inventory functionality. Also allows opening a mirrored container by using a spyglass on a block or entity with an inventory while in creative mode.',
            onEnableCallback: () => peekManager.start(),
            onDisableCallback: () => peekManager.stop()
        }));
    }
}

export const allowPeekInventory = new AllowPeekInventory();
