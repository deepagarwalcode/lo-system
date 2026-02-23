import { providerOrder, ProviderName } from "../../config.js";
import { DomainProvider } from "./types.js";
import { spaceshipProvider } from "./spaceship.js";

const byName: Record<ProviderName, DomainProvider> = {
  spaceship: spaceshipProvider
};

export const providersInOrder: DomainProvider[] = providerOrder.map((name) => byName[name]);
