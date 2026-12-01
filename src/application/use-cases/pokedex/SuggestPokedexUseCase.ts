import { IPokeApiGateway, PokedexSpecies } from '@domain/gateways/IPokeApiGateway';

export class SuggestPokedexUseCase {
  constructor(private readonly pokeApiGateway: IPokeApiGateway) {}

  /** Espécies cujo nome contém `query`; as que começam com ela vêm primeiro. */
  async execute(query: string, limit: number): Promise<PokedexSpecies[]> {
    const term = query.toLowerCase();
    const species = await this.pokeApiGateway.listSpecies();

    const startsWith = species.filter((s) => s.name.startsWith(term));
    const contains = species.filter((s) => !s.name.startsWith(term) && s.name.includes(term));

    return [...startsWith, ...contains].slice(0, limit);
  }
}
