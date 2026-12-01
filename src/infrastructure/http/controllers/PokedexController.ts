import { Request, Response } from 'express';

import { SearchPokedexUseCase } from '@application/use-cases/pokedex/SearchPokedexUseCase';
import { SuggestPokedexUseCase } from '@application/use-cases/pokedex/SuggestPokedexUseCase';

import {
  searchPokedexQuerySchema,
  suggestPokedexQuerySchema,
} from '@infrastructure/http/validators/pokedex.schemas';

export class PokedexController {
  constructor(
    private readonly searchPokedexUseCase: SearchPokedexUseCase,
    private readonly suggestPokedexUseCase: SuggestPokedexUseCase,
  ) {}

  search = async (req: Request, res: Response): Promise<void> => {
    const { name } = searchPokedexQuerySchema.parse(req.query);
    const entry = await this.searchPokedexUseCase.execute(name);
    res.status(200).json(entry);
  };

  suggest = async (req: Request, res: Response): Promise<void> => {
    const { q, limit } = suggestPokedexQuerySchema.parse(req.query);
    const species = await this.suggestPokedexUseCase.execute(q, limit);
    res.status(200).json(species);
  };
}
