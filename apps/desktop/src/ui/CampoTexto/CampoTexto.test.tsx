import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CampoTexto } from './CampoTexto';

describe('Campo de texto', () => {
  it('Campo de texto muestra el mensaje de campo y marca el error', () => {
    render(
      <CampoTexto etiqueta="Nombre" valor="" alCambiar={() => {}} mensaje="Este campo es obligatorio." />,
    );
    expect(screen.getByLabelText('Nombre').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Este campo es obligatorio.')).toBeTruthy();
  });

  // docs/rediseno.md RD-10 y RD-11.
  it('RD-10: el contador muestra los caracteres escritos sobre el máximo sin cortar lo escrito', () => {
    const { rerender } = render(<CampoTexto etiqueta="Alias" valor="" alCambiar={() => {}} maximo={30} />);
    expect(screen.getByText('0/30')).toBeTruthy();
    rerender(<CampoTexto etiqueta="Alias" valor={'a'.repeat(31)} alCambiar={() => {}} maximo={30} />);
    expect(screen.getByText('31/30')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Alias').value).toHaveLength(31);
  });

  it('RD-11: la ayuda fija describe el campo junto al mensaje y la marca de obligatorio no cambia la etiqueta', () => {
    render(
      <CampoTexto
        etiqueta="Contraseña"
        valor=""
        alCambiar={() => {}}
        obligatorio
        ayuda="8 a 64 caracteres con al menos una mayúscula, una minúscula y un número."
        mensaje="Este campo es obligatorio."
      />,
    );
    const campo = screen.getByLabelText('Contraseña');
    expect(campo.getAttribute('aria-required')).toBe('true');
    const descritoPor = (campo.getAttribute('aria-describedby') ?? '').split(' ');
    const textos = descritoPor.map((id) => document.getElementById(id)?.textContent);
    expect(textos).toEqual([
      '8 a 64 caracteres con al menos una mayúscula, una minúscula y un número.',
      'Este campo es obligatorio.',
    ]);
    expect(document.querySelector('.wg-campo__etiqueta--obligatoria')).toBeTruthy();
  });
});

describe('MB-11 · Estados del campo', () => {
  it('reposo: sin error ni mensaje, y el marcador se pasa tal cual', () => {
    render(<CampoTexto etiqueta="Título" valor="" alCambiar={() => {}} placeholder="Escribe un título" />);
    const campo = screen.getByLabelText('Título');
    expect(campo.getAttribute('aria-invalid')).toBeNull();
    expect(campo.getAttribute('placeholder')).toBe('Escribe un título');
    expect(document.querySelector('.wg-campo__mensaje')).toBeNull();
  });

  it('error: `aria-invalid`, el mensaje literal bajo el campo y el ícono de alerta oculto al lector', () => {
    render(<CampoTexto etiqueta="Título" valor="" alCambiar={() => {}} mensaje="Escribe el título." />);
    const campo = screen.getByLabelText('Título');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    const mensaje = document.getElementById(campo.getAttribute('aria-describedby') ?? '') as HTMLElement;
    expect(mensaje.textContent).toBe('Escribe el título.');
    const icono = mensaje.querySelector('svg.wg-icono');
    expect(icono?.getAttribute('aria-hidden')).toBe('true');
  });

  it('deshabilitado: el campo no se puede editar', () => {
    render(<CampoTexto etiqueta="Título" valor="Hola" alCambiar={() => {}} disabled />);
    expect(screen.getByLabelText<HTMLInputElement>('Título').disabled).toBe(true);
  });
});
