import { PokemonBaseStats } from '@domain/entities/Pokemon';

/** Dados oficiais de uma espécie, já normalizados a partir da PokéAPI. */
export interface PokedexEntry {
  pokedexNumber: number;
  name: string;
  types: string[];
  baseStats: PokemonBaseStats;
  imageUrl?: string;
  /** Altura em metros. */
  height: number;
  /** Peso em quilogramas. */
  weight: number;
}

/** Resumo de uma espécie, usado para sugerir nomes enquanto o usuário digita. */
export interface PokedexSpecies {
  pokedexNumber: number;
  name: string;
  imageUrl: string;
}

export interface IPokeApiGateway {
  /** Retorna `null` quando a espécie não existe na PokéAPI. */
  findByName(name: string): Promise<PokedexEntry | null>;
  /** Lista todas as espécies da PokéAPI, na ordem da Pokédex. */
  listSpecies(): Promise<PokedexSpecies[]>;
}
