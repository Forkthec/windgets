ALTER TABLE public.theme
  ADD COLUMN widget_shape text NOT NULL DEFAULT 'suaves' CHECK (widget_shape IN ('rectas', 'suaves', 'redondas')),
  ADD COLUMN widget_shadow boolean NOT NULL DEFAULT false,
  ADD COLUMN background_dim smallint NOT NULL DEFAULT 0 CHECK (background_dim IN (0, 15, 30, 45, 60)),
  ADD COLUMN background_blur_px smallint NOT NULL DEFAULT 0 CHECK (background_blur_px IN (0, 2, 4));

ALTER TABLE public.applied_theme
  ADD COLUMN widget_shape text NOT NULL DEFAULT 'suaves' CHECK (widget_shape IN ('rectas', 'suaves', 'redondas')),
  ADD COLUMN widget_shadow boolean NOT NULL DEFAULT false,
  ADD COLUMN background_dim smallint NOT NULL DEFAULT 0 CHECK (background_dim IN (0, 15, 30, 45, 60)),
  ADD COLUMN background_blur_px smallint NOT NULL DEFAULT 0 CHECK (background_blur_px IN (0, 2, 4));

ALTER TABLE public.theme_widget
  ADD COLUMN appearance_mode text NOT NULL DEFAULT 'theme' CHECK (appearance_mode IN ('theme', 'palette', 'free')),
  ADD COLUMN appearance_palette_id text REFERENCES public.catalog_palette(id),
  ADD COLUMN appearance_color_primary text CHECK (appearance_color_primary ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN appearance_color_secondary text CHECK (appearance_color_secondary ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN appearance_color_text text CHECK (appearance_color_text ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN opacity_pct smallint NOT NULL DEFAULT 0 CHECK (opacity_pct IN (0, 25, 50, 75, 100)),
  ADD COLUMN font_size_override text CHECK (font_size_override IN ('small', 'medium', 'large')),
  ADD COLUMN clock_hour_cycle text NOT NULL DEFAULT 'h23' CHECK (clock_hour_cycle IN ('h23', 'h12')),
  ADD COLUMN calendar_week_start text NOT NULL DEFAULT 'monday' CHECK (calendar_week_start IN ('monday', 'sunday')),
  ADD CHECK (appearance_mode <> 'free' OR (appearance_color_primary IS NOT NULL AND appearance_color_secondary IS NOT NULL AND appearance_color_text IS NOT NULL));

ALTER TABLE public.user_preference
  ADD COLUMN app_density text NOT NULL DEFAULT 'compact' CHECK (app_density IN ('compact', 'comfortable'));

CREATE OR REPLACE FUNCTION public._sync_fields(p_kind text) RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = public, pg_temp AS $$
  SELECT CASE p_kind
    WHEN 'user_preference' THEN ARRAY['board_card_view','app_density']
    WHEN 'kanban_column'   THEN ARRAY['name','color_id','role','position']
    WHEN 'card'            THEN ARRAY['type','title','description','priority','due_date','column_id','position',
                                      'previous_column_id','completed_on','scheduled_date','scheduled_hour']
    WHEN 'label'           THEN ARRAY['name','color_id']
    WHEN 'card_label'      THEN ARRAY['card_id','label_id']
    WHEN 'uploaded_image'  THEN ARRAY['storage_path','mime_type','extension','size_bytes','width','height','sha256']
    WHEN 'theme'           THEN ARRAY['name','template_id','background_source','background_catalog_image_id',
                                      'background_uploaded_image_id','color_primary','color_secondary','color_text',
                                      'palette_id','font_id','font_size','last_modified_at',
                                      'widget_shape', 'widget_shadow', 'background_dim', 'background_blur_px']
    WHEN 'applied_theme'   THEN ARRAY['theme_id','template_id','background_source','background_catalog_image_id',
                                      'background_uploaded_image_id','color_primary','color_secondary','color_text',
                                      'font_id','font_size','applied_at',
                                      'widget_shape', 'widget_shadow', 'background_dim', 'background_blur_px']
    WHEN 'widget'          THEN ARRAY['type','is_default','weather_city','weather_geo_id','weather_latitude',
                                      'weather_longitude','text_content','static_image_source',
                                      'static_catalog_image_id','static_uploaded_image_id','animation_id',
                                      'carousel_interval_seconds']
    WHEN 'theme_widget'    THEN ARRAY['theme_id','widget_id','is_active','x','y','width','height','ref_width','ref_height',
                                      'appearance_mode', 'appearance_palette_id', 'appearance_color_primary',
                                      'appearance_color_secondary', 'appearance_color_text', 'opacity_pct',
                                      'font_size_override', 'clock_hour_cycle', 'calendar_week_start']
    WHEN 'widget_carousel_item' THEN ARRAY['widget_id','source','catalog_image_id','uploaded_image_id','position']
  END
$$;
