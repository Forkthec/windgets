// docs/rediseno.md RD-194 (Figma 203:6607 y 203:6696): el ícono de cada widget, 18 × 18 en el color del texto.
const TRAZOS: Record<string, string> = {
  clock: 'M9 2.2a6.8 6.8 0 1 0 0 13.6a6.8 6.8 0 1 0 0-13.6ZM9 5.4V9l2.6 1.6',
  calendar: 'M2.3 3.8H15.7V15.8H2.3V3.8ZM2.3 7.6H15.7M5.9 1.8V5.4M12.1 1.8V5.4',
  daily_tasks: 'M2.4 4.6l1.3 1.3L6 3.6M2.4 12.4l1.3 1.3L6 11.4M8.6 5H15.8M8.6 13H15.8',
  kanban: 'M2.6 2.8V15.2M7 2.8V11M11.4 2.8V15.2M15.6 2.8V8',
  weather: 'M5.2 14.4a3.4 3.4 0 0 1-.3-6.8a4.6 4.6 0 0 1 8.9 1.1a2.9 2.9 0 0 1-.5 5.7H5.2Z',
  news: 'M2.4 3H15.6V15H2.4V3ZM5 6.2H13M5 9H9M5 11.8H9M11.4 9H13V11.8H11.4V9Z',
  static_image: 'M2.4 3H15.6V15H2.4V3ZM2.4 12.4L6.6 8.4L10 11.6L12 9.8L15.6 13M12 6.2h.1',
  image_carousel: 'M5 3.4H13V14.6H5V3.4ZM2.2 5.4V12.6M15.8 5.4V12.6',
  animation: 'M9 2.4L10.6 7.4L15.6 9L10.6 10.6L9 15.6L7.4 10.6L2.4 9L7.4 7.4L9 2.4Z',
  text: 'M3.4 5V3.4H14.6V5M9 3.4V14.6M6.8 14.6H11.2',
  music_player:
    'M7 13V3.8L15 2.4V11.6M7 13a2 2 0 1 1-4 0a2 2 0 1 1 4 0ZM15 11.6a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z',
  windi: 'M2.4 2.8H15.6V12.4H8L4 15.6V12.4H2.4V2.8Z',
};

export function IconoDeWidget({ tipo }: { tipo: string }) {
  return (
    <span className="wg-icono-widget" data-tipo={tipo} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path
          d={TRAZOS[tipo] ?? 'M3 3H15V15H3V3Z'}
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
