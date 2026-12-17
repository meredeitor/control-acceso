const COL_PERMISOS_INTERNOS = "permisos_internos";
const COL_PERMISOS_INTERNOS_ACTIVOS = "permisos_internos_activos";
const ETAPAS_PERMISO_INTERNO = [
  ["fuera","Fuera del puesto","salidaAt","Permiso de baño en curso"],
  ["recorrido","En recorrido","salidaAt","Camino a Servicio Médico"],
  ["espera","En espera","llegadaAt","Pendiente de atención"],
  ["consulta","En consulta","consultaAt","Atención en curso"],
  ["despachado","De regreso","despachoAt","Camino al puesto de trabajo"],
  ["finalizado","Finalizado","regresoAt","Regreso registrado"]
];
const AVANCE_PERMISO_INTERNO = {
  fuera:["finalizado","regresoAt","Registrar regreso al puesto"],
  recorrido:["espera","llegadaAt","Registrar llegada a Servicio Médico"],
  espera:["consulta","consultaAt","Iniciar consulta"],
  consulta:["despachado","despachoAt","Finalizar consulta"],
  despachado:["finalizado","regresoAt","Registrar regreso al puesto"]
};

function puedeEmitirPermisoInterno(){
  return [ROLES.ADMIN,ROLES.JEFE,ROLES.JEFE_RESTRINGIDO,ROLES.JEFE_TI,ROLES.JEFE_COMPRAS,ROLES.JEFE_DESARROLLO].includes(currentUser?.role);
}

function puedeVerPermisosInternos(){
  return puedeEmitirPermisoInterno() || currentUser?.role === ROLES.SERVICIO_MEDICO;
}

let etapaInternaMovil;
let permisosInternosOperacion = null;
let relojPermisosInternos;
let observarPermisosInternos;

function horaPermisoInterno(value){
  return value?.toDate().toLocaleTimeString("es-MX",{hour:"numeric",minute:"2-digit"}) || "—";
}

function movimientosPermisoInterno(v){
  return [["Salida del puesto","salidaAt"],["Llegada a Servicio Médico","llegadaAt"],["Inicio de consulta","consultaAt"],["Fin de consulta","despachoAt"],["Regreso al puesto","regresoAt"]]
    .filter(([,campo]) => v[campo])
    .map(([title,campo]) => ({title,ts:v[campo].toMillis()}))
    .sort((a,b) => a.ts-b.ts);
}

function consultaPermisosInternos(usuario){
  const ref = collection(db,COL_PERMISOS_INTERNOS);
  if(usuario.role === ROLES.ADMIN) return ref;
  if(usuario.role === ROLES.SERVICIO_MEDICO) return query(ref,where("tipo","==","medico"));
  return query(ref,where("supervisorUid","==",usuario.uid));
}

function normalizarBusquedaInternos(value){
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}

function renderTarjetaPermisoInterno(v){
  const etapa = ETAPAS_PERMISO_INTERNO.find(e => e[0] === v.estado);
  if(!etapa) return "";
  const totalInicio = v.salidaAt.toMillis();
  const etapaInicio = v[etapa[2]]?.toMillis() || totalInicio;
  const fin = v.regresoAt?.toMillis() || "";
  const tiempo = inicio => `<span data-interno-inicio="${inicio}" data-interno-fin="${fin}">${formatMinutes(Math.max(0,((fin || Date.now())-inicio)/60000))}</span>`;
  const duraciones = [
    ["Recorrido de ida","salidaAt","llegadaAt"],["Espera","llegadaAt","consultaAt"],
    ["Consulta","consultaAt","despachoAt"],["Recorrido de regreso","despachoAt","regresoAt"]
  ];
  return `<article class="tarjeta vale-personal-card">
    <div class="vale-personal-card-head">
      <span class="vale-personal-avatar" aria-hidden="true">${esc(v.nombre.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase())}</span>
      <span class="vale-personal-identity"><strong>${esc(v.nombre)}</strong><small>Nómina ${esc(v.nomina)} · ${esc(v.area)}</small></span>
    </div>
    <p><strong>${v.tipo === "bano" ? "Baño" : "Servicio Médico"}</strong> · ${v.estado === "despachado" ? "Despachado" : esc(etapa[1])}</p>
    <p>Salida · ${horaPermisoInterno(v.salidaAt)}</p>
    ${fin ? "" : `<p>En esta etapa · ${tiempo(etapaInicio)}</p>`}
    <p><strong>${fin ? "Tiempo total" : "Fuera del puesto"} · ${tiempo(totalInicio)}</strong></p>
    <details><summary>◷ Ver movimientos</summary>
      ${renderKanbanMovementPanel(movimientosPermisoInterno(v),false)}
      ${duraciones.filter(([,inicio,fin])=>v[inicio] && v[fin]).map(([label,inicio,fin])=>`<div>${label} · ${formatMinutes((v[fin].toMillis()-v[inicio].toMillis())/60000)}</div>`).join("")}
    </details>
  </article>`;
}

