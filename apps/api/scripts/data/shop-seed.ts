import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ProductInput } from '@pachamama/shared';
import type { ShopService } from '../../src/modules/shop/shop.service';

type Names = [de: string, es: string, en: string];
interface SeedProduct extends Pick<
  ProductInput,
  'price' | 'content' | 'allergens' | 'containsAlcohol'
> {
  name: Names;
  description: Names;
  photo: string;
}

/**
 * Productos de muestra de la tienda. Precios, cantidades y alérgenos son INVENTADOS: todos se
 * cargan como provisionales y `check:publish` impide publicar hasta que el restaurante los revise.
 */
export const SHOP_SEED: { name: Names; products: SeedProduct[] }[] = [
  {
    name: ['Wein und Getränke', 'Vinos y bebidas', 'Wine and drinks'],
    products: [
      {
        name: ['Unser Wein', 'Nuestro vino', 'Our wine'],
        description: [
          'Rotwein, den wir auch im Restaurant ausschenken.',
          'Vino tinto, el mismo que servimos en el local.',
          'Red wine, the same one we serve at the restaurant.',
        ],
        price: 12.5,
        content: { amount: 750, unit: 'ml' },
        allergens: ['L'],
        containsAlcohol: true,
        photo: 'vino.jpg',
      },
      {
        name: ['Chicha morada', 'Chicha morada', 'Chicha morada'],
        description: [
          'Getränk aus lila Mais mit Ananas, Zimt und Limette.',
          'Bebida de maíz morado con piña, canela y lima.',
          'Purple corn drink with pineapple, cinnamon and lime.',
        ],
        price: 4.5,
        content: { amount: 500, unit: 'ml' },
        allergens: [],
        containsAlcohol: false,
        photo: 'chicha-morada.jpg',
      },
      {
        name: ['Maracuja-Sirup', 'Sirope de maracuyá', 'Passion fruit syrup'],
        description: [
          'Zum Mischen mit Wasser, Eis oder Pisco.',
          'Para mezclar con agua, hielo o pisco.',
          'To mix with water, ice or pisco.',
        ],
        price: 5.9,
        content: { amount: 250, unit: 'ml' },
        allergens: [],
        containsAlcohol: false,
        photo: 'maracuya.jpg',
      },
    ],
  },
  {
    name: ['Peruanische Vorratskammer', 'Despensa peruana', 'Peruvian pantry'],
    products: [
      {
        name: ['Casino Lúcuma', 'Casino lúcuma', 'Casino lúcuma'],
        description: [
          'Doppelkekse mit Lúcuma-Creme, ein Klassiker aus Peru.',
          'Galletas rellenas de crema de lúcuma, un clásico del Perú.',
          'Sandwich biscuits with lúcuma cream, a Peruvian classic.',
        ],
        price: 2.5,
        content: { amount: 1, unit: 'piece' },
        allergens: ['A', 'F', 'G'],
        containsAlcohol: false,
        photo: 'galletas-lucuma.jpg',
      },
      {
        name: ['Ají-amarillo-Paste', 'Ají amarillo en pasta', 'Ají amarillo paste'],
        description: [
          'Die gelbe Chili, die Causa und Ají de Gallina ihren Geschmack gibt.',
          'El ají que da sabor a la causa y al ají de gallina.',
          'The yellow chilli behind causa and ají de gallina.',
        ],
        price: 5.9,
        content: { amount: 200, unit: 'g' },
        allergens: [],
        containsAlcohol: false,
        photo: 'aji-amarillo.jpg',
      },
      {
        name: ['Lila Mais', 'Maíz morado', 'Purple corn'],
        description: [
          'Getrocknete Kolben für Chicha morada und Mazamorra.',
          'Mazorcas secas para chicha morada y mazamorra.',
          'Dried cobs for chicha morada and mazamorra.',
        ],
        price: 6.5,
        content: { amount: 500, unit: 'g' },
        allergens: [],
        containsAlcohol: false,
        photo: 'maiz-morado.jpg',
      },
    ],
  },
  {
    name: ['Süßes aus unserer Küche', 'Dulces de la casa', 'Sweets from our kitchen'],
    products: [
      {
        name: ['Tres leches', 'Tres leches', 'Tres leches'],
        description: [
          'Saftiger Biskuit, getränkt mit drei Sorten Milch.',
          'Bizcocho jugoso bañado en tres leches.',
          'Moist sponge cake soaked in three kinds of milk.',
        ],
        price: 5.5,
        content: { amount: 1, unit: 'piece' },
        allergens: ['A', 'C', 'G'],
        containsAlcohol: false,
        photo: 'tres-leches.jpg',
      },
      {
        name: ['Alfajores', 'Alfajores', 'Alfajores'],
        description: [
          'Zarte Kekse, gefüllt mit Manjar blanco.',
          'Galletas suaves rellenas de manjar blanco.',
          'Soft biscuits filled with manjar blanco.',
        ],
        price: 7.5,
        content: { amount: 6, unit: 'piece' },
        allergens: ['A', 'C', 'G'],
        containsAlcohol: false,
        photo: 'alfajores.jpg',
      },
      {
        name: ['Manjar blanco', 'Manjar blanco', 'Manjar blanco'],
        description: [
          'Milchkaramell zum Bestreichen und Füllen.',
          'Dulce de leche para untar y rellenar.',
          'Milk caramel to spread or use as a filling.',
        ],
        price: 5.9,
        content: { amount: 250, unit: 'g' },
        allergens: ['G'],
        containsAlcohol: false,
        photo: 'manjar-blanco.jpg',
      },
    ],
  },
];

/** Carga la tienda solo si está vacía. */
export async function seedShop(
  service: ShopService,
  { photosDir, warn }: { photosDir?: string; warn: (message: string) => void },
) {
  if ((await service.listCategories()).length > 0)
    return { created: false, products: 0, photos: 0 };
  let products = 0;
  let photos = 0;
  for (const { name: category, products: items } of SHOP_SEED) {
    const { id: categoryId } = await service.createCategory({
      nameDe: category[0],
      nameEs: category[1],
      nameEn: category[2],
      status: 'visible',
    });
    for (const { name, description, photo, ...rest } of items) {
      const { id } = await service.createProduct({
        ...rest,
        categoryId,
        nameDe: name[0],
        nameEs: name[1],
        nameEn: name[2],
        descriptionDe: description[0],
        descriptionEs: description[1],
        descriptionEn: description[2],
        isAvailable: true,
        status: 'visible',
        isProvisional: true,
      });
      products += 1;
      if (!photosDir) continue;
      const file = join(photosDir, photo);
      if (existsSync(file)) {
        await service.setProductImage(id, await readFile(file));
        photos += 1;
      } else warn(`Falta la foto ${file}`);
    }
  }
  return { created: true, products, photos };
}
