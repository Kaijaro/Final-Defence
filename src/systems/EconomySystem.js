import { Vector3 } from "three";
import { Lifespan, Transform } from "../ecs/Components";
import EntityManager from "../ecs/core/EntityManager";
import Economy, { EconomySource } from "../scripts/domain/Economy";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import { EntityLabel } from "../scripts/ui/world/EntityLabel";

export default class EconomySystem {
	/**
	 *
	 * @param {EntityManager} world
	 * @param {Economy} economy
	 */
	constructor(world, economy) {
		this.world = world;
		this.economy = economy;
	}

	update(dt) {
		const sources = this.world.queryByComponents(EconomySource);

		for (const e of sources) {
			const source = e.get(EconomySource);

			source.timeRemaining -= dt;
			if (source.timeRemaining <= 0) {
				source.timeRemaining += source.intervalInSeconds;
				this.economy.cash += source.cashPerInterval;

				// Builds eco generation notification
				new EntityBuilder(this.world)
					.add(
						new Transform({
							position: e
								.get(Transform)
								.position.clone()
								.add(new Vector3(0, 1, 0)),
						}),
					)
					.add(new EntityLabel(`$${source.cashPerInterval}`))
					.add(new Lifespan(1))
					.build();
			}
		}
	}
}