async function renderPermisosInternos(){
  if(!puedeVerPermisosInternos()) return renderModuleHome();
  cleanup();
  observarPermisosInternos?.();
  clearInterval(relojPermisosInternos);
  currentView = "permisos_internos";
  rememberModuleReturn(currentView);
  const usuario = currentUser;
  etapaInternaMovil ||= usuario.role === ROLES.SERVICIO_MEDICO ? "recorrido" : "fuera";
  const view = document.createElement("section");
  view.className = "provider-dashboard-modern vale-dashboard-modern vale-personal-kanban permisos-internos";
  view.innerHTML = `<div class="provider-dashboard-hero">
    <div class="provider-dashboard-hero-copy">
      <div class="provider-dashboard-hero-icon" aria-hidden="true">👤</div>
      <div><h2>Permisos internos</h2><p>Seguimiento de permisos de Baño y Servicio Médico durante el turno.</p></div>
    </div>
    </div>
    <div class="dashboard-toolbar vale-dashboard-head provider-summary-tools">
      <div class="vale-dashboard-summary">
        <div class="provider-summary" aria-label="Resumen de permisos internos">
          <div class="provider-summary-item"><span class="provider-summary-icon" aria-hidden="true">▣</span><span class="provider-summary-copy"><strong data-internos-total="hoy">—</strong><span>Permisos de hoy</span></span></div>
          <div class="provider-summary-item bad"><span class="provider-summary-icon" aria-hidden="true">↗</span><span class="provider-summary-copy"><strong data-internos-total="fuera">—</strong><span>Fuera</span></span></div>
          <div class="provider-summary-item final"><span class="provider-summary-icon" aria-hidden="true">✓</span><span class="provider-summary-copy"><strong data-internos-total="finalizados">—</strong><span>Finalizados</span></span></div>
        </div>
      </div>
      <div class="vale-dashboard-tools">
        <input id="internos-buscar" type="search" autocomplete="off" placeholder="Buscar nombre, nómina o área…" aria-label="Buscar permisos internos por nombre, nómina o área">
        <button class="secondary" data-action="permisosInternos">Actualizar</button>
        <button class="secondary" data-action="escanearPermisoInterno">Escanear gafete</button>
      </div>
    </div>
    <div class="internos-contenido" aria-live="polite">Consultando permisos…</div>`;
  appEl.replaceChildren(view);
  const contenido = view.querySelector(".internos-contenido");
  const buscador = view.querySelector("#internos-buscar");
  const resumen = Object.fromEntries([...view.querySelectorAll("[data-internos-total]")].map(el=>[el.dataset.internosTotal,el]));
  try{
    const filtro = consultaPermisosInternos(usuario);
    let rows = [];
    let cargado = false;
    const mostrar = () => {
      const terminos = normalizarBusquedaInternos(buscador.value).trim().split(/\s+/).filter(Boolean);
      const filtrados = rows.filter(v => {
        const texto = normalizarBusquedaInternos([v.nombre,v.nomina,v.area].join(" "));
        return terminos.every(termino => texto.includes(termino));
      });
      const hoy = new Date();
      const finalizados = filtrados.filter(v=>v.estado === "finalizado").length;
      resumen.hoy.textContent = filtrados.filter(v=>isSameDay(v.salidaAt.toMillis(),hoy)).length;
      resumen.fuera.textContent = filtrados.length - finalizados;
      resumen.finalizados.textContent = finalizados;
      const grupos = ETAPAS_PERMISO_INTERNO.map(([id,label,,subtitulo])=>({id,label,subtitulo,rows:filtrados.filter(v=>v.estado===id)
        .sort((a,b)=>b.salidaAt.toMillis()-a.salidaAt.toMillis())}));
      contenido.innerHTML = `<div class="vale-personal-mobile-tabs" aria-label="Etapas">
        ${grupos.map(g=>`<button type="button" class="vale-personal-mobile-tab ${g.id===etapaInternaMovil ? "active" : ""}" data-interno-etapa="${g.id}" aria-pressed="${g.id===etapaInternaMovil}">${g.label}<b>${g.rows.length}</b></button>`).join("")}
        </div><div class="grid vales-grid vale-personal-board internos-board">
        ${grupos.map(g=>`<section data-stage="${g.id}" class="col provider-stage ${g.id===etapaInternaMovil ? "active" : ""}">
          <div class="provider-stage-head"><span class="provider-stage-dot"></span>${g.label}<span class="provider-stage-count">${g.rows.length}</span></div>
          <p class="internos-etapa-subtitulo">${g.subtitulo}</p>
          <div class="vale-personal-stage-list">${g.rows.map(renderTarjetaPermisoInterno).join("") || `<p class="provider-empty">${terminos.length ? "Sin coincidencias" : "Sin permisos"}</p>`}</div>
        </section>`).join("")}</div>`;
    };
    buscador.addEventListener("input",()=>{if(cargado) mostrar();});
    contenido.onclick = event => {
      const button = event.target.closest("[data-interno-etapa]");
      if(!button) return;
      etapaInternaMovil = button.dataset.internoEtapa;
      mostrar();
      contenido.querySelector(`[data-interno-etapa="${etapaInternaMovil}"]`)?.focus();
    };
    observarPermisosInternos = onSnapshot(filtro,{includeMetadataChanges:true},snap=>{
      if(!view.isConnected || usuario !== currentUser || snap.metadata.fromCache) return;
      rows = snap.docs.map(d=>d.data()).filter(v=>v.salidaAt &&
        (v.estado !== "finalizado" || isSameDay(v.regresoAt?.toMillis(),new Date())));
      cargado = true;
      mostrar();
    },error=>{
      console.warn(error);
      contenido.textContent = "No se pudieron consultar los permisos. Pulsa Actualizar para reintentar.";
    });
    relojPermisosInternos = setInterval(() => {
      if(!view.isConnected){clearInterval(relojPermisosInternos);observarPermisosInternos?.();return;}
      contenido.querySelectorAll("[data-interno-inicio]").forEach(el=>{
        el.textContent = formatMinutes(Math.max(0,((Number(el.dataset.internoFin) || Date.now())-Number(el.dataset.internoInicio))/60000));
      });
    },10000);
  }catch(error){
    console.warn(error);
    contenido.textContent = "No se pudieron consultar los permisos. Pulsa Actualizar para reintentar.";
  }
}

