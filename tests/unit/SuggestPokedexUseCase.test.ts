import { describe, expect, it } from 'vitest';

import { SuggestPokedexUseCase } from '@application/use-cases/pokedex/SuggestPokedexUseCase';
import { IPokedexCacheRepository } from '@domain/repositories/IPokedexCacheRepository';
import { CachedPokeApiGateway } from '@infrastructure/providers/CachedPokeApiGateway';

import { FakePokeApiGateway } from '../support/fakes';

const noCache: IPokedexCacheRepository = {
  find: async () => null,
  save: async () => undefined,
};

describe('SuggestPokedexUseCase', () => {
  const gateway = new FakePokeApiGateway(['pidgey', 'pikachu', 'raichu', 'pichu', 'charmander']);
  const suggest = new SuggestPokedexUseCase(gateway);

  it('traz primeiro quem começa com o termo, depois quem só o contém', async () => {
    const result = await suggest.execute('chu', 10);
    expect(result.map((s) => s.name)).toEqual(['pikachu', 'raichu', 'pichu']);

    const prefixFirst = await suggest.execute('pi', 10);
    expect(prefixFirst.map((s) => s.name)).toEqual(['pidgey', 'pikachu', 'pichu']);
  });

  it('respeita o limite e não diferencia maiúsculas', async () => {
    const result = await suggest.execute('PI', 2);
    expect(result.map((s) => s.name)).toEqual(['pidgey', 'pikachu']);
  });

  it('devolve lista vazia quando nada combina', async () => {
    await expect(suggest.execute('zzz', 5)).resolves.toEqual([]);
  });
});

describe('CachedPokeApiGateway.listSpecies', () => {
  it('consulta a PokéAPI uma vez só, mesmo com buscas simultâneas', async () => {
    const gateway = new FakePokeApiGateway(['pikachu']);
    const cached = new CachedPokeApiGateway(gateway, noCache, 60_000);

    await Promise.all([cached.listSpecies(), cached.listSpecies()]);
    await cached.listSpecies();

    expect(gateway.calls).toBe(1);
  });

  it('tenta de novo depois de uma falha da PokéAPI', async () => {
    const gateway = new FakePokeApiGateway(['pikachu']);
    const original = gateway.listSpecies.bind(gateway);
    gateway.listSpecies = async () => {
      gateway.listSpecies = original;
      throw new Error('fora do ar');
    };
    const cached = new CachedPokeApiGateway(gateway, noCache, 60_000);

    await expect(cached.listSpecies()).rejects.toThrow('fora do ar');
    await expect(cached.listSpecies()).resolves.toHaveLength(1);
  });
});
