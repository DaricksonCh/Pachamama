import {
  pageQuerySchema,
  productInputSchema,
  productListQuerySchema,
  productUpdateSchema,
  reorderSchema,
  shopCategoryInputSchema,
  shopCategoryUpdateSchema,
} from '@pachamama/shared';
import type { Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../lib/app-error';
import { parseOrThrow } from '../../lib/parse';
import type { ShopService } from './shop.service';

const id = (req: Request) => parseOrThrow(z.coerce.number().int().positive(), req.params.id);
const ids = (req: Request) => parseOrThrow(reorderSchema, req.body).ids;

/** Responde `{ data }` con lo que devuelva el service, o 204 si no devuelve nada. */
const send =
  (action: (req: Request, res: Response) => Promise<unknown>, status = 200): RequestHandler =>
  async (req, res) => {
    const data = await action(req, res);
    if (data === undefined) res.status(204).end();
    else res.status(status).json({ data });
  };

export function createShopController(service: ShopService) {
  return {
    publicShop: send(() => service.publicShop()),

    listCategories: send(() => service.listCategories()),
    getCategory: send((req) => service.getCategory(id(req))),
    createCategory: send(
      (req) => service.createCategory(parseOrThrow(shopCategoryInputSchema, req.body)),
      201,
    ),
    updateCategory: send((req) =>
      service.updateCategory(id(req), parseOrThrow(shopCategoryUpdateSchema, req.body)),
    ),
    removeCategory: send((req) => service.removeCategory(id(req))),
    reorderCategories: send((req) => service.reorderCategories(ids(req))),

    listProducts: (async (req, res) => {
      const filters = parseOrThrow(productListQuerySchema, req.query);
      res.json(await service.listProducts(filters, parseOrThrow(pageQuerySchema, req.query)));
    }) satisfies RequestHandler,
    getProduct: send((req) => service.getProduct(id(req))),
    createProduct: send(
      (req) => service.createProduct(parseOrThrow(productInputSchema, req.body)),
      201,
    ),
    updateProduct: send((req, res) =>
      service.updateProduct(
        id(req),
        parseOrThrow(productUpdateSchema, req.body),
        res.locals.session?.user.role,
      ),
    ),
    removeProduct: send((req) => service.removeProduct(id(req))),
    reorderProducts: send((req) => service.reorderProducts(ids(req))),
    setProductImage: send((req) => {
      if (!req.file) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Image file required', {
          image: ['validation.required'],
        });
      }
      return service.setProductImage(id(req), req.file.buffer);
    }),
    removeProductImage: send((req) => service.removeProductImage(id(req))),
  };
}