function renderTarjetaHistorialInterno(v){
  const tipo = v.tipo === "bano" ? "Baño" : "Servicio Médico";
  const etapa = ETAPAS_PERMISO_INTERNO.find(([estado])=>estado === v.estado)?.[1] || v.estado;
  const total = v.regresoAt ? formatMinutes((v.regresoAt.toMillis()-v.salidaAt.toMillis())/60000) : "";
  return `<article class="vale-history-card">
    <div class="vale-history-card-head">
      <div><h3>${esc(v.nombre)}</h3><div class="muted">Nómina ${esc(v.nomina)} · ${esc(v.area)} · ${tipo}</div></div>
      <span class="pill ${v.estado === "finalizado" ? "ok" : "info"}">${esc(etapa)}</span>
    </div>
    <p>${esc(v.salidaAt.toDate().toLocaleDateString("es-MX"))}${total ? ` · <strong>Total ${esc(total)}</strong>` : ""}</p>
    <div class="vale-timeline">${movimientosPermisoInterno(v).map(({title,ts})=>`<div class="vale-timeline-item">
      <div class="vale-timeline-title">${esc(title)}</div><div class="vale-timeline-meta">${esc(kanbanDateTime(ts))}</div>
    </div>`).join("")}</div>
  </article>`;
}

