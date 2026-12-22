-- Dos garantías que hasta ahora solo daba el cliente:
--   1) Un resaltado solo puede apuntar a una colección de SU MISMO usuario.
--      RLS comprueba el `user_id` del resaltado, pero no el de la colección.
--   2) El nombre de una colección tiene entre 1 y 80 caracteres (como el formulario).
--
-- Si ya hubiera filas que lo incumplen, la migración falla entera y no cambia nada.

-- La FK compuesta necesita una clave única sobre las columnas referenciadas.
alter table collections
  add constraint collections_id_user_id_key unique (id, user_id);

-- `set null (collection_id)`: al borrar la colección se suelta el resaltado sin
-- tocar `user_id`, que es not null.
alter table highlights
  drop constraint highlights_collection_id_fkey,
  add constraint highlights_collection_owner_fkey
    foreign key (collection_id, user_id)
    references collections (id, user_id)
    on delete set null (collection_id);

-- Índice que cubre la FK nueva; el de solo `collection_id` queda redundante.
create index highlights_collection_owner_idx on highlights (collection_id, user_id);
drop index highlights_collection_id_idx;

alter table collections
  add constraint collections_name_length_check check (char_length(name) between 1 and 80);
