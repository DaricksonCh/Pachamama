import { type Kysely, sql } from 'kysely';

/** Plantillas de correo en inglés (editables desde el panel). Variables: {name} {date} {time} {party}. */
const TEMPLATES: ReadonlyArray<{ kind: string; subject: string; body: string }> = [
  {
    kind: 'received',
    subject: 'We have received your reservation request',
    body: 'Hello {name},\n\nThank you for your request! We have received your reservation for a party of {party} on {date} at {time} and will review it as soon as possible. We will write to you again once it is confirmed.\n\nKind regards,\nThe Pachamama team',
  },
  {
    kind: 'confirmed',
    subject: 'Your reservation at Pachamama is confirmed',
    body: 'Hello {name},\n\nWe are happy to confirm your reservation: a party of {party} on {date} at {time}. We look forward to welcoming you to Pachamama.\n\nIf anything changes, please give us a quick call.\n\nKind regards,\nThe Pachamama team',
  },
  {
    kind: 'rejected',
    subject: 'About your reservation request at Pachamama',
    body: 'Hello {name},\n\nUnfortunately, we cannot confirm your reservation for a party of {party} on {date} at {time}. We will gladly help you find another option: just call us or choose a different time.\n\nThank you for your understanding. We hope to welcome you soon.\n\nKind regards,\nThe Pachamama team',
  },
  {
    kind: 'cancelled',
    subject: 'Your reservation at Pachamama was cancelled',
    body: 'Hello {name},\n\nYour reservation for a party of {party} on {date} at {time} has been cancelled. If you would like another date, you are welcome to book again or call us.\n\nKind regards,\nThe Pachamama team',
  },
];

/**
 * Inglés como tercer idioma. Los textos ingleses de la carta y de los cierres son opcionales
 * (la web muestra el alemán si faltan); reservas y plantillas de correo admiten 'en'.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('menu_categories')
    .addColumn('name_en', 'varchar(80)', (col) => col.modifyEnd(sql`AFTER name_es`))
    .addColumn('description_en', 'varchar(500)', (col) => col.modifyEnd(sql`AFTER description_es`))
    .execute();
  await db.schema
    .alterTable('dishes')
    .addColumn('name_en', 'varchar(120)', (col) => col.modifyEnd(sql`AFTER name_es`))
    .addColumn('description_en', 'varchar(1000)', (col) => col.modifyEnd(sql`AFTER description_es`))
    .addColumn('image_alt_en', 'varchar(200)', (col) => col.modifyEnd(sql`AFTER image_alt_es`))
    .execute();
  await db.schema
    .alterTable('closures')
    .addColumn('reason_en', 'varchar(200)', (col) => col.modifyEnd(sql`AFTER reason_es`))
    .execute();

  await sql`ALTER TABLE reservations MODIFY lang enum('de','es','en') NOT NULL`.execute(db);
  await sql`ALTER TABLE reservation_message_templates
    MODIFY lang enum('de','es','en') NOT NULL`.execute(db);
  for (const t of TEMPLATES) {
    await sql`INSERT INTO reservation_message_templates (kind, lang, subject, body)
      VALUES (${t.kind}, 'en', ${t.subject}, ${t.body})`.execute(db);
  }
}

/** Las reservas en inglés se conservan y pasan a alemán; los textos ingleses se pierden. */
export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`UPDATE reservations SET lang = 'de' WHERE lang = 'en'`.execute(db);
  await sql`DELETE FROM reservation_message_templates WHERE lang = 'en'`.execute(db);
  await sql`ALTER TABLE reservation_message_templates
    MODIFY lang enum('de','es') NOT NULL`.execute(db);
  await sql`ALTER TABLE reservations MODIFY lang enum('de','es') NOT NULL`.execute(db);
  await db.schema.alterTable('closures').dropColumn('reason_en').execute();
  await db.schema
    .alterTable('dishes')
    .dropColumn('image_alt_en')
    .dropColumn('description_en')
    .dropColumn('name_en')
    .execute();
  await db.schema
    .alterTable('menu_categories')
    .dropColumn('description_en')
    .dropColumn('name_en')
    .execute();
}