async function renderHistorialPermisosInternos(){
  if(!puedeVerPermisosInternos()) return renderModuleHome();
  cleanup();
  observarPermisosInternos?.();
  clearInterval(relojPermisosInternos);
  currentView = "historial_permisos_internos";
  moduleReturnView = currentView;
  const usuario = currentUser;
  const view = document.createElement("section");
  view.className = "provider-dashboard-modern";
  view.innerHTML = `<div class="provider-dashboard-hero">
    <div class="provider-dashboard-hero-copy"><div class="provider-dashboard-hero-icon" aria-hidden="true">🕘</div>
      <div><h2>Historial de permisos internos</h2><p>Movimientos de Baño y Servicio Médico desde la salida hasta el regreso al puesto.</p></div>
    </div>
    <div class="provider-dashboard-date" id="historial-interno-total" aria-live="polite">Consultando</div>
  </div>
  <form class="dashboard-toolbar" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
    <input name="buscar" type="search" autocomplete="off" aria-label="Buscar por nombre, nómina o área" placeholder="Nombre, nómina o área…">
    <input name="desde" type="date" aria-label="Desde">
    <input name="hasta" type="date" aria-label="Hasta">
    <select name="tipo" aria-label="Tipo de permiso"><option value="">Todos los tipos</option><option value="bano">Baño</option><option value="medico">Servicio Médico</option></select>
    <select name="estado" aria-label="Estado"><option value="">Todos los estados</option>${ETAPAS_PERMISO_INTERNO.map(([id,label])=>`<option value="${id}">${label}</option>`).join("")}</select>
    <button type="submit">Aplicar filtros</button><button type="button" class="secondary" id="historial-interno-recargar">Actualizar</button>
  </form>
  <div class="vale-history-grid" id="historial-interno-lista" aria-live="polite">Consultando permisos…</div>`;
  appEl.replaceChildren(view);
  const form = view.querySelector("form");
  const lista = view.querySelector("#historial-interno-lista");
  const total = view.querySelector("#historial-interno-total");
  const recargar = view.querySelector("#historial-interno-recargar");
  let rows = [];
  let filtros = new FormData(form);
  function mostrar(){
    const terminos = normalizarBusquedaInternos(filtros.get("buscar")).trim().split(/\s+/).filter(Boolean);
    const desde = filtros.get("desde");
    const hasta = filtros.get("hasta");
    const inicio = desde ? new Date(`${desde}T00:00:00`).getTime() : -Infinity;
    const fin = hasta ? new Date(`${hasta}T23:59:59.999`).getTime() : Infinity;
    const tipo = filtros.get("tipo");
    const estado = filtros.get("estado");
    const resultados = rows.filter(v=>{
      const ts = v.salidaAt.toMillis();
      const texto = normalizarBusquedaInternos([v.nombre,v.nomina,v.area].join(" "));
      return ts >= inicio && ts <= fin && (!tipo || v.tipo === tipo) && (!estado || v.estado === estado)
        && terminos.every(termino=>texto.includes(termino));
    });
    total.textContent = `${resultados.length} ${resultados.length === 1 ? "registro" : "registros"}`;
    lista.innerHTML = resultados.map(renderTarjetaHistorialInterno).join("") || '<div class="card">No hay permisos que coincidan con los filtros.</div>';
  }
  let cargado = false;
  form.onsubmit = event=>{
    event.preventDefault();
    filtros = new FormData(form);
    if(cargado) mostrar();
  };
  async function cargar(){
    recargar.disabled = true;
    try{
      const snap = await getDocsFromServer(consultaPermisosInternos(usuario));
      if(!view.isConnected || currentUser !== usuario) return;
      rows = snap.docs.map(d=>d.data()).filter(v=>v.salidaAt)
        .sort((a,b)=>b.salidaAt.toMillis()-a.salidaAt.toMillis());
      cargado = true;
      mostrar();
    }catch(error){
      console.warn(error);
      if(!view.isConnected) return;
      if(cargado) toast("Historial sin actualizar","Se muestran los últimos datos consultados.","warn");
      else{
        total.textContent = "Sin datos";
        lista.textContent = "No se pudo cargar el historial. Pulsa Actualizar para reintentar.";
      }
    }finally{recargar.disabled = false;}
  }
  recargar.onclick = cargar;
  await cargar();
}

