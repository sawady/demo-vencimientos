(function () {
  'use strict'
  const R = Reglas, D = Datos, GUARDADO = 'demo-vencimientos'
  const $ = id => document.getElementById(id)
  const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(h => h != null && h !== false)); return n }
  const boton = (texto, onclick, className = 'texto') => el('button', { type: 'button', textContent: texto, onclick, className })
  const formato = (f, o) => new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { ...o, timeZone: 'UTC' })
  const corta = f => formato(f, { day: 'numeric', month: 'short' })
  const larga = f => formato(f, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
  const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
  const ahora = new Date(), hoy = R.iso(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()))
  const DESDE = R.sumar(hoy, -31), HASTA = R.sumar(hoy, 31)

  let estado, vista = { cual: 'pendientes', responsable: '', impuesto: '', cliente: '' }, nuevos = new Set(), editando = null

  // El ejemplo arranca con lo viejo presentado, dos cosas vencidas y algo adelantado.
  function sembrar() {
    const clientes = structuredClone(D.CLIENTES), todos = R.vencimientos(clientes, DESDE, HASTA), presentados = {}
    const pasados = todos.filter(v => v.fecha < hoy), olvidados = new Set()
    for (const v of [...pasados].reverse()) if (olvidados.size < 2 && ![...olvidados].some(o => o.cliente === v.cliente || o.impuesto === v.impuesto)) olvidados.add(v)
    const marcar = (v, f) => { while (!R.habil(f)) f = R.sumar(f, -1); presentados[v.clave] = { fecha: f, quien: v.cliente.responsable } }
    for (const v of pasados) if (!olvidados.has(v)) marcar(v, R.sumar(v.fecha, -1 - (v.cliente.empleados % 3)))
    todos.filter(v => v.fecha >= hoy).slice(0, 5).filter((_, i) => i % 3 === 1).forEach(v => marcar(v, R.sumar(hoy, -1)))
    return { sembrado: hoy, clientes, presentados }
  }
  function abrir() {
    try { const g = JSON.parse(localStorage.getItem(GUARDADO)); if (g && R.dias(g.sembrado, hoy) <= 7 && R.dias(g.sembrado, hoy) >= 0) return g } catch {}
    return sembrar()
  }
  const guardar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(estado)) } catch {} }
  const avisar = (texto, ...extra) => $('mensaje').replaceChildren(...(texto ? [texto, ...extra] : []))

  // ---------- Agenda ----------
  function dibujarAgenda() {
    const v = vista, busca = v.cliente.trim().toLocaleLowerCase('es')
    const visibles = R.vencimientos(estado.clientes, DESDE, HASTA).filter(x =>
      (!v.responsable || x.cliente.responsable === v.responsable) && (!v.impuesto || x.impuesto.id === v.impuesto) && (!busca || x.cliente.nombre.toLocaleLowerCase('es').includes(busca)))
    const hecho = x => estado.presentados[x.clave]
    const grupos = { pendientes: visibles.filter(x => !hecho(x)), vencidos: visibles.filter(x => !hecho(x) && x.fecha < hoy), presentados: visibles.filter(hecho) }
    $('estados').replaceChildren(...[['pendientes', 'Pendientes'], ['vencidos', 'Vencidos'], ['presentados', 'Presentados']].map(([id, t]) => {
      const b = boton(`${t} (${grupos[id].length})`, () => { vista.cual = id; nuevos.clear(); dibujarAgenda() }, id === 'vencidos' && grupos[id].length ? 'alerta' : '')
      b.setAttribute('aria-pressed', v.cual === id); return b
    }))
    // Lo recién presentado se queda a la vista, con su sello, hasta cambiar de filtro.
    let lista = v.cual === 'presentados' ? grupos.presentados : visibles.filter(x => grupos[v.cual].includes(x) || nuevos.has(x.clave) && (v.cual === 'pendientes' || x.fecha < hoy))
    if (v.cual === 'presentados') lista = [...lista].reverse()
    const dias = new Map(); for (const x of lista) dias.set(x.fecha, [...(dias.get(x.fecha) || []), x])
    $('lista').replaceChildren(...(dias.size ? [...dias].map(([f, xs]) => dibujarDia(f, xs)) : [el('p', { className: 'vacio', textContent: { pendientes: 'No queda nada pendiente con estos filtros.', vencidos: 'No hay nada vencido.', presentados: 'Todavía no se presentó nada con estos filtros.' }[v.cual] })]))
  }

  function dibujarDia(f, xs) {
    const n = R.dias(hoy, f), falta = xs.some(x => !estado.presentados[x.clave])
    const cuando = !falta ? '' : n < 0 ? `Venció hace ${cuantos(-n, 'día', 'días')}` : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `Faltan ${n} días`
    return el('section', { className: 'dia' + (n < 0 && falta ? ' vencido' : '') },
      el('h3', {}, el('b', { textContent: corta(f) }), el('span', { textContent: formato(f, { weekday: 'long' }) }), cuando && el('span', { className: 'cuando', textContent: cuando })),
      el('ul', {}, ...xs.map(dibujarFila)))
  }

  function dibujarFila(x) {
    const p = estado.presentados[x.clave], nombre = `${x.impuesto.nombre} de ${x.cliente.nombre}`
    const li = el('li', {}, el('div', {}, el('strong', { textContent: x.cliente.nombre }), el('small', { textContent: `${x.impuesto.nombre} de ${formato(x.periodo + '-01', { month: 'long' })}` })),
      el('small', { textContent: x.cliente.responsable }), el('div', { className: 'acciones' }))
    const cambiar = marcado => {
      if (marcado) { estado.presentados[x.clave] = { fecha: hoy, quien: x.cliente.responsable }; nuevos.add(x.clave) } else { delete estado.presentados[x.clave]; nuevos.delete(x.clave) }
      guardar(); avisar(''); dibujarAgenda()
      document.querySelector(`[data-clave="${CSS.escape(x.clave)}"]`)?.focus()
    }
    const accion = p ? boton('Deshacer', () => cambiar(false)) : boton('Marcar presentado', () => cambiar(true), 'marcar')
    accion.dataset.clave = x.clave; accion.setAttribute('aria-label', `${accion.textContent}: ${nombre}`)
    if (p) li.lastChild.append(accion, el('span', { className: 'sello' + (nuevos.has(x.clave) ? ' nuevo' : '') }, 'Presentado', el('span', { textContent: `${corta(p.fecha)}, ${p.quien}` })))
    else { const a = boton('Avisar al cliente', () => abrirAviso(x)); a.setAttribute('aria-label', `Avisar: ${nombre}`); li.lastChild.append(a, accion) }
    return li
  }

  function abrirAviso(x) {
    const cuando = x.fecha < hoy ? `venció el ${larga(x.fecha)}` : x.fecha === hoy ? 'vence hoy' : `vence el ${larga(x.fecha)}`
    $('aviso-texto').value = `Hola, ¿cómo están?\n\n${x.impuesto.nombre} de ${formato(x.periodo + '-01', { month: 'long' })} de ${x.cliente.nombre} ${cuando}.\n\nSi falta mandarnos algo, por favor envíenlo cuanto antes${x.fecha > hoy ? ', así llegamos con tiempo' : ''}.\n\nGracias,\n${x.cliente.responsable}`
    $('copiar').textContent = 'Copiar texto'; $('aviso').showModal()
  }

  // ---------- Clientes ----------
  function dibujarClientes() {
    const filas = [...estado.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => el('tr', {}, el('td', {}, el('strong', { textContent: c.nombre })), el('td', { textContent: c.cuit }), el('td', { textContent: c.responsable }),
      el('td', { textContent: R.IMPUESTOS.filter(i => c.impuestos.includes(i.id)).map(i => i.nombre).join(', ') }), el('td', {}, Object.assign(boton('Editar', () => { editando = c; dibujarClientes(); $('c-nombre').focus() }), { ariaLabel: `Editar ${c.nombre}` }))))
    $('clientes').replaceChildren(ficha(), el('div', { className: 'corre' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Cliente', 'CUIT', 'Responsable', 'Impuestos', ''].map(t => el('th', { textContent: t, scope: 'col' })))), el('tbody', {}, ...filas))))
  }

  function ficha() {
    const c = editando || { nombre: '', cuit: '', responsable: D.EQUIPO[0], empleados: 0, impuestos: [] }
    const campo = (rotulo, control) => el('label', {}, rotulo, control)
    const nombre = el('input', { type: 'text', id: 'c-nombre', value: c.nombre, autocomplete: 'off' }), cuit = el('input', { type: 'text', id: 'c-cuit', value: c.cuit, inputMode: 'numeric', autocomplete: 'off', placeholder: '30-00000185-2' })
    const resp = el('select', { id: 'c-resp' }, ...D.EQUIPO.map(x => el('option', { textContent: x, selected: x === c.responsable }))), emp = el('input', { type: 'number', id: 'c-emp', min: 0, value: c.empleados })
    const checks = R.IMPUESTOS.map(i => el('input', { type: 'checkbox', value: i.id, checked: c.impuestos.includes(i.id) })), error = el('p', { className: 'error', role: 'alert' })
    const terminar = () => { editando = null; guardar(); dibujarClientes() }
    const f = el('form', { className: 'ficha', noValidate: true }, el('h2', { textContent: editando ? `Editar ${c.nombre}` : 'Agregar un cliente' }),
      el('div', { className: 'campos' }, campo('Nombre', nombre), campo('CUIT', cuit), campo('Responsable', resp), campo('Empleados', emp)),
      el('fieldset', {}, el('legend', { textContent: 'Impuestos' }), ...R.IMPUESTOS.map((i, k) => el('label', {}, checks[k], i.nombre))), error,
      el('div', { className: 'pie' }, el('button', { className: 'boton', textContent: editando ? 'Guardar cambios' : 'Agregar cliente' }),
        editando && boton('Cancelar', () => { editando = null; dibujarClientes() }),
        editando && boton('Dar de baja', () => { const i = estado.clientes.indexOf(c); estado.clientes.splice(i, 1); terminar(); avisar(`${c.nombre} ya no está en la lista.`, boton('Deshacer', () => { estado.clientes.splice(i, 0, c); terminar(); avisar('') })) })))
    f.addEventListener('submit', e => {
      e.preventDefault()
      const impuestos = checks.filter(x => x.checked).map(x => x.value), n = R.digitos(cuit.value), empleados = Math.max(0, Math.floor(+emp.value || 0))
      const otro = estado.clientes.find(x => x !== editando && R.digitos(x.cuit) === n)
      const mal = !nombre.value.trim() ? ['Escribí el nombre del cliente.', nombre] : n.length !== 11 ? ['El CUIT tiene que tener 11 números.', cuit] : !R.cuitValido(n) ? ['El CUIT tiene algún número mal: no coincide el dígito verificador.', cuit]
        : otro ? [`Ese CUIT ya es de ${otro.nombre}.`, cuit] : !impuestos.length ? ['Marcá al menos un impuesto.', checks[0]] : empleados && !impuestos.includes('cargas') ? ['Tiene empleados: marcá Cargas sociales, o poné 0 empleados.', emp] : null
      if (mal) { error.textContent = mal[0]; mal[1].focus(); return }
      const datos = { nombre: nombre.value.trim(), cuit: R.conGuiones(n), responsable: resp.value, empleados, impuestos }
      // Si cambia el CUIT, lo ya presentado sigue siendo de este cliente.
      if (editando) { const antes = R.digitos(editando.cuit) + '|'; for (const k of Object.keys(estado.presentados)) if (k.startsWith(antes) && !k.startsWith(n + '|')) { estado.presentados[n + '|' + k.slice(antes.length)] = estado.presentados[k]; delete estado.presentados[k] } Object.assign(editando, datos) }
      else estado.clientes.push(datos)
      const proximos = R.vencimientos([datos], hoy, HASTA).filter(x => !estado.presentados[x.clave]), nuevo = !editando
      // Un cliente nuevo no arrastra vencimientos de antes de entrar al estudio.
      if (nuevo) for (const x of R.vencimientos([datos], DESDE, R.sumar(hoy, -1))) estado.presentados[x.clave] ||= { fecha: x.fecha, quien: 'antes' }
      terminar()
      avisar(proximos.length ? `Listo. ${datos.nombre} tiene ${cuantos(proximos.length, 'vencimiento cargado', 'vencimientos cargados')}. El primero es el ${larga(proximos[0].fecha)}.` : `Listo. ${datos.nombre} no tiene vencimientos en los próximos 31 días.`,
        boton('Verlos', () => { vista = { cual: 'pendientes', responsable: '', impuesto: '', cliente: datos.nombre }; sincronizar(); ir('agenda') }))
    })
    return f
  }

  // ---------- Planilla ----------
  function dibujarPlanilla() {
    const n = D.COLUMNAS.length, letras = [...Array(n)].map((_, i) => String.fromCharCode(65 + i)), fila = (i, clase, ...tds) => el('tr', { className: clase }, el('th', { textContent: i, scope: 'row' }), ...tds)
    const celda = c => el('td', { className: [c.color, c.error && 'mal'].filter(Boolean).join(' ') }, c.texto, c.error && el('span', { className: 'num', textContent: c.error, ariaLabel: `Problema ${c.error}` }))
    const tabla = el('table', {}, el('thead', {}, el('tr', {}, el('th'), ...letras.map(l => el('th', { textContent: l })))),
      el('tbody', {}, fila(1, 'titulo', el('td', { colSpan: n, textContent: 'VENCIMIENTOS ENERO 2027 (ultima version) FINAL' })), fila(2, 'rotulo', ...D.COLUMNAS.map(t => el('td', { textContent: t }))), ...D.PLANILLA.map((f, i) => fila(i + 3, '', ...f.map(celda)))))
    const caja = el('div', { className: 'excel', tabIndex: 0 }, tabla); caja.setAttribute('role', 'region'); caja.setAttribute('aria-label', 'Planilla de vencimientos')
    $('planilla').replaceChildren(el('h2', { textContent: 'Así se llevaba el control' }), el('p', { textContent: 'Funciona mientras la use una sola persona y nadie se equivoque. Al pasarla aparecieron cuatro problemas.' }), caja,
      el('ol', { className: 'errores' }, ...D.ERRORES.map((e, i) => el('li', {}, el('span', { className: 'num', textContent: i + 1, ariaHidden: 'true' }), el('div', {}, el('h3', { textContent: e.titulo }), el('p', { textContent: e.texto }), el('p', { className: 'arreglo', textContent: e.arreglo }))))))
  }

  // ---------- Navegación ----------
  const presionar = (si, no) => { $(si).setAttribute('aria-pressed', 'true'); $(no).setAttribute('aria-pressed', 'false') }
  function ir(a) {
    const agenda = a === 'agenda'; nuevos.clear(); editando = null; avisar('')
    $('agenda').hidden = !agenda; $('clientes').hidden = agenda; agenda ? presionar('ir-agenda', 'ir-clientes') : presionar('ir-clientes', 'ir-agenda'); agenda ? dibujarAgenda() : dibujarClientes()
  }
  const mostrar = sistema => { $('sistema').hidden = !sistema; $('planilla').hidden = sistema; sistema ? presionar('ver-sistema', 'ver-planilla') : presionar('ver-planilla', 'ver-sistema') }
  const sincronizar = () => { $('f-responsable').value = vista.responsable; $('f-impuesto').value = vista.impuesto; $('f-cliente').value = vista.cliente }

  const opciones = (id, todos, lista) => $(id).replaceChildren(el('option', { value: '', textContent: todos }), ...lista.map(([v, t]) => el('option', { value: v, textContent: t })))
  opciones('f-responsable', 'Todo el estudio', D.EQUIPO.map(x => [x, x])); opciones('f-impuesto', 'Todos', R.IMPUESTOS.map(i => [i.id, i.nombre]))
  for (const k of ['responsable', 'impuesto', 'cliente']) $('f-' + k).addEventListener('input', e => { vista[k] = e.target.value; nuevos.clear(); dibujarAgenda() })
  $('ir-agenda').onclick = () => ir('agenda'); $('ir-clientes').onclick = () => ir('clientes')
  $('ver-sistema').onclick = () => mostrar(true); $('ver-planilla').onclick = () => mostrar(false)
  $('reiniciar').onclick = () => { estado = sembrar(); guardar(); vista = { cual: 'pendientes', responsable: '', impuesto: '', cliente: '' }; sincronizar(); ir('agenda'); avisar('Volvieron los datos del ejemplo.') }
  $('copiar').onclick = async () => { const t = $('aviso-texto'); try { await navigator.clipboard.writeText(t.value); $('copiar').textContent = 'Copiado' } catch { t.select(); $('copiar').textContent = 'Seleccionado: copialo con Ctrl+C' } }
  estado = abrir(); dibujarPlanilla(); ir('agenda')
})()
