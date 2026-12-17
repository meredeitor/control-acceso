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

function renderTarjetaPermisoInterno(v){
  const etapa = ETAPAS_PERMISO_INTERNO.find(e => e[0] === v.estado);
  if(!etapa) return "";
  const totalInicio = v.salidaAt.toMillis();
  const etapaInicio = v[etapa[2]]?.toMillis() || totalInicio;
  const fin = v.regresoAt?.toMillis() || "";
  const tiempo = inicio => `<span data-interno-inicio="${inicio}" data-interno-fin="${fin}">${formatMinutes(Math.max(0,((fin || Date.now())-inicio)/60000))}</span>`;
  const hitos = [["Salida del puesto","salidaAt"],["Llegada a Servicio Médico","llegadaAt"],["Inicio de consulta","consultaAt"],["Fin de consulta","despachoAt"],["Regreso al puesto","regresoAt"]]
    .filter(([,campo]) => v[campo])
    .map(([title,campo]) => ({title,ts:v[campo].toMillis()}))
    .sort((a,b) => a.ts-b.ts);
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
      ${renderKanbanMovementPanel(hitos,false)}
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
  const normalizarBusqueda = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  try{
    const ref = collection(db,COL_PERMISOS_INTERNOS);
    const filtro = usuario.role === ROLES.ADMIN ? ref : usuario.role === ROLES.SERVICIO_MEDICO
      ? query(ref,where("tipo","==","medico")) : query(ref,where("supervisorUid","==",usuario.uid));
    let rows = [];
    let cargado = false;
    const mostrar = () => {
      const terminos = normalizarBusqueda(buscador.value).trim().split(/\s+/).filter(Boolean);
      const filtrados = rows.filter(v => {
        const texto = normalizarBusqueda([v.nombre,v.nomina,v.area].join(" "));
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
