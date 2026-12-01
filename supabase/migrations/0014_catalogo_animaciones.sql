-- ============================================================================
-- Windgets · 0014_catalogo_animaciones.sql
-- Catálogo de animaciones (HE-04-HU09): tres animaciones webm de 320 × 180 y 5 s en bucle. Antes la tabla
-- catalog_animation llegaba vacía y «Agregar widget > Animación» no ofrecía nada (docs/DUDAS.md P00).
-- ANTES de aplicarla en la nube, los archivos deben estar en el bucket `catalog` (animations/01.webm a 03.webm y
-- animations/01.png a 03.png; están en apps/desktop/assets/catalog/animations/): una fila sin su archivo deja la
-- miniatura y la reproducción vacías.
-- Solo cambia datos, no el esquema: no tiene equivalente en docs/local/. En una base nueva corre antes que
-- seed.sql; la semilla crea las filas con los mismos valores. El disparador trg_bump_catalog_version sube
-- catalog_meta.version, así los clientes descargan el cambio.
-- ============================================================================
INSERT INTO public.catalog_animation (id, name, storage_path, thumbnail_path, format, sort_order) VALUES
  ('degradado-cian',     'Degradado cian',     'animations/01.webm', 'animations/01.png', 'webm', 1),
  ('degradado-dorado',   'Degradado dorado',   'animations/02.webm', 'animations/02.png', 'webm', 2),
  ('degradado-oceano',   'Degradado océano',   'animations/03.webm', 'animations/03.png', 'webm', 3)
ON CONFLICT (id) DO NOTHING;
