import { ProxyInventoryEntity } from "../proxy/ProxyInventoryEntity";
import { getBlockFaceLocationFromRaycastHit } from "./utils";

export class Targeting {
    static VIEW_DISTANCE = 16 * 64;

    static CARDINAL_ROTATIONS = Object.freeze({
        up: { x: -90, y: 0 }, down: { x: 90, y: 0 }, north: { x: 0, y: 180 },
        south: { x: 0, y: 0 }, east: { x: 0, y: -90 }, west: { x: 0, y: 90 }
    });

    static CARDINAL_DIRECTIONS = Object.freeze(Object.keys(Targeting.CARDINAL_ROTATIONS));

    static getViewedBlockHit(source) {
        return source.getBlockFromViewDirection({ maxDistance: Targeting.VIEW_DISTANCE });
    }

    static getViewedBlock(source) {
        return Targeting.getViewedBlockHit(source)?.block;
    }

    static getViewedBlockFaceLocation(source) {
        const raycastHit = Targeting.getViewedBlockHit(source);
        if (raycastHit?.block === void 0)
            return void 0;
        return getBlockFaceLocationFromRaycastHit(raycastHit);
    }

    static getViewedEntity(source) {
        return ProxyInventoryEntity.excludeFrom(source.getEntitiesFromViewDirection({ maxDistance: Targeting.VIEW_DISTANCE }))[0]?.entity;
    }
}
