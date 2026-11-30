import textos from '@/types/messages.es.json';

/** C-6 (EC-09): el widget dice que no pudo leer sus datos. */
export function WidgetNoCarga() {
  return (
    <p role="alert" data-testid="widget-no-carga">
      {textos.WIDGET_NO_CARGA}
    </p>
  );
}
