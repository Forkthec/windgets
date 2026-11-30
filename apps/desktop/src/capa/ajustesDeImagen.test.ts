import { describe, expect, it } from 'vitest';
import { desenfoque, formaDelWidget, velo } from './ajustesDeImagen';

describe('PW-07 · Ajustes de la imagen de fondo', () => {
  it('sin oscurecer ni desenfocar no cambia nada', () => {
    expect(velo(0)).toBeNull();
    expect(desenfoque(0)).toEqual({});
  });

  it('oscurece con negro al porcentaje y desenfoca en píxeles', () => {
    expect(velo(45)).toMatchObject({ background: 'rgb(0 0 0 / 45%)' });
    expect(desenfoque(2)).toMatchObject({ filter: 'blur(2px)' });
  });
});

describe('PW-13 · Forma de los widgets', () => {
  it('cada forma tiene su radio y la sombra es opcional', () => {
    expect(formaDelWidget('rectas', false)).toEqual({ borderRadius: 0 });
    expect(formaDelWidget('redondas', true)).toMatchObject({ borderRadius: 22 });
    expect(formaDelWidget('suaves', true).boxShadow).toBe(
      '1.3px 1.3px 0 var(--wg-borde), 0 8px 22px rgb(0 0 0 / 14%)',
    );
  });
});
