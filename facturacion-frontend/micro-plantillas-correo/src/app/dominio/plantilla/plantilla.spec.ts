import {
  ASUNTO_MAXIMO, ERROR_ASUNTO_LARGO, ERROR_ASUNTO_OBLIGATORIO, ERROR_HTML_LARGO, ERROR_HTML_OBLIGATORIO, ERROR_TEXTO_LARGO, HTML_MAXIMO,
  TEXTO_MAXIMO, TIPOS_PLANTILLA, normalizarPlantilla, obtenerNombreTipo, obtenerTextoAccion, validarPlantilla,
  type DatosPlantilla,
} from './plantilla';

const VALIDA: DatosPlantilla = { asunto: 'Su {{tipoComprobante}}', cuerpoHtml: '<p>Hola {{nombreReceptor}}</p>', cuerpoTexto: '', activa: true };

describe('plantilla', () => {
  it('deberia aceptar una plantilla con asunto y cuerpo HTML', () => {
    expect(validarPlantilla(VALIDA)).toEqual([]);
  });

  it('deberia exigir asunto y cuerpo HTML', () => {
    expect(validarPlantilla({ ...VALIDA, asunto: '  ', cuerpoHtml: '' })).toEqual([ERROR_ASUNTO_OBLIGATORIO, ERROR_HTML_OBLIGATORIO]);
  });

  it('deberia rechazar textos mas largos que los de la API', () => {
    const larga = {
      ...VALIDA,
      asunto: 'a'.repeat(ASUNTO_MAXIMO + 1),
      cuerpoHtml: 'b'.repeat(HTML_MAXIMO + 1),
      cuerpoTexto: 'c'.repeat(TEXTO_MAXIMO + 1),
    };
    expect(validarPlantilla(larga)).toEqual([ERROR_ASUNTO_LARGO, ERROR_HTML_LARGO, ERROR_TEXTO_LARGO]);
  });

  it('deberia quitar los espacios de los extremos', () => {
    expect(normalizarPlantilla({ asunto: ' A ', cuerpoHtml: ' <p>x</p> ', cuerpoTexto: ' t ', activa: false })).toEqual({
      asunto: 'A', cuerpoHtml: '<p>x</p>', cuerpoTexto: 't', activa: false,
    });
  });

  it('deberia nombrar cada tipo y cada accion del historial', () => {
    expect(TIPOS_PLANTILLA.map(obtenerNombreTipo).every((nombre) => nombre.length > 0)).toBe(true);
    expect(obtenerNombreTipo('NOTA_CREDITO')).toBe('Nota de crédito');
    expect(obtenerTextoAccion('ELIMINADA')).toBe('Eliminada');
    expect(obtenerTextoAccion('REEMPLAZADA')).toBe('Reemplazada');
  });
});
