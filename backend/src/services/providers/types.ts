import { ProviderDomainDetails } from "../../types.js";

export interface DomainProvider {
  name: string;
  getDomainDetails(domain: string): Promise<ProviderDomainDetails | null>;
}
