import { z } from 'zod';

import { PokeApiUnavailableError } from '@domain/errors/PokeApiUnavailableError';
import { IPokeApiGateway, PokedexEntry, PokedexSpecies } from '@domain/gateways/IPokeApiGateway';

/** Recorte do payload de GET /pokemon/{name} que a aplicação utiliza. */
const pokeApiPokemonSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  height: z.number(),
  weight: z.number(),
  types: z.array(z.object({ slot: z.number(), type: z.object({ name: z.string() }) })),
  stats: z.array(z.object({ base_stat: z.number(), stat: z.object({ name: z.string() }) })),
  sprites: z.object({
    front_default: z.string().nullable(),
    other: z
      .object({
        'official-artwork': z.object({ front_default: z.string().nullable() }).optional(),
      })
      .optional(),
  }),
});

type PokeApiPokemon = z.infer<typeof pokeApiPokemonSchema>;

/** Recorte do payload de GET /pokemon?limit=N (lista de nomes). */
const pokeApiListSchema = z.object({
  results: z.array(z.object({ name: z.string(), url: z.string() })),
});

/** Acima do total atual da PokéAPI (~1.350 espécies e formas), para vir tudo numa página. */
const SPECIES_LIST_LIMIT = 2000;
const SPRITE_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export class PokeApiGateway implements IPokeApiGateway {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs = 5000,
  ) {}

  async findByName(name: string): Promise<PokedexEntry | null> {
    const url = `${this.baseUrl}/pokemon/${encodeURIComponent(name.toLowerCase())}`;

    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(this.timeoutMs) });
    } catch {
      throw new PokeApiUnavailableError();
    }

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new PokeApiUnavailableError();
    }

    const parsed = pokeApiPokemonSchema.safeParse(await response.json().catch(() => null));

    if (!parsed.success) {
      throw new PokeApiUnavailableError();
    }

    return toPokedexEntry(parsed.data);
  }

  async listSpecies(): Promise<PokedexSpecies[]> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/pokemon?limit=${SPECIES_LIST_LIMIT}`, {
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new PokeApiUnavailableError();
    }

    const parsed = response.ok
      ? pokeApiListSchema.safeParse(await response.json().catch(() => null))
      : null;

    if (!parsed?.success) {
      throw new PokeApiUnavailableError();
    }

    return parsed.data.results.flatMap(({ name, url }) => {
      // O número da espécie só vem no fim da URL: .../pokemon/25/
      const id = Number(/\/(\d+)\/?$/.exec(url)?.[1]);
      return id ? [{ pokedexNumber: id, name, imageUrl: `${SPRITE_URL}/${id}.png` }] : [];
    });
  }
}

function toPokedexEntry(data: PokeApiPokemon): PokedexEntry {
  const statOf = (statName: string): number =>
    data.stats.find((s) => s.stat.name === statName)?.base_stat ?? 0;

  return {
    pokedexNumber: data.id,
    name: data.name,
    types: [...data.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    baseStats: {
      hp: statOf('hp'),
      attack: statOf('attack'),
      defense: statOf('defense'),
      specialAttack: statOf('special-attack'),
      specialDefense: statOf('special-defense'),
      speed: statOf('speed'),
    },
    imageUrl:
      data.sprites.other?.['official-artwork']?.front_default ??
      data.sprites.front_default ??
      undefined,
    // A PokéAPI retorna altura em decímetros e peso em hectogramas.
    height: data.height / 10,
    weight: data.weight / 10,
  };
}