function puedeVerReporteInternos(){
  return currentUser?.role === ROLES.ADMIN;
}

const TRAMOS_REPORTE_INTERNO = [
  ["Tiempo total","salidaAt","regresoAt"],
  ["Recorrido de ida","salidaAt","llegadaAt"],
  ["Espera","llegadaAt","consultaAt"],
  ["Consulta","consultaAt","despachoAt"],
  ["Recorrido de regreso","despachoAt","regresoAt"]
];

function resumirPermisosInternos(rows){
  const porArea = new Map();
  for(const vale of rows){
    const area = vale.area || "Sin área";
    const tipo = vale.tipo;
    if(!porArea.has(area)) porArea.set(area,new Map());
    const tipos = porArea.get(area);
    if(!tipos.has(tipo)) tipos.set(tipo,{area,tipo,total:0,activos:0,finalizados:0,
      tiempos:TRAMOS_REPORTE_INTERNO.map(()=>({minutos:0,cantidad:0}))});
    const grupo = tipos.get(tipo);
    grupo.total++;
    if(vale.estado === "finalizado") grupo.finalizados++;
    else grupo.activos++;
    TRAMOS_REPORTE_INTERNO.forEach(([,campoInicio,campoFin],i)=>{
      const inicio = vale[campoInicio]?.toMillis();
      const fin = vale[campoFin]?.toMillis();
      if(!Number.isFinite(inicio) || !Number.isFinite(fin) || fin < inicio) return;
      grupo.tiempos[i].minutos += (fin-inicio)/60000;
      grupo.tiempos[i].cantidad++;
    });
  }
  return [...porArea.values()].flatMap(tipos=>[...tipos.values()])
    .sort((a,b)=>a.area.localeCompare(b.area,"es") || a.tipo.localeCompare(b.tipo));
}

function acumularPermisosInternosPorPersona(rows){
  const personas = new Map();
  for(const vale of rows){
    if(!personas.has(vale.nomina)){
      personas.set(vale.nomina,{nomina:vale.nomina,nombre:vale.nombre,areas:new Set(),finalizados:0,pendientes:0,sinTiempo:0,bano:0,medico:0});
    }
    const persona = personas.get(vale.nomina);
    if(vale.area) persona.areas.add(vale.area);
    if(vale.estado !== "finalizado"){persona.pendientes++;continue;}
    persona.finalizados++;
    const inicio = vale.salidaAt?.toMillis();
    const fin = vale.regresoAt?.toMillis();
    if(!Number.isFinite(inicio) || !Number.isFinite(fin) || fin < inicio || !["bano","medico"].includes(vale.tipo)){
      persona.sinTiempo++;
      continue;
    }
    persona[vale.tipo] += (fin-inicio)/60000;
  }
  return [...personas.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,"es") || a.nomina.localeCompare(b.nomina,"es",{numeric:true}));
}

