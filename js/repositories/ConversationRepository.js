/**
 * Conversaciones entre comprador y vendedor (`conversations`, con sus libros en `conversation_books`
 * y sus prendas de uniforme en `conversation_uniforms`).
 * Solo se leen directo; todo cambio pasa por las funciones de la base (SQL 012 y 021).
 */
export class ConversationRepository {
  /** @param {import('../core/ApiClient.js').ApiClient} api */
  constructor(api) {
    this.api = api;
  }

  /** Mis conversaciones en la escuela, con los nombres de los dos, sus libros y sus prendas. */
  getMine(schoolId) {
    return this.api.select('conversations', {
      select: [
        'id,buyer_id,seller_id,created_at,updated_at,buyer_closed_at,seller_closed_at',
        'buyer:profiles!conversations_buyer_id_fkey(full_name)',
        'seller:profiles!conversations_seller_id_fkey(full_name)',
        'books:conversation_books(book_id,buyer_status,seller_status,added_at,book:books(id,title,author,publisher,estimated_price,language,grade_id))',
        'uniforms:conversation_uniforms(item_id,size,buyer_status,seller_status,added_at,item:uniform_items(id,category,name,sizes,reference_price))',
      ].join(','),
      school_id: `eq.${schoolId}`,
      order: 'updated_at.desc',
    });
  }

  /** Marca (o desmarca) un libro de mi lado: "lo compré" / "lo vendí". */
  mark(conversationId, bookId, done) {
    return this.api.rpc('mark_conversation_book', { p_conv: Number(conversationId), p_book: Number(bookId), p_done: Boolean(done) });
  }

  /** Marca (o desmarca) una prenda (artículo + talle) de mi lado: "lo compré" / "lo vendí". */
  markUniform(conversationId, itemId, size, done) {
    return this.api.rpc('mark_conversation_uniform', {
      p_conv: Number(conversationId), p_item: Number(itemId), p_size: String(size), p_done: Boolean(done),
    });
  }

  /** Marca (o desmarca) todos los libros y prendas de mi lado. */
  markAll(conversationId, done) {
    return this.api.rpc('mark_conversation_all', { p_conv: Number(conversationId), p_done: Boolean(done) });
  }

  /** Cierra mi lado de la conversación. */
  close(conversationId) {
    return this.api.rpc('close_conversation', { p_conv: Number(conversationId) });
  }

  /** Nombre y WhatsApp de la otra persona: { name, whatsapp } */
  async contact(conversationId) {
    const rows = await this.api.rpc('conversation_contact', { p_conv: Number(conversationId) });
    return rows?.[0] ?? null;
  }
}
