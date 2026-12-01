import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@main/config/database';

import { api, resetDatabase } from './helpers';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('Pokédex /api/v1/pokedex', () => {
  it('busca uma espécie pelo nome exato', async () => {
    const { body } = await api().get('/api/v1/pokedex/search?name=Pikachu').expect(200);
    expect(body).toMatchObject({ pokedexNumber: 1, name: 'pikachu' });

    await api().get('/api/v1/pokedex/search?name=agumon').expect(404);
  });

  it('sugere espécies enquanto o usuário digita, sem depender do catálogo local', async () => {
    const { body } = await api().get('/api/v1/pokedex/suggest?q=CH').expect(200);

    expect(body).toEqual([
      {
        pokedexNumber: 2,
        name: 'charmander',
        imageUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/2.png',
      },
      expect.objectContaining({ name: 'pikachu' }),
    ]);
  });

  it('respeita o limite e valida o termo', async () => {
    const { body } = await api().get('/api/v1/pokedex/suggest?q=e&limit=2').expect(200);
    expect(body).toHaveLength(2);

    await api().get('/api/v1/pokedex/suggest?q=pika%20chu').expect(400);
    await api().get('/api/v1/pokedex/suggest').expect(400);
  });
});
