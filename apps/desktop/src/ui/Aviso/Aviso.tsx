export interface AvisoProps {
  /** Qué ocurrió y qué puede hacer el usuario (RT-04). El texto lo define la HU. */
  texto: string;
  /** El `data-testid` de la franja (la tabla «capa → `data-testid`» de cada spec). */
  testId?: string;
}

// Arriba de la pantalla, sección, widget o paso afectado; no bloquea el resto de la aplicación.
export function Aviso({ texto, testId }: AvisoProps) {
  return (
    <div className="wg-aviso" role="alert" data-testid={testId}>
      {texto}
    </div>
  );
}
