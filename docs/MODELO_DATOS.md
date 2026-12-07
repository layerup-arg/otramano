# Modelo de datos

Diagrama entidad-relación de la base, sacado de las migraciones `supabase/001` a `022` (rama `develop`, 7/12/2026).
Sin datos. Si una migración nueva cambia tablas, actualizar este archivo.

**Idea general:** todo cuelga de la escuela (la comunidad). Los catálogos (libros y uniformes) son iguales para toda
la escuela; la sede es solo un filtro y sale de la sede que eligió cada familia (`school_members.campus_id`).

```mermaid
erDiagram
    schools ||--o{ campuses : "tiene sedes"
    schools ||--o{ school_members : "tiene miembros"
    campuses |o--o{ school_members : "sede preferida"
    profiles ||--o{ school_members : "es miembro"
    profiles ||--o| profile_contact : "WhatsApp privado"

    schools ||--o{ grades : "tiene grados"
    grades ||--o{ books : "catálogo"
    books ||--o{ offers : "Vendo"
    books ||--o{ wants : "Compro"
    profiles ||--o{ offers : "vende"
    profiles ||--o{ wants : "busca"
    offers ||--o{ contacts : "contactos"

    schools ||--o{ uniform_items : "catálogo"
    uniform_items ||--o{ uniform_offers : "Vendo"
    uniform_items ||--o{ uniform_wants : "Compro"
    profiles ||--o{ uniform_offers : "vende"
    profiles ||--o{ uniform_wants : "busca"
    uniform_offers ||--o{ uniform_contacts : "contactos"

    schools ||--o{ conversations : "tiene"
    profiles ||--o{ conversations : "comprador o vendedor"
    conversations ||--o{ conversation_books : "libros"
    books ||--o{ conversation_books : "libro"
    conversations ||--o{ conversation_uniforms : "prendas"
    uniform_items ||--o{ conversation_uniforms : "prenda"

    schools {
        uuid id PK
        text name
        text invite_code "único, secreto"
    }
    campuses {
        bigint id PK
        uuid school_id FK
        text name
    }
    school_members {
        uuid school_id PK
        uuid user_id PK
        text role "admin o member"
        bigint campus_id FK "sede preferida"
    }
    profiles {
        uuid id PK "usuario de Google"
        text full_name
    }
    profile_contact {
        uuid user_id PK
        text whatsapp "solo vía funciones"
    }
    grades {
        bigint id PK
        uuid school_id FK
        text name
        int sort_order
    }
    books {
        bigint id PK
        bigint grade_id FK
        text title
        text author
        text publisher
        text language "es o en"
        numeric estimated_price
        boolean active
    }
    offers {
        bigint id PK
        bigint book_id FK
        uuid seller_id FK
        text status "available, reserved, sold"
    }
    wants {
        uuid user_id PK
        bigint book_id PK
    }
    contacts {
        bigint id PK
        bigint offer_id FK
        uuid buyer_id FK
    }
    uniform_items {
        bigint id PK
        uuid school_id FK
        text category
        text name
        text_array sizes "talles"
        numeric reference_price
        boolean active
    }
    uniform_offers {
        bigint id PK
        bigint item_id FK
        uuid seller_id FK
        text size
        text condition "new, very_good, good"
        text note "hasta 255"
        text status "available, reserved, sold"
    }
    uniform_wants {
        bigint id PK
        bigint item_id FK
        uuid user_id FK
        text size
    }
    uniform_contacts {
        bigint id PK
        bigint offer_id FK
        uuid buyer_id FK
    }
    conversations {
        bigint id PK
        uuid school_id FK
        uuid buyer_id FK
        uuid seller_id FK
        timestamptz buyer_closed_at
        timestamptz seller_closed_at
    }
    conversation_books {
        bigint conversation_id PK
        bigint book_id PK
        text buyer_status "pending o bought"
        text seller_status "pending o sold"
        bigint seller_offer_id FK "publicación vendida"
    }
    conversation_uniforms {
        bigint conversation_id PK
        bigint item_id PK
        text size PK
        text buyer_status "pending o bought"
        text seller_status "pending o sold"
        bigint offer_id FK "por la que se contactaron"
        bigint seller_offer_id FK "publicación vendida"
    }
```

Para no enredar el diagrama, faltan dos flechas: `contacts.buyer_id` y `uniform_contacts.buyer_id` apuntan a
`profiles`, y `conversation_books.seller_offer_id` / `conversation_uniforms.offer_id` y `seller_offer_id` apuntan
a la publicación (`offers` / `uniform_offers`). `app_config` (configuración general: nombre, versión) queda aparte.

## Por partes

- **Comunidad:** `schools` es la escuela; se entra con el código de invitación, que vive solo ahí. `school_members`
  dice quién es de qué escuela, su rol y su sede. `profiles` es cada familia (se crea al entrar con Google); el
  WhatsApp va aparte en `profile_contact` y nadie lo lee directo.
- **Libros:** el admin carga `grades` y `books`. Las familias solo eligen del catálogo: `offers` es Vendo y `wants`
  es Compro. `contacts` registra cada pedido de contacto.
- **Uniformes:** `uniform_items` es el catálogo (categoría, prenda, talles), colgado directo de la escuela.
  `uniform_offers` (Vendo) es una prenda de un talle, con estado y nota; `uniform_wants` (Compro) es prenda + talle.
  Coinciden cuando son la misma prenda y el mismo talle. `uniform_contacts` registra los contactos.
- **Conversaciones:** `conversations` es la charla entre un comprador y un vendedor, con libros
  (`conversation_books`) y prendas (`conversation_uniforms`) juntos. Cada lado marca lo suyo y cierra su lado.

## Reglas que no se ven en el diagrama

- Todas las tablas tienen RLS: solo se ve lo de la propia escuela y cada familia toca solo lo suyo.
- El WhatsApp solo sale por funciones `security definer` (`contact_seller`, `contact_buyer`,
  `contact_uniform_seller`, `contact_uniform_buyer`), que registran el contacto y abren o suman a la conversación.
- Una sola conversación abierta por escuela + comprador + vendedor: lo asegura `_open_conversation`, no un índice.
- Un libro no se publica dos veces por la misma familia mientras no se vendió (`offers_one_open_per_seller`);
  en `uniform_wants` no se repite familia + prenda + talle.
- Al publicar o buscar un uniforme, el talle tiene que estar en `uniform_items.sizes`.
- No se guarda en qué grado están los hijos.
