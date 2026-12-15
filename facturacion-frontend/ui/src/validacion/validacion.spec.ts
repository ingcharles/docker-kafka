import '@angular/compiler';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { exigirFormularioValido } from './formulario';
import { MENSAJE_CORREO, MENSAJE_FORMATO, MENSAJE_INVALIDO, MENSAJE_OBLIGATORIO, describirErrorCampo } from './mensajes-validacion';
import { conFormato, esObligatorio, obligatorio, obligatorioSi } from './validadores';

describe('describirErrorCampo', () => {
  it('deberia devolver null si el control no tiene errores', () => {
    expect(describirErrorCampo(null)).toBeNull();
  });

  it('deberia describir los errores comunes de Angular en espanol', () => {
    expect(describirErrorCampo({ required: true })).toBe(MENSAJE_OBLIGATORIO);
    expect(describirErrorCampo({ email: true })).toBe(MENSAJE_CORREO);
    expect(describirErrorCampo({ pattern: {} })).toBe(MENSAJE_FORMATO);
    expect(describirErrorCampo({ maxlength: { requiredLength: 5 } })).toBe('Escribe hasta 5 caracteres.');
    expect(describirErrorCampo({ minlength: { requiredLength: 3 } })).toBe('Escribe al menos 3 caracteres.');
    expect(describirErrorCampo({ min: { min: 1 } })).toBe('El valor mínimo es 1.');
    expect(describirErrorCampo({ max: { max: 9 } })).toBe('El valor máximo es 9.');
    expect(describirErrorCampo({ otro: true })).toBe(MENSAJE_INVALIDO);
  });

  it('deberia mostrar el mensaje que trae un validador propio', () => {
    expect(describirErrorCampo({ formato: { mensaje: 'Debe tener 13 dígitos.' } })).toBe('Debe tener 13 dígitos.');
  });
});

describe('validadores', () => {
  it('deberia tratar un texto de solo espacios y un null como vacios', () => {
    expect(new FormControl('   ', obligatorio).valid).toBe(false);
    expect(new FormControl<number | null>(null, obligatorio).valid).toBe(false);
    expect(new FormControl('a', obligatorio).valid).toBe(true);
    expect(new FormControl(0, obligatorio).valid).toBe(true);
  });

  it('deberia exigir el valor solo cuando la condicion se cumple', () => {
    let exigir = false;
    const control = new FormControl('', obligatorioSi(() => exigir));
    expect(control.valid).toBe(true);
    exigir = true;
    control.updateValueAndValidity();
    expect(control.valid).toBe(false);
  });

  it('deberia validar el formato sin exigir el valor', () => {
    const control = new FormControl('', conFormato(/^\d{13}$/, 'Debe tener 13 dígitos.'));
    expect(control.valid).toBe(true);
    control.setValue('123');
    expect(control.errors).toEqual({ formato: { mensaje: 'Debe tener 13 dígitos.' } });
    control.setValue('1234567890123');
    expect(control.valid).toBe(true);
  });

  it('deberia reconocer un campo obligatorio con cualquiera de los dos validadores', () => {
    expect(esObligatorio(new FormControl('', obligatorio))).toBe(true);
    expect(esObligatorio(new FormControl('', Validators.required))).toBe(true);
    expect(esObligatorio(new FormControl(''))).toBe(false);
    expect(esObligatorio(null)).toBe(false);
  });
});

describe('exigirFormularioValido', () => {
  it('deberia marcar los campos como tocados y rechazar un formulario con errores', () => {
    const formulario = new FormGroup({ nombre: new FormControl('', obligatorio), nota: new FormControl('') });
    expect(exigirFormularioValido(formulario)).toBe(false);
    expect(formulario.controls.nombre.touched).toBe(true);
    expect(formulario.controls.nombre.invalid).toBe(true);
  });

  it('deberia aceptar un formulario valido', () => {
    const formulario = new FormGroup({ nombre: new FormControl('Ana', obligatorio) });
    expect(exigirFormularioValido(formulario)).toBe(true);
  });

  it('deberia llevar el foco al primer campo invalido', () => {
    let enfocado = false;
    const raiz = { querySelector: () => ({ focus: () => (enfocado = true) }) } as unknown as ParentNode;
    const formulario = new FormGroup({ nombre: new FormControl('', obligatorio) });
    exigirFormularioValido(formulario, raiz);
    expect(enfocado).toBe(true);
  });
});
