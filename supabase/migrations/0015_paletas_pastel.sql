-- ============================================================================
-- Windgets · 0015_paletas_pastel.sql
-- Nueve paletas pastel, inspiradas en tableros de paletas de Pinterest elegidos por la persona (pétalo y palo de
-- rosa, vainilla y salvia, cielo y mantequilla, malva y bruma, rosa polvo, reina rosa, nenúfar, duraznos y el
-- atardecer pastel), al inicio del catálogo de paletas. Cumplen los tres pares de R-13 sobre el color principal:
-- texto 7:1 o más (10,6 a 13,2) y secundario 3:1 o más (3,9 a 5,5). Las paletas anteriores siguen, después.
-- Los temas que ya guardó cada persona no cambian. Solo cambia datos: sin equivalente en docs/local/.
-- ============================================================================
UPDATE public.catalog_palette SET sort_order = sort_order + 20 WHERE sort_order < 20;

INSERT INTO public.catalog_palette (id, name, color_primary, color_secondary, color_text, sort_order) VALUES
  ('petalo-palo-rosa', 'Pétalo y palo de rosa', '#FBE3EA', '#A84B5B', '#3A1823', 1),
  ('vainilla-salvia', 'Vainilla y salvia', '#FFF6E6', '#5F7A4F', '#2B3322', 2),
  ('cielo-mantequilla', 'Cielo y mantequilla', '#FFF4C9', '#3F6FB5', '#1B2A4A', 3),
  ('malva-bruma', 'Malva y bruma', '#F1E4F0', '#8A4F86', '#2D1B33', 4),
  ('rosa-polvo', 'Rosa polvo', '#F6DDD3', '#A8554C', '#3B1D18', 5),
  ('reina-rosa', 'Reina rosa', '#F4DCE7', '#B0405F', '#3A1424', 6),
  ('nenufar', 'Nenúfar', '#F7F4D5', '#1D6B73', '#0F2D2A', 7),
  ('duraznos', 'Duraznos', '#FFE5D6', '#C24E2F', '#4A1F12', 8),
  ('atardecer-pastel', 'Atardecer pastel', '#F7C6D9', '#8F3A66', '#3A1528', 9)
ON CONFLICT (id) DO NOTHING;
