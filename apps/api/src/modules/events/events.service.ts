import { randomUUID } from 'node:crypto';
import {
  type AdminEvent,
  type AdminEventListQuery,
  type EventInput,
  type EventUpdate,
  type PageQuery,
  type PublicEvent,
  toRestaurantLocal,
} from '@pachamama/shared';
import sharp from 'sharp';
import { AppError } from '../../lib/app-error';
import { mapPage, type Page } from '../../lib/fetch-page';
import { processImage } from '../../lib/images/image-processor';
import type { ImageStorage } from '../../lib/images/image-storage';
import { logger } from '../../lib/logger';
import type { EventChanges, EventRow, EventsRepository } from './events.repository';

/** Las columnas DATE viajan como medianoche UTC. */
const toIso = (d: Date) => d.toISOString().slice(0, 10);
const toDate = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const today = () => toRestaurantLocal(new Date()).date;

function toPublicEvent(row: EventRow): PublicEvent {
  const url = (width: number) => `/uploads/events/${row.imageKey}-${width}.webp`;
  return {
    id: row.id,
    titleDe: row.titleDe,
    titleEs: row.titleEs,
    titleEn: row.titleEn,
    descriptionDe: row.descriptionDe,
    descriptionEs: row.descriptionEs,
    descriptionEn: row.descriptionEn,
    startsOn: toIso(row.startsOn),
    endsOn: toIso(row.endsOn),
    image: {
      url: { w400: url(400), w800: url(800), w1600: url(1600) },
      width: row.imageWidth,
      height: row.imageHeight,
    },
  };
}

function toAdminEvent(row: EventRow): AdminEvent {
  return {
    ...toPublicEvent(row),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createEventsService(repo: EventsRepository, storage: ImageStorage) {
  async function requireEvent(id: number) {
    const row = await repo.get(id);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Event not found');
    return row;
  }

  /** Borrado de archivos best-effort: un fallo aquí solo deja un archivo huérfano. */
  async function removeQuietly(key: string) {
    try {
      await storage.remove(key);
    } catch (err) {
      logger.warn({ err, key }, 'Could not remove event image files');
    }
  }

  /** Guarda la imagen y después ejecuta `write`; si la BD falla, no deja archivos huérfanos. */
  async function withStoredImage<T>(
    buffer: Buffer,
    write: (image: { imageKey: string; imageWidth: number; imageHeight: number }) => Promise<T>,
  ): Promise<T> {
    const variants = await processImage(buffer);
    const largest = variants.at(-1);
    if (!largest) throw new Error('No image variants generated');
    const { width, height } = await sharp(largest.data).metadata();
    const imageKey = randomUUID();
    await storage.save(imageKey, variants);
    try {
      return await write({ imageKey, imageWidth: width, imageHeight: height });
    } catch (err) {
      await removeQuietly(imageKey);
      throw err;
    }
  }

  return {
    async listPublic(): Promise<PublicEvent[]> {
      return (await repo.listPublic(toDate(today()))).map(toPublicEvent);
    },

    async list(filters: AdminEventListQuery, page: PageQuery): Promise<Page<AdminEvent>> {
      return mapPage(await repo.list(filters, toDate(today()), page), toAdminEvent);
    },

    async get(id: number): Promise<AdminEvent> {
      return toAdminEvent(await requireEvent(id));
    },

    async create(input: EventInput, image: Buffer): Promise<AdminEvent> {
      if (input.endsOn < today()) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Event already ended', {
          endsOn: ['validation.eventPast'],
        });
      }
      const id = await withStoredImage(image, (stored) =>
        repo.insert({
          titleDe: input.titleDe ?? null,
          titleEs: input.titleEs ?? null,
          titleEn: input.titleEn ?? null,
          descriptionDe: input.descriptionDe ?? null,
          descriptionEs: input.descriptionEs ?? null,
          descriptionEn: input.descriptionEn ?? null,
          startsOn: toDate(input.startsOn),
          endsOn: toDate(input.endsOn),
          status: input.status,
          ...stored,
        }),
      );
      return toAdminEvent(await requireEvent(id));
    },

    async update(id: number, patch: EventUpdate): Promise<AdminEvent> {
      const current = await requireEvent(id);
      const { startsOn, endsOn, ...rest } = patch;
      const start = startsOn ? toDate(startsOn) : current.startsOn;
      const end = endsOn ? toDate(endsOn) : current.endsOn;
      // El schema solo compara las fechas que llegan: con una sola hay que mirar la guardada.
      if (end < start) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Event cannot end before it starts', {
          endsOn: ['validation.eventEnd'],
        });
      }
      const changes: EventChanges = Object.fromEntries(
        Object.entries(rest).filter(([, value]) => value !== undefined),
      );
      if (startsOn) changes.startsOn = start;
      if (endsOn) changes.endsOn = end;
      await repo.update(id, changes);
      return toAdminEvent(await requireEvent(id));
    },

    async replaceImage(id: number, image: Buffer): Promise<AdminEvent> {
      const current = await requireEvent(id);
      await withStoredImage(image, (stored) => repo.update(id, stored));
      await removeQuietly(current.imageKey);
      return toAdminEvent(await requireEvent(id));
    },

    async remove(id: number): Promise<void> {
      const current = await requireEvent(id);
      await repo.remove(id);
      await removeQuietly(current.imageKey);
    },
  };
}

export type EventsService = ReturnType<typeof createEventsService>;
