-- ============================================================================
-- Windgets · 0015_paletas_pastel.sql
-- Ocho paletas pastel (rosas, lila, menta, durazno, cielo y mantequilla) al inicio del catálogo de paletas, para que
-- los temas se vean claros y llamativos. Cumplen los tres pares de R-13 sobre el color principal: texto 7:1 o más
-- (10,6 a 13,5), secundario 3:1 o más (4,0 a 5,0). Las paletas anteriores siguen, después de las nuevas.
-- Los temas que ya guardó cada persona no cambian. Solo cambia datos: sin equivalente en docs/local/.
-- ============================================================================
UPDATE public.catalog_palette SET sort_order = sort_order + 20 WHERE sort_order < 20;

INSERT INTO public.catalog_palette (id, name, color_primary, color_secondary, color_text, sort_order) VALUES
  ('rosa-chicle',      'Rosa chicle',       '#FCE4EC', '#C2185B', '#3A1528', 1),
  ('atardecer-pastel', 'Atardecer pastel',  '#F7C6D9', '#8F3A66', '#3A1528', 2),
  ('algodon',          'Algodón de azúcar', '#FDE2F3', '#B02A7E', '#3A1030', 3),
  ('lila-nube',        'Lila nube',         '#F1E8FF', '#7B4BC7', '#2A1747', 4),
  ('menta-suave',      'Menta suave',       '#E3F6EE', '#1D7F5A', '#12352A', 5),
  ('durazno',          'Durazno',           '#FFE9DC', '#C4501F', '#4A2012', 6),
  ('cielo-bebe',       'Cielo bebé',        '#E3F1FF', '#2B72B8', '#12294A', 7),
  ('mantequilla',      'Mantequilla',       '#FFF6D6', '#8F6508', '#3D2E05', 8)
ON CONFLICT (id) DO NOTHING;
