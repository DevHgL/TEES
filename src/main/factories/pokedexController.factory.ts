import { SearchPokedexUseCase } from '@application/use-cases/pokedex/SearchPokedexUseCase';
import { SuggestPokedexUseCase } from '@application/use-cases/pokedex/SuggestPokedexUseCase';

import { PokedexController } from '@infrastructure/http/controllers/PokedexController';

import { makePokeApiGateway } from '@main/factories/pokeApiGateway.factory';

export function makePokedexController(): PokedexController {
  const pokeApiGateway = makePokeApiGateway();
  return new PokedexController(
    new SearchPokedexUseCase(pokeApiGateway),
    new SuggestPokedexUseCase(pokeApiGateway),
  );
}
