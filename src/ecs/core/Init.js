// Test code of the entity manager

import * as Comp from "../Components.js";
import EntityManager from "./EntityManager.js";

console.log("Starting Init");

console.log("Creating world");
const world = new EntityManager();

console.log("Spawning Entities");
world.createEntity(new Comp.Position(0, 0, 0), new Comp.Velocity(1, 0, 0));

world.createEntity(
    new Comp.Position(5, 5, 5),
    new Comp.Renderable("enemyMesh"),
);

console.log("Creating Query");
const posQuery = world.queryByComponents(Comp.Position);

posQuery.forEach((entity) => {
    console.log(entity);

    const pos = entity.get(Comp.Position);

    // pos. works with intellisense
    // would require a game engine to

    console.log(entity.get(Comp.Position));
    console.log(entity.getData());
});