async function renderReportePermisosInternos(){
  if(!puedeVerReporteInternos()) return renderModuleHome();
  cleanup();
  observarPermisosInternos?.();
  clearInterval(relojPermisosInternos);
  currentView = "reporte_permisos_internos";
  moduleReturnView = currentView;
  const usuario = currentUser;
  const fecha = todayISO();
  const view = document.createElement("section");
  view.className = "provider-dashboard-modern";
  view.innerHTML = `<div class="provider-dashboard-hero">
    <div class="provider-dashboard-hero-copy"><div class="provider-dashboard-hero-icon" aria-hidden="true">📊</div>
    <div><h2>Reporte de permisos internos</h2><p>Conteos y tiempos de Baño y Servicio Médico por área.</p></div></div>
  </div>
  <form class="dashboard-toolbar" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
    <label>Desde <input type="date" name="desde" value="${fecha.slice(0,7)}-01" required></label>
    <label>Hasta <input type="date" name="hasta" value="${fecha}" required></label>
    <label>Área <select name="area"><option value="">Todas las áreas</option></select></label>
    <label>Tipo <select name="tipo"><option value="">Todos los tipos</option><option value="bano">Baño</option><option value="medico">Servicio Médico</option></select></label>
    <button type="submit">Consultar</button>
  </form>
  <p data-reporte-interno-estado role="status"></p>
  <div data-reporte-interno-tabla></div>`;
  appEl.replaceChildren(view);
  const form = view.querySelector("form");
  const status = view.querySelector("[data-reporte-interno-estado]");
  const tabla = view.querySelector("[data-reporte-interno-tabla]");
  const boton = form.querySelector("button");
  async function consultar(){
    const filtros = new FormData(form);
    const desde = filtros.get("desde");
    const hasta = filtros.get("hasta");
    if(!desde || !hasta || desde > hasta){status.textContent = "Selecciona un rango de fechas válido.";return;}
    const inicio = new Date(`${desde}T00:00:00`);
    const fin = new Date(`${hasta}T00:00:00`);
    fin.setDate(fin.getDate()+1);
    boton.disabled = true;
    tabla.replaceChildren();
    status.textContent = "Consultando permisos…";
    try{
      const snap = await getDocsFromServer(query(consultaPermisosInternos(usuario),
        where("salidaAt",">=",inicio),where("salidaAt","<",fin)));
      if(!view.isConnected || currentUser !== usuario) return;
      const rows = snap.docs.map(d=>d.data());
      const area = filtros.get("area");
      const tipo = filtros.get("tipo");
      const areas = [...new Set(rows.map(v=>v.area || "Sin área"))].sort((a,b)=>a.localeCompare(b,"es"));
      const selectArea = form.elements.namedItem("area");
      selectArea.replaceChildren(new Option("Todas las áreas",""),...[...new Set([...areas,...(area ? [area] : [])])].map(a=>new Option(a,a)));
      selectArea.value = area;
      const filtrados = rows.filter(v=>(!area || (v.area || "Sin área") === area) && (!tipo || v.tipo === tipo));
      const grupos = resumirPermisosInternos(filtrados);
      const personas = acumularPermisosInternosPorPersona(filtrados);
      status.textContent = grupos.length ? `${filtrados.length} permisos. Los promedios incluyen únicamente tramos con inicio y fin registrados.` : "No hay permisos para los filtros seleccionados.";
      if(!grupos.length) return;
      tabla.innerHTML = `<h3>Acumulado por persona para RH</h3>
      <p>Minutos registrados en permisos con regreso confirmado. RH determina qué tiempo procede descontar.</p>
      <div style="overflow-x:auto"><table class="table">
        <thead><tr><th>Nómina</th><th>Colaborador</th><th>Área</th><th>Finalizados</th><th>Activos</th><th>Sin tiempo válido</th><th>Baño (min)</th><th>Servicio Médico (min)</th><th>Total registrado (min)</th></tr></thead>
        <tbody>${personas.map(p=>`<tr><td>${esc(p.nomina)}</td><td>${esc(p.nombre)}</td><td>${esc([...p.areas].join(", ") || "—")}</td><td>${p.finalizados}</td><td>${p.pendientes}</td><td>${p.sinTiempo}</td><td>${p.bano.toFixed(2)}</td><td>${p.medico.toFixed(2)}</td><td><strong>${(p.bano+p.medico).toFixed(2)}</strong></td></tr>`).join("")}</tbody>
      </table></div>
      <h3>Resumen por área</h3>
      <div style="overflow-x:auto"><table class="table">
        <thead><tr><th>Área</th><th>Tipo</th><th>Permisos</th><th>Activos</th><th>Finalizados</th><th>Tiempo acumulado</th>
        ${TRAMOS_REPORTE_INTERNO.map(([label])=>`<th>${label} promedio</th>`).join("")}</tr></thead>
        <tbody>${grupos.map(g=>`<tr><td>${esc(g.area)}</td><td>${g.tipo === "bano" ? "Baño" : "Servicio Médico"}</td>
          <td>${g.total}</td><td>${g.activos}</td><td>${g.finalizados}</td>
          <td>${g.tiempos[0].cantidad ? formatMinutes(g.tiempos[0].minutos) : "—"}</td>
          ${g.tiempos.map(({minutos,cantidad})=>`<td>${cantidad ? formatMinutes(minutos/cantidad) : "—"}</td>`).join("")}
        </tr>`).join("")}</tbody>
      </table></div>`;
    }catch(error){
      console.warn(error);
      status.textContent = "No se pudo cargar el reporte. Pulsa Consultar para reintentar.";
    }finally{boton.disabled = false;}
  }
  form.onsubmit = event=>{event.preventDefault();if(!boton.disabled) consultar();};
  await consultar();
}

