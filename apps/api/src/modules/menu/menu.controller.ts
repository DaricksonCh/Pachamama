import {
  categoryInputSchema,
  categoryUpdateSchema,
  dishInputSchema,
  dishUpdateSchema,
  imageAltSchema,
  MENU_STATUSES,
  pageQuerySchema,
  reorderSchema,
} from '@pachamama/shared';
import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../../lib/app-error';
import { parseOrThrow } from '../../lib/parse';
import type { MenuService } from './menu.service';

const idParam = z.coerce.number().int().positive();
const flag = z.enum(['true', 'false']).transform((v) => v === 'true');

const dishQuerySchema = z.object({
  categoryId: idParam.optional(),
  status: z.enum(MENU_STATUSES).optional(),
  q: z.string().trim().max(120).optional(),
  provisional: flag.optional(),
  withoutImage: flag.optional(),
});
const categoryQuerySchema = dishQuerySchema.pick({ status: true, q: true });

const id = (req: Request) => parseOrThrow(idParam, req.params.id);

export function createMenuController(service: MenuService) {
  const summary: RequestHandler = async (_req, res) => {
    res.json({ data: await service.summary() });
  };

  const listCategories: RequestHandler = async (req, res) => {
    const filters = parseOrThrow(categoryQuerySchema, req.query);
    res.json(await service.listCategories(filters, parseOrThrow(pageQuerySchema, req.query)));
  };
  const getCategory: RequestHandler = async (req, res) => {
    res.json({ data: await service.getCategory(id(req)) });
  };
  const createCategory: RequestHandler = async (req, res) => {
    const data = await service.createCategory(parseOrThrow(categoryInputSchema, req.body));
    res.status(201).json({ data });
  };
  const updateCategory: RequestHandler = async (req, res) => {
    const data = await service.updateCategory(
      id(req),
      parseOrThrow(categoryUpdateSchema, req.body),
    );
    res.json({ data });
  };
  const reorderCategories: RequestHandler = async (req, res) => {
    await service.reorderCategories(parseOrThrow(reorderSchema, req.body).ids);
    res.status(204).end();
  };

  const listDishes: RequestHandler = async (req, res) => {
    const filters = parseOrThrow(dishQuerySchema, req.query);
    res.json(await service.listDishes(filters, parseOrThrow(pageQuerySchema, req.query)));
  };
  const getDish: RequestHandler = async (req, res) => {
    res.json({ data: await service.getDish(id(req)) });
  };
  const createDish: RequestHandler = async (req, res) => {
    const data = await service.createDish(parseOrThrow(dishInputSchema, req.body));
    res.status(201).json({ data });
  };
  const updateDish: RequestHandler = async (req, res) => {
    const role = res.locals.session?.user.role;
    const data = await service.updateDish(id(req), parseOrThrow(dishUpdateSchema, req.body), role);
    res.json({ data });
  };
  const setDishImage: RequestHandler = async (req, res) => {
    const alt = parseOrThrow(imageAltSchema, req.body);
    if (!req.file) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Image file required', {
        image: ['validation.required'],
      });
    }
    res.json({ data: await service.setDishImage(id(req), req.file.buffer, alt) });
  };
  const removeDishImage: RequestHandler = async (req, res) => {
    res.json({ data: await service.removeDishImage(id(req)) });
  };
  const reorderDishes: RequestHandler = async (req, res) => {
    await service.reorderDishes(parseOrThrow(reorderSchema, req.body).ids);
    res.status(204).end();
  };

  return {
    summary,
    listCategories,
    getCategory,
    createCategory,
    updateCategory,
    reorderCategories,
    listDishes,
    getDish,
    createDish,
    updateDish,
    reorderDishes,
    setDishImage,
    removeDishImage,
  };
}
