// Todo inventado. Los CUIT tienen un dígito verificador correcto, pero una numeración que no se asigna.
(function (raiz) {
  'use strict'
  const EQUIPO = ['Ana', 'Bruno', 'Carla']
  const c = (nombre, cuit, responsable, empleados, ...impuestos) => ({ nombre, cuit, responsable, empleados, impuestos })
  const CLIENTES = [
    c('Panadería Ejemplar SRL', '30-00000101-1', 'Ana', 6, 'iva', 'cargas'),
    c('Ferretería Muestra SA', '30-00000105-4', 'Bruno', 9, 'iva', 'cargas', 'convenio'),
    c('Kiosco Ficticio', '27-00000117-7', 'Carla', 0, 'monotributo'),
    c('Transportes Supuesto SA', '30-00000120-8', 'Ana', 14, 'iva', 'cargas', 'convenio'),
    c('Consultorio Inventado', '20-00000134-2', 'Bruno', 0, 'iva', 'autonomos'),
    c('Librería Imaginaria', '27-00000135-5', 'Carla', 1, 'monotributo', 'cargas'),
    c('Viñedos del Ejemplo SA', '30-00000138-0', 'Ana', 22, 'iva', 'cargas', 'convenio'),
    c('Taller Hipotético', '20-00000153-9', 'Bruno', 2, 'iva', 'autonomos', 'cargas'),
    c('Club Modelo', '30-00000159-3', 'Carla', 5, 'cargas'),
    c('Distribuidora Demo SRL', '30-00000166-6', 'Ana', 7, 'iva', 'cargas', 'convenio'),
    c('Peluquería Simulada', '27-00000167-3', 'Carla', 0, 'monotributo'),
    c('Constructora Prototipo SA', '30-00000174-7', 'Bruno', 11, 'iva', 'cargas')
  ]

  // La planilla de enero de 2027. Cada celda es [texto, color, número de error].
  const COLUMNAS = ['CLIENTE', 'CUIT', 'RESP', 'EMPL', 'AUTONOMOS', 'CARGAS SOC', 'CONV MULT', 'IVA', 'MONOT', 'OBS']
  const CLAVES = [null, null, null, null, 'autonomos', 'cargas', 'convenio', 'iva', 'monotributo', null]
  const PLANILLA = [
    ['Panaderia Ejemplar', '30-00000101-1', 'ana', '6', '', ['11/1 OK', 'v'], '', '18/1', '', ''],
    ['FERRETERIA MUESTRA', ['30-00000105-9', '', 1], 'Bruno', '9', '', ['12/1 listo', 'v', 4], '18/1', '20/1', '', 'pedir extractos'],
    ['Kiosco Ficticio', '27-00000117-7', 'Carla', '', '', '', '', '', '20/1', ''],
    ['Transportes Supuesto', '30-00000120-8', 'ANA', '14', '', ['13/1', 'v', 4], '20/1', '22/1', '', ''],
    ['Consultorio Inventado', '20-00000134-2', 'Bruno', '', ['5/1 ok', 'v'], '', '', '19/1', '', 'debe honorarios'],
    ['libreria imaginaria', '27-00000135-5', 'carla', '1', '', ['12/1 presentado', 'v', 4], '', '', '20/1', ''],
    ['Viñedos del Ejemplo', '30-00000138-0', 'Ana', '22', '', ['11/1 OK', 'v'], '15/1', ['18/12', 'a', 2], '', ''],
    ['Taller Hipotetico', '20-00000153-9', 'Bruno', '2', ['7/1 OK', 'v'], ['', '', 3], '', '22/1', '', ''],
    ['Club Modelo', '30-00000159-3', 'Carla', '5', '', ['11/1 si', 'v', 4], '', '', '', 'cambió tesorero'],
    ['Distribuidora Demo', '30-00000166-6', 'ana?', '7', '', ['12/1', 'a'], '19/1', '21/1', '', ''],
    ['Peluqueria Simulada', '27-00000167-3', 'Carla', '', '', '', '', '', '20/1', ''],
    ['Constructora Prototipo', '30-00000174-7', 'Bruno', '11', '', ['13/1 OK', 'v'], '', '21/1', '', 'VER CON BRUNO']
  ].map(f => f.map(x => (Array.isArray(x) ? { texto: x[0], color: x[1], error: x[2] } : { texto: x })))

  const ERRORES = [
    { titulo: 'Un CUIT con el último dígito mal', texto: 'El de Ferretería Muestra termina en 4, no en 9. Con ese número se calculan casi todas sus fechas.', arreglo: 'El sistema controla el dígito verificador y no deja guardar un CUIT equivocado.' },
    { titulo: 'Una fecha que quedó de diciembre', texto: 'El IVA de Viñedos del Ejemplo dice 18/12. Alguien copió la hoja del mes anterior y esa celda no se cambió.', arreglo: 'Las fechas salen del CUIT y del calendario. Nadie las escribe.' },
    { titulo: 'Empleados sin cargas sociales', texto: 'Taller Hipotético tiene 2 empleados y la celda está vacía. No se sabe si no corresponde o si se olvidó.', arreglo: 'Cada cliente tiene sus impuestos marcados, y si hay empleados sin cargas sociales, avisa.' },
    { titulo: 'Cuatro formas de decir que está presentado', texto: '“OK”, “listo”, “presentado” y “si”. A veces solo queda el color verde, sin decir quién ni cuándo.', arreglo: 'Se marca con un botón, y quedan la fecha y la persona.' }
  ]

  const api = { EQUIPO, CLIENTES, COLUMNAS, CLAVES, PLANILLA, ERRORES }
  if (typeof module !== 'undefined') module.exports = api
  else raiz.Datos = api
})(globalThis)