async function abrirPermisoInternoDesdeGafete(texto){
  if(!puedeVerPermisosInternos()) return renderModuleHome();
  const nomina = extraerNominaDeGafete(texto);
  permisosInternosOperacion = null;
  currentView = "permisos_internos_operacion";
  appEl.innerHTML = `<section class="card"><h2>Permisos internos</h2><p id="interno-confirmacion" role="status">Consultando gafete…</p>
    <div id="interno-formulario"></div><div class="row">
    <button class="secondary" data-action="escanearPermisoInterno">Escanear otro gafete</button>
    <button class="secondary" data-action="permisosInternos">Volver al tablero</button></div></section>`;
  const status = document.getElementById("interno-confirmacion");
  const form = document.getElementById("interno-formulario");
  if(!nomina){status.textContent="El gafete debe contener un QR con formato NOMINA:número.";return;}
  try{
    const activo = (await getDocFromServer(doc(db,COL_PERMISOS_INTERNOS_ACTIVOS,nomina))).data();
    if(activo?.permisoId){
      const snap = await getDocFromServer(doc(db,COL_PERMISOS_INTERNOS,activo.permisoId));
      const vale = snap.data();
      const avance = AVANCE_PERMISO_INTERNO[vale?.estado];
      const medico = ["recorrido","espera","consulta"].includes(vale?.estado);
      const permitido = currentUser?.role === ROLES.ADMIN ||
        (medico ? currentUser?.role === ROLES.SERVICIO_MEDICO : vale?.supervisorUid === currentUser?.uid && puedeEmitirPermisoInterno());
      if(!status.isConnected) return;
      if(!avance || !permitido){status.textContent="Este movimiento debe registrarlo el responsable de la etapa.";return;}
      status.textContent = `${vale.nombre} · Nómina ${vale.nomina} · ${vale.area}`;
      permisosInternosOperacion = {nomina,id:snap.id,estado:vale.estado};
      form.innerHTML = `<p><button class="ok" data-action="confirmarPermisoInterno">${avance[2]}</button></p>`;
      return;
    }
    if(!puedeEmitirPermisoInterno()){status.textContent="La nómina no tiene un permiso activo.";return;}
    const alternativas = [...new Set([nomina,String(texto).trim().split(":")[1]?.trim().toUpperCase()].filter(Boolean))];
    const resultados = await Promise.all(["nomina","noNomina","numeroNomina"].map(campo =>
      getDocsFromServer(query(collection(db,COL_USERS),where(campo,"in",[...alternativas,...alternativas.filter(x=>/^\d+$/.test(x)).map(Number)])))));
    const perfiles = new Map();
    for(const resultado of resultados) resultado.forEach(d=>{
      if(d.data().eliminado !== true && d.data().aprobado !== false) perfiles.set(d.id,d.data());
    });
    if(!status.isConnected) return;
    if(perfiles.size !== 1){status.textContent=perfiles.size ? "Hay varios perfiles activos con esa nómina." : "La nómina no se encontró en el directorio de usuarios.";return;}
    const perfil = perfiles.values().next().value;
    const nombre = perfil.nombre;
    const area = perfil.area || perfil.departamento || "Sin área";
    if(!nombre){status.textContent="El perfil del colaborador requiere un nombre.";return;}
    status.textContent = `${nombre} · Nómina ${nomina} · ${area}`;
    permisosInternosOperacion = {nomina,nombre,area,id:doc(collection(db,COL_PERMISOS_INTERNOS)).id};
    form.innerHTML = `<label for="interno-tipo">Tipo de permiso</label>
      <select id="interno-tipo"><option value="">Selecciona</option><option value="bano">Baño</option><option value="medico">Servicio Médico</option></select>
      <p><button class="ok" data-action="confirmarPermisoInterno">Generar permiso y registrar salida</button></p>`;
  }catch(error){
    console.warn(error);
    status.textContent="No se pudo consultar el permiso. Verifica tu conexión y que tu perfil tenga acceso al registro.";
  }
}

