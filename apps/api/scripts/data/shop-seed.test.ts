import { basePrice, productInputSchema } from '@pachamama/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../src/db/database';
import { createShopRepository } from '../../src/modules/shop/shop.repository';
import { createShopService } from '../../src/modules/shop/shop.service';
import { resetShopTables } from '../../src/test/db-helpers';
import { SHOP_SEED, seedShop } from './shop-seed';

const storage = { save: vi.fn(), remove: vi.fn() };
const service = createShopService(createShopRepository(db), storage);

beforeEach(resetShopTables);

describe('seedShop', () => {
  it('carga todo como provisional y no repite la carga', async () => {
    const warn = vi.fn();
    const total = SHOP_SEED.flatMap((c) => c.products).length;
    expect(await seedShop(service, { warn })).toEqual({
      created: true,
      products: total,
      photos: 0,
    });
    const { data: products } = await service.listProducts();
    expect(products).toHaveLength(total);
    for (const product of products) {
      expect(product.isProvisional).toBe(true);
      expect(productInputSchema.safeParse(product).success).toBe(true);
    }
    const wine = products.find((p) => p.nameDe === 'Unser Wein')!;
    expect(basePrice(wine.price, wine.content)).toEqual({ price: 16.67, unit: 'l' });

    expect((await seedShop(service, { warn })).created).toBe(false);
    expect((await service.listProducts()).data).toHaveLength(total);
  });
});
