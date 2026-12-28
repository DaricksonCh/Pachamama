/** Responde como un listado de la API: solo las filas de la página pedida y el total. */
export function pageResponse(url: URL, rows: unknown[]) {
  const limit = Number(url.searchParams.get('limit') ?? rows.length);
  const start = (Number(url.searchParams.get('page') ?? 1) - 1) * limit;
  return Response.json({ data: rows.slice(start, start + limit), total: rows.length });
}
