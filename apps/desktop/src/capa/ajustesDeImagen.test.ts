import { describe, expect, it } from 'vitest';
import { desenfoque, velo } from './ajustesDeImagen';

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
