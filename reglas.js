// Cuándo vence cada cosa. Sin pantalla: entran clientes y fechas, salen vencimientos.
// Reglas generales de ARCA y de la Comisión Arbitral, sin prórrogas ni feria fiscal.
(function (raiz) {
  'use strict'
  const DIA = 864e5
  const iso = t => new Date(t).toISOString().slice(0, 10)
  const ms = s => Date.parse(s + 'T00:00:00Z')
  const sumar = (s, n) => iso(ms(s) + n * DIA)
  const dias = (a, b) => Math.round((ms(b) - ms(a)) / DIA)

  function pascua(a) {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4
    const g = Math.floor((8 * c + 13) / 25), h = (19 * b + c - e - g + 15) % 30, i = Math.floor(d / 4), k = d % 4
    const l = (32 + 2 * f + 2 * i - h - k) % 7, m = Math.floor((b + 11 * h + 19 * l) / 433)
    const mes = Math.floor((h + l - 7 * m + 90) / 25), dia = (h + l - 7 * m + 33 * mes + 19) % 32
    return iso(Date.UTC(a, mes - 1, dia))
  }

  const memoria = {}
  function feriados(a) {
    if (memoria[a]) return memoria[a]
    const p = pascua(a)
    const fijos = ['01-01', '03-24', '04-02', '05-01', '05-25', '06-20', '07-09', '12-08', '12-25'].map(x => `${a}-${x}`)
    // Martes y miércoles pasan al lunes anterior; jueves y viernes, al siguiente.
    const movibles = ['06-17', '08-17', '10-12', '11-20'].map(x => {
      const f = `${a}-${x}`, d = new Date(ms(f)).getUTCDay()
      return sumar(f, { 2: -1, 3: -2, 4: 4, 5: 3 }[d] || 0)
    })
    return (memoria[a] = new Set([...fijos, ...movibles, sumar(p, -48), sumar(p, -47), sumar(p, -2)]))
  }
  const habil = f => { const d = new Date(ms(f)).getUTCDay(); return d > 0 && d < 6 && !feriados(+f.slice(0, 4)).has(f) }
  const desde = f => { while (!habil(f)) f = sumar(f, 1); return f }

  // `dia` es el del primer grupo; cada grupo siguiente vence un día hábil después.
  // `atras` son los meses entre el período y su vencimiento.
  const TODAS = ['0123456789']
  const IMPUESTOS = [
    { id: 'autonomos', nombre: 'Autónomos', dia: 5, grupos: ['0123', '456', '789'], atras: 1 },
    { id: 'cargas', nombre: 'Cargas sociales', dia: 9, grupos: ['0123', '456', '789'], atras: 1 },
    { id: 'convenio', nombre: 'Convenio Multilateral', dia: 15, grupos: ['012', '345', '67', '89'], atras: 1 },
    { id: 'iva', nombre: 'IVA', dia: 18, grupos: ['01', '23', '45', '67', '89'], atras: 1 },
    { id: 'monotributo', nombre: 'Monotributo', dia: 20, grupos: TODAS, atras: 0 }
  ]
  const impuesto = id => IMPUESTOS.find(i => i.id === id)

  const digitos = c => (c || '').replace(/\D/g, '')
  function cuitValido(c) {
    const n = digitos(c); if (n.length !== 11) return false
    const s = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((t, p, i) => t + p * n[i], 0)
    return (11 - (s % 11)) % 11 === +n[10]
  }
  const conGuiones = c => { const n = digitos(c); return `${n.slice(0, 2)}-${n.slice(2, 10)}-${n.slice(10)}` }

  function vence(id, cuit, mes) {
    const i = impuesto(id), fin = digitos(cuit).slice(-1)
    let f = desde(`${mes}-${String(i.dia).padStart(2, '0')}`)
    for (let g = i.grupos.findIndex(x => x.includes(fin)); g > 0; g--) f = desde(sumar(f, 1))
    return f
  }
  const moverMes = (mes, n) => iso(Date.UTC(+mes.slice(0, 4), +mes.slice(5) - 1 + n, 1)).slice(0, 7)

  function vencimientos(clientes, a, b) {
    const out = []
    for (let mes = a.slice(0, 7); mes <= b.slice(0, 7); mes = moverMes(mes, 1)) {
      for (const c of clientes) for (const id of c.impuestos) {
        const fecha = vence(id, c.cuit, mes)
        if (fecha >= a && fecha <= b) out.push({ clave: `${digitos(c.cuit)}|${id}|${mes}`, cliente: c, impuesto: impuesto(id), fecha, periodo: moverMes(mes, -impuesto(id).atras) })
      }
    }
    return out.sort((x, y) => x.fecha.localeCompare(y.fecha) || x.cliente.nombre.localeCompare(y.cliente.nombre) || x.impuesto.id.localeCompare(y.impuesto.id))
  }

  const api = { iso, sumar, dias, feriados, habil, IMPUESTOS, impuesto, digitos, cuitValido, conGuiones, vence, vencimientos }
  if (typeof module !== 'undefined') module.exports = api
  else raiz.Reglas = api
})(globalThis)
