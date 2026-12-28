import {
  adminEventListQuerySchema,
  eventInputSchema,
  eventUpdateSchema,
  pageQuerySchema,
} from '@pachamama/shared';
import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../../lib/app-error';
import { parseOrThrow } from '../../lib/parse';
import type { EventsService } from './events.service';

const id = (req: Request) => parseOrThrow(z.coerce.number().int().positive(), req.params.id);

function imageOf(req: Request): Buffer {
  if (!req.file) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Image file required', {
      image: ['validation.required'],
    });
  }
  return req.file.buffer;
}

export function createEventsController(service: EventsService) {
  const listPublic: RequestHandler = async (_req, res) => {
    res.json({ data: await service.listPublic() });
  };
  const list: RequestHandler = async (req, res) => {
    const filters = parseOrThrow(adminEventListQuerySchema, req.query);
    res.json(await service.list(filters, parseOrThrow(pageQuerySchema, req.query)));
  };
  const get: RequestHandler = async (req, res) => {
    res.json({ data: await service.get(id(req)) });
  };
  const create: RequestHandler = async (req, res) => {
    const input = parseOrThrow(eventInputSchema, req.body);
    res.status(201).json({ data: await service.create(input, imageOf(req)) });
  };
  const update: RequestHandler = async (req, res) => {
    const patch = parseOrThrow(eventUpdateSchema, req.body);
    res.json({ data: await service.update(id(req), patch) });
  };
  const replaceImage: RequestHandler = async (req, res) => {
    res.json({ data: await service.replaceImage(id(req), imageOf(req)) });
  };
  const remove: RequestHandler = async (req, res) => {
    await service.remove(id(req));
    res.status(204).end();
  };

  return { listPublic, list, get, create, update, replaceImage, remove };
}