async function confirmarPermisoInterno(button){
  const operacion = permisosInternosOperacion;
  if(!operacion || button.disabled || !puedeVerPermisosInternos()) return;
  const tipo = document.getElementById("interno-tipo")?.value;
  if(!operacion.estado && !["bano","medico"].includes(tipo)) return toast("Tipo requerido","Selecciona Baño o Servicio Médico.","warn");
  const actor = currentUser.uid;
  const {id,nomina,estado} = operacion;
  const ref = doc(db,COL_PERMISOS_INTERNOS,id);
  const activoRef = doc(db,COL_PERMISOS_INTERNOS_ACTIVOS,nomina);
  button.disabled = true;
  try{
    await runTransaction(db,async tx=>{
      const activo = (await tx.get(activoRef)).data();
      if(!estado){
        if(activo?.permisoId === id) return;
        if(activo?.permisoId) throw new Error("Esta nómina ya tiene un permiso activo.");
        tx.set(ref,{nomina,nombre:operacion.nombre,area:operacion.area,tipo,
          supervisorUid:actor,estado:tipo === "bano" ? "fuera" : "recorrido",
          salidaAt:serverTimestamp(),movimientoUid:actor});
        tx.set(activoRef,{permisoId:id});
        return;
      }
      const vale = (await tx.get(ref)).data();
      if(activo?.permisoId !== id || vale?.estado !== estado) throw new Error("El permiso cambió. Escanea el gafete nuevamente.");
      const [siguiente,campo] = AVANCE_PERMISO_INTERNO[estado];
      tx.update(ref,{estado:siguiente,[campo]:serverTimestamp(),movimientoUid:actor});
      if(siguiente === "finalizado") tx.set(activoRef,{permisoId:""});
    });
    permisosInternosOperacion = null;
    etapaInternaMovil = estado ? AVANCE_PERMISO_INTERNO[estado][0] : tipo === "bano" ? "fuera" : "recorrido";
    toast("Movimiento registrado","Firebase confirmó el registro.","ok");
    await renderPermisosInternos();
  }catch(error){
    toast("Registro sin confirmar",error.code === "permission-denied" ? "Revisa el permiso del perfil y las reglas de Firestore." : error.message,"warn");
    button.disabled = false;
  }
}
