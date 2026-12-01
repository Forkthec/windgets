-- ============================================================================
-- Windgets · seed.sql
-- Semilla del catálogo (sección 11.1) y valores por defecto. Se ejecuta después de las migraciones
-- (`supabase db reset` lo ejecuta solo). La semilla de cada cuenta NO está aquí: la crea el
-- disparador on_account_confirmed al verificar la cuenta (0003).
--
-- El backlog no fija los nombres ni la cantidad de elementos de los catálogos (H-D-10): lo que sigue es
-- una propuesta mínima y usable. Los archivos a que apuntan las rutas se cargan al bucket `catalog`.
-- ============================================================================

-- Tipografías (HE-02-HU06-ET03). Nunito es la de la plantilla por defecto (WG-MK-01); licencias abiertas.
INSERT INTO public.catalog_font (id, family_name, display_name, file_path, license, sort_order) VALUES
  ('inter',          'Inter',          'Inter',          'fonts/inter.woff2',          'OFL-1.1', 1),
  ('merriweather',   'Merriweather',   'Merriweather',   'fonts/merriweather.woff2',   'OFL-1.1', 2),
  ('poppins',        'Poppins',        'Poppins',        'fonts/poppins.woff2',        'OFL-1.1', 3),
  ('jetbrains-mono', 'JetBrains Mono', 'JetBrains Mono', 'fonts/jetbrains-mono.woff2', 'OFL-1.1', 4),
  ('nunito',         'Nunito',         'Nunito',         'fonts/nunito.woff2',         'OFL-1.1', 5)
ON CONFLICT (id) DO NOTHING;

-- Plantillas (HE-02-HU01-ET02, CA01). «default» viaja además dentro del instalador para el primer inicio y para
-- trabajar sin conexión (D-198). La plantilla por defecto es «claro», «Windgets claro» (0010; docs/rediseno.md
-- RD-94).
INSERT INTO public.catalog_template
  (id, name, thumbnail_path, bundle_path, default_background_path,
   default_color_primary, default_color_secondary, default_color_text, default_font_id, is_default, sort_order)
VALUES
  ('default', 'Windgets', 'templates/default/thumbnail.png', 'templates/default/', 'templates/default/background.jpg',
   '#201B2B', '#DC026C', '#FFFFFF', 'rubik', false, 1),
  -- P29 (0008): plantillas con los colores de sus paletas; nombres de 0010.
  ('claro',  'Windgets claro',  'templates/claro/thumbnail.png',  'templates/claro/',  'templates/claro/background.jpg',
   '#F5F0FF', '#B6A560', '#17131D', 'rubik', true, 2),
  ('oscuro', 'Windgets oscuro', 'templates/oscuro/thumbnail.png', 'templates/oscuro/', 'templates/oscuro/background.jpg',
   '#201B2B', '#5D566B', '#F8F5FF', 'rubik', false, 3)
ON CONFLICT (id) DO NOTHING;

-- Paletas (HE-02-HU07-ET02): tres colores cada una
INSERT INTO public.catalog_palette (id, name, color_primary, color_secondary, color_text, sort_order) VALUES
  -- 0015: nueve paletas pastel al inicio.
  ('petalo-palo-rosa', 'Pétalo y palo de rosa', '#FBE3EA', '#A84B5B', '#3A1823', 1),
  ('vainilla-salvia', 'Vainilla y salvia', '#FFF6E6', '#5F7A4F', '#2B3322', 2),
  ('cielo-mantequilla', 'Cielo y mantequilla', '#FFF4C9', '#3F6FB5', '#1B2A4A', 3),
  ('malva-bruma', 'Malva y bruma', '#F1E4F0', '#8A4F86', '#2D1B33', 4),
  ('rosa-polvo', 'Rosa polvo', '#F6DDD3', '#A8554C', '#3B1D18', 5),
  ('reina-rosa', 'Reina rosa', '#F4DCE7', '#B0405F', '#3A1424', 6),
  ('nenufar', 'Nenúfar', '#F7F4D5', '#1D6B73', '#0F2D2A', 7),
  ('duraznos', 'Duraznos', '#FFE5D6', '#C24E2F', '#4A1F12', 8),
  ('atardecer-pastel', 'Atardecer pastel', '#F7C6D9', '#8F3A66', '#3A1528', 9),
  ('windgets', 'Windgets',  '#00D9E2', '#DC026C', '#FFFFFF', 21),
  ('amanecer', 'Amanecer',  '#DCBA04', '#DC026C', '#121216', 22),
  ('oceano',   'Océano',    '#0B6E99', '#00D9E2', '#FFFFFF', 23),
  -- P29 (0008): cumplen los tres pares de R-13.
  ('aurora',     'Aurora',     '#0E2A3B', '#2BB3A3', '#F2FFFC', 24),
  ('bosque',     'Bosque',     '#1E3A2B', '#4F7F5C', '#F3FFF6', 25),
  ('atardecer',  'Atardecer',  '#3B1E2E', '#E0613A', '#FFF5EE', 26),
  ('lavanda',    'Lavanda',    '#EDE7FF', '#7C5CC4', '#1B1430', 27),
  ('arena',      'Arena',      '#F7EFE2', '#A07C4A', '#2A1F12', 28),
  ('medianoche', 'Medianoche', '#0B1226', '#3E63DD', '#EEF2FF', 29)
