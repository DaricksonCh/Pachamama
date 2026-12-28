# 0022 — Tienda: carrito en el navegador y pedido por WhatsApp

- **Fecha:** 2026-12-28
- **Estado:** Aceptada

## Contexto

El cliente no quiere pagos en línea. Quiere que el visitante elija productos en un carrito guardado en su navegador y termine el pedido en el WhatsApp del restaurante. Reemplaza la tienda prevista, con stock numérico y estados de compra.

## Opciones consideradas

- **Solo catálogo en la BD (elegida por el usuario):** simple y sin datos personales nuestros. No hay historial ni descuento automático de stock.
- **Guardar también los pedidos:** da historial, pero quedarían pedidos falsos: la web no puede saber si el mensaje llegó a enviarse.

## Decisión

- **Tablas nuevas:** `shop_categories` y `shop_products`, separadas de la carta. Ninguna tabla de carritos ni de pedidos.
  - Categoría: nombre de/es/en, orden y estado.
  - Producto: categoría, nombre y descripción de/es/en, precio `DECIMAL(10,2)`, contenido (cantidad y unidad), alérgenos, si es bebida alcohólica, imagen, disponible sí/no, orden, estado y marca de provisional.
- **Panel:** `/admin/shop`, con los mismos permisos que la carta. «Agotado» se marca a mano. Los productos se borran de verdad (ningún pedido los referencia); una categoría con productos no se puede borrar.
- **Carrito:** `localStorage` guarda solo id de producto y cantidad (máximo 20 por producto) y caduca a los 30 días sin cambios. Se escribe al añadir el primer producto, nunca antes. Nombres y precios salen siempre de la API; lo que ya no está disponible no entra en el total ni en el mensaje, y se avisa. Si el navegador no permite guardar, funciona en memoria.
- **WhatsApp:** un enlace `https://wa.me/<teléfono>?text=…` con el teléfono de `RESTAURANT_INFO`. El mensaje va en el idioma del visitante, con cantidades, precios y total orientativo. Nada se comparte con WhatsApp hasta pulsar el botón. El carrito no se vacía solo; hay un botón para vaciarlo.
- **Diseño:** maqueta B «La libreta», elegida por el usuario (antes se programó la C «La manta» y se descartó): lista de productos con foto y, al lado, una hoja de libreta que se escribe a mano con el pedido, como el mensaje que se enviará. En móvil y tableta la hoja sube desde abajo con el botón «Mi pedido».
- **Recogida y pago:** en el local. El restaurante confirma disponibilidad y hora por WhatsApp.
- **Inicio:** el bloque de tienda pasa a mostrar productos reales de la BD.

## Consecuencias

- La política de privacidad debe explicar el carrito (TDDDG § 25) y el paso a WhatsApp.
- Antes de publicar hay que revisar precio por litro o kilo (PAngV), alérgenos y demás datos de alimentos (LMIV) y edad mínima para el alcohol.
- Faltan productos, precios y fotos reales: `check:publish` bloqueará los provisionales visibles.
- Fuera de alcance: pagos, envíos, cuentas, stock numérico e historial de pedidos.