ON CONFLICT (id) DO NOTHING;

-- Colores de etiquetas y columnas (HE-08-HU02-ET05; HE-09-HU03-ET06). `gray` existe y es el
-- preseleccionado en el Formulario de columna. Los colores por defecto de las columnas iniciales
-- (gray, blue, green) son Duda/propuesta (H-D-17).
INSERT INTO public.catalog_color (id, name, hex, sort_order) VALUES
  ('gray',   'Gris',     '#8A8D98', 1),
  ('red',    'Rojo',     '#E5484D', 2),
  ('orange', 'Naranja',  '#F76B15', 3),
  ('yellow', 'Amarillo', '#DCBA04', 4),
  ('green',  'Verde',    '#30A46C', 5),
  ('cyan',   'Cian',     '#00D9E2', 6),
  ('blue',   'Azul',     '#3E63DD', 7),
  ('purple', 'Morado',   '#6604E6', 8),
  ('pink',   'Rosa',     '#DC026C', 9)
ON CONFLICT (id) DO NOTHING;

-- Catálogo de imágenes (P29, 0008): seis degradados de 3840 × 2160. El de animaciones sigue sin elementos hasta
-- que el equipo cargue los archivos y sus filas (el backlog no los define, H-D-10).
INSERT INTO public.catalog_image (id, name, storage_path, thumbnail_path, width, height, sort_order) VALUES
  ('degradado-amanecer',   'Amanecer',   'images/degradado-amanecer.jpg',   'images/degradado-amanecer-miniatura.png',   3840, 2160, 1),
  ('degradado-oceano',     'Océano',     'images/degradado-oceano.jpg',     'images/degradado-oceano-miniatura.png',     3840, 2160, 2),
  ('degradado-bosque',     'Bosque',     'images/degradado-bosque.jpg',     'images/degradado-bosque-miniatura.png',     3840, 2160, 3),
  ('degradado-lavanda',    'Lavanda',    'images/degradado-lavanda.jpg',    'images/degradado-lavanda-miniatura.png',    3840, 2160, 4),
  ('degradado-medianoche', 'Medianoche', 'images/degradado-medianoche.jpg', 'images/degradado-medianoche-miniatura.png', 3840, 2160, 5),
  ('degradado-atardecer',  'Atardecer',  'images/degradado-atardecer.jpg',  'images/degradado-atardecer-miniatura.png',  3840, 2160, 6)
ON CONFLICT (id) DO NOTHING;

-- Animaciones del catálogo (0014): webm de 320 × 180 y 5 s en bucle (HE-04-HU09).
INSERT INTO public.catalog_animation (id, name, storage_path, thumbnail_path, format, sort_order) VALUES
  ('degradado-cian',     'Degradado cian',     'animations/01.webm', 'animations/01.png', 'webm', 1),
  ('degradado-dorado',   'Degradado dorado',   'animations/02.webm', 'animations/02.png', 'webm', 2),
  ('degradado-oceano',   'Degradado océano',   'animations/03.webm', 'animations/03.png', 'webm', 3)
ON CONFLICT (id) DO NOTHING;

-- Versión de los catálogos (D-198). Se inserta al final: los disparadores de arriba solo actualizan
-- una fila que ya exista.
INSERT INTO public.catalog_meta (id, version) VALUES (1, 1) ON CONFLICT (id) DO NOTHING;
