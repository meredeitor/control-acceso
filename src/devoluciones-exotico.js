const EXOTICO_COL = "devoluciones_exotico";
const EXOTICO_CONSECUTIVOS = "devoluciones_exotico_consecutivos";
const EXOTICO_QR = "DEV_EXOTICO:";
const EXOTICO_ESTADOS = {
  elaborado:"Elaborado", validado:"Validado por Aduana", autorizado:"Autorizado",
  pendiente_recoleccion:"Pendiente de recolección", conformidad:"Proveedor firmó",
  pendiente_reposicion:"Pendiente de reposición", concluido:"Concluido",
  aclaracion:"En aclaración", cancelado:"Cancelado"
};
const EXOTICO_ACTIVOS = Object.keys(EXOTICO_ESTADOS).filter(s=>!["concluido","cancelado"].includes(s));
const EXOTICO_TRANSICIONES = {
  elaborado:["validado","Validar y firmar · Aduana","calidad",""],
  validado:["autorizado","Autorizar · Compras","compras","Acuerdo con el proveedor"],
  autorizado:["pendiente_recoleccion","Confirmar recolección coordinada","compras","Fecha o acuerdo de recolección"],
  pendiente_recoleccion:["conformidad","Confirmar firma del proveedor","guardia","Nombre del firmante y referencia del documento firmado"],
  aclaracion:["pendiente_recoleccion","Resolver aclaración · Compras","compras","Resolución y referencia de la evidencia"],
  pendiente_reposicion:["concluido","Verificar reposición · Aduana","calidad","Cantidad verificada y referencia de la reposición"]
};
let exoticoVales = [];
let exoticoHistorialVales = [];

function puedeOperarExotico(area){
  const role = currentUser?.role;
  if(area === "calidad") return role === ROLES.CALIDAD_EXOTICO && hasPerm("gestionar_devoluciones_exotico");
  if(area === "compras") return [ROLES.COMPRAS,ROLES.JEFE_COMPRAS].includes(role);
  return area === "guardia" && role === ROLES.GUARDIA;
}

function puedeVerExotico(){
  return ["calidad","compras","guardia"].some(puedeOperarExotico) ||
    [ROLES.ADMIN,ROLES.CONTRALORIA].includes(currentUser?.role);
}

function exoticoEsCerrado(v){ return ["concluido","cancelado"].includes(v.estado); }

function exoticoBuscar(id){
  return (currentView === "historial_exotico" ? exoticoHistorialVales : exoticoVales).find(v=>v.id === id);
}

function folioExotico(v){
  return Number.isInteger(v.folioNumero)
    ? `DE-${v.folioAnio}-${String(v.folioNumero).padStart(3,"0")}`
    : v.folio || "";
}

function exoticoBtn(action,label,id="",extra=""){
  return `<button type="button" class="secondary" data-action="${action}" data-id="${esc(id)}" ${extra}>${esc(label)}</button>`;
}

function exoticoFirmas(v){
  const eventos=v.movimientos || [];
  return [
    ["Aduana Exótico","Validar y firmar · Aduana"],
    ["Compras","Autorizar · Compras"],
    ["Proveedor","Confirmar firma del proveedor"],
    ["Seguridad","Salida registrada"]
  ].map(([label,titulo])=>{
    const inicio=label === "Proveedor" ? eventos.map(m=>m.titulo).lastIndexOf("Diferencia registrada") + 1 : 0;
    return [label,eventos.slice(inicio).find(m=>m.titulo===titulo)];
  });
}

function renderFirmasExotico(firmas){
  return `<details class="vale-activo-signatures" data-action="kanbanDetailsNoop"><summary>Firmas y responsables</summary><div class="vale-activo-signature-grid">
    ${firmas.map(([label,firma])=>`<div class="vale-activo-signature ${firma ? "is-complete" : "is-pending"}"><small>${esc(label)}</small><b>${esc((label === "Proveedor" ? firma?.observacion : firma?.nombre || firma?.email) || "Pendiente")}</b><time>${esc(valeActivoFirmaFecha(firma?.ts))}</time></div>`).join("")}
  </div></details>`;
}

function abrirDetalleValeExotico(id){
  if(!puedeVerExotico()) return;
  const v=exoticoBuscar(id);
  if(!v) return toast("Vale no encontrado","Actualiza la vista y vuelve a intentarlo.","warn");
  const creador=v.movimientos?.[0];
  const movimientos=(v.movimientos || []).map(m=>({ts:m.ts,title:m.titulo,detail:[m.nombre,m.email,m.observacion].filter(Boolean).join(" · ")}));
  const datos=[
    ["Proveedor",v.proveedor],["Tipo",v.tipo === "cambio" ? "Cambio físico" : "Devolución de sobrantes"],
    ["Fecha del vale",valePassDate(v.fecha)],["Área","Aduana Exótico"],
    ["Elaboró",creador?.nombre || creador?.email],
    ...(v.folioAnterior ? [["Folio anterior",v.folioAnterior]] : [])
  ];
  const dialog=document.createElement("dialog");
  dialog.className="vale-activo-detail-dialog";
  dialog.setAttribute("aria-labelledby","detalleExoticoTitulo");
  dialog.innerHTML=`<div class="vale-activo-detail-head">
    <div><h3 id="detalleExoticoTitulo">Detalle del vale de devolución</h3><div class="vale-activo-detail-meta"><strong>${esc(v.folio)}</strong><span class="pill"><span class="dot info"></span>${esc(EXOTICO_ESTADOS[v.estado] || v.estado)}</span></div></div>
    <form method="dialog"><button class="secondary" aria-label="Cerrar detalle" title="Cerrar detalle" autofocus>✕</button></form>
  </div><div class="vale-activo-detail-body">
    <dl class="vale-activo-detail-fields">${datos.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value || "—")}</dd></div>`).join("")}</dl>
    <div class="vale-activo-detail-description"><h4>Partidas del vale</h4>
      ${(v.partidas || []).map((p,i)=>`<dl class="vale-activo-detail-fields"><div><dt>Material ${i+1}</dt><dd>${esc(p.material)}</dd></div>
        <div><dt>Cantidad</dt><dd>${esc(p.cantidad)} ${esc(p.unidad)}</dd></div>
        <div><dt>Referencia documental</dt><dd>${esc(p.referencia || "—")}</dd></div>
        <div><dt>Clasificación o incumplimiento</dt><dd>${esc(p.clasificacion || "—")}</dd></div></dl>`).join("")}
    </div>
    <div class="vale-activo-detail-expand" style="margin-top:10px">
      ${renderFirmasExotico(exoticoFirmas(v))}
      <details class="vale-activo-signatures"><summary>Movimientos</summary>${renderKanbanMovementPanel(movimientos,false)}</details>
    </div>
  </div>`;
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
}

function tarjetaExotico(v){
  const info = EXOTICO_TRANSICIONES[v.estado];
  const eventos = v.movimientos || [];
  const movimientos = eventos.map(m=>({ts:m.ts,title:m.titulo,detail:[m.nombre,m.email,m.observacion].filter(Boolean).join(" · ")}));
  const creador = eventos[0];
  const hora = v.creadoTs ? new Date(v.creadoTs).toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"}) : "";
  const clases = {elaborado:"pendiente",validado:"pendiente",autorizado:"inicio",pendiente_recoleccion:"inicio",conformidad:"inicio",pendiente_reposicion:"fuera",aclaracion:"pendiente",concluido:"finalizado",cancelado:"cancelado"};
  const firmas=exoticoFirmas(v);
  const firmadas = firmas.filter(([,firma])=>firma).length;
  const acciones = [
    info && puedeOperarExotico(info[2]) ? exoticoBtn("exoticoAvanzar",info[1],v.id) : "",
    v.estado === "conformidad" && puedeOperarExotico("guardia") ? exoticoBtn("exoticoSalida","Registrar salida",v.id) : "",
    ["pendiente_recoleccion","conformidad"].includes(v.estado) && puedeOperarExotico("guardia") ? exoticoBtn("exoticoIncidencia","Registrar diferencia",v.id) : "",
    ["elaborado","validado","autorizado","pendiente_recoleccion","aclaracion","conformidad"].includes(v.estado) && currentUser?.role === ROLES.ADMIN ? exoticoBtn("exoticoCancelar","Cancelar",v.id) : ""
  ].join("");
  return `<article class="tarjeta history-card provider-visit-card provider-kanban-card vale-activo-card exotico-card status-${clases[v.estado] || "pendiente"}" data-action="exoticoDetalle" data-id="${esc(v.id)}" tabindex="0" aria-label="Ver detalle del vale ${esc(v.folio)}">
    ${v.estado === "cancelado" ? '<span class="vale-activo-cancel-watermark" aria-hidden="true"><span>CANCELADO</span></span>' : ""}
    <div class="provider-card-top"><span class="provider-avatar" aria-hidden="true">${esc(valePassInitials(v.proveedor))}</span>
      <span class="provider-card-name"><strong>${esc(v.proveedor)}</strong><small>${v.tipo === "cambio" ? "Cambio físico" : "Devolución de sobrantes"}</small></span>
      <span class="provider-state-chip">${esc(EXOTICO_ESTADOS[v.estado] || v.estado)}</span></div>
    <div class="provider-card-ops"><span title="Folio del vale">▣ &nbsp;<b>${esc(v.folio)}</b></span><span title="Área">⌖ &nbsp;Aduana Exótico</span></div>
    <div class="provider-card-created">Elaborado${hora ? ` ${esc(hora)}` : ""} · ${esc(creador?.nombre || creador?.email || "Usuario no registrado")}</div>
    <div class="provider-card-secondary">
      <span class="provider-mini-pill">Fecha ${esc(valePassDate(v.fecha))}</span>
      ${v.partidas.map(p=>`<span class="provider-mini-pill">${esc([p.material,`${p.cantidad} ${p.unidad}`,p.referencia,p.clasificacion].filter(Boolean).join(" · "))}</span>`).join("")}
      ${v.folioAnterior ? `<span class="provider-mini-pill">Reemite ${esc(v.folioAnterior)}</span>` : ""}
      <span class="provider-mini-pill ${firmadas === 4 ? "success" : ""}">Firmas ${firmadas}/4</span>
      <span class="provider-card-actions">
        ${!exoticoEsCerrado(v) ? renderValeActivoAction(v,"exoticoQr","Ver QR","M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM21 15v4h-2v2h-4") : ""}
        ${renderKanbanDetailsButton()}
      </span>
    </div>
    ${renderFirmasExotico(firmas)}
    ${acciones ? `<div class="row vale-actions">${acciones}</div>` : ""}
    ${renderKanbanMovementPanel(movimientos)}
  </article>`;
}

function tarjetaHistorialExotico(v){
  const autorizacion=(v.movimientos || []).find(m=>m.titulo==="Autorizar · Compras");
  const tono=v.estado==="cancelado" || v.estado==="aclaracion" ? "bad" : v.estado==="concluido" ? "ok" : "info";
  const eventos=[...(v.movimientos || [])].sort((a,b)=>a.ts-b.ts);
  return `<article class="vale-history-card" data-action="exoticoDetalle" data-id="${esc(v.id)}" tabindex="0" aria-label="Ver detalle del vale ${esc(v.folio)}">
    <div class="vale-history-card-head"><div><h3>${esc(v.proveedor)}</h3><small>${esc(v.folio)} · Aduana Exótico · ${v.tipo==="cambio" ? "Cambio físico" : "Devolución de sobrantes"}</small></div>
      <span class="pill"><span class="dot ${tono}"></span>${esc(EXOTICO_ESTADOS[v.estado] || v.estado)}</span></div>
    <div class="meta" style="margin-top:10px">
      <span class="pill">Fecha: ${esc(valePassDate(v.fecha))}</span>
      ${autorizacion ? `<span class="pill">Autoriza: ${esc(autorizacion.nombre || autorizacion.email)}</span>` : ""}
      ${v.folioAnterior ? `<span class="pill">Reemite: ${esc(v.folioAnterior)}</span>` : ""}
    </div>
    <div class="vale-timeline">${eventos.length ? eventos.map(m=>{
      const color=m.titulo==="Vale cancelado" || m.titulo==="Diferencia registrada" ? "bad" : m.titulo==="Salida registrada" ? "warn" : m.titulo==="Autorizar · Compras" || m.titulo.includes("Verificar reposición") ? "ok" : "";
      const titulo=m.titulo==="Autorizar · Compras" ? "Vale autorizado" : m.titulo;
      return `<div class="vale-timeline-item ${color ? `is-${color}` : ""}"><div class="vale-timeline-title">${esc(titulo)}</div><div class="vale-timeline-meta">${esc([valeHistoryDateTime(m.ts),m.nombre,m.email!==m.nombre ? m.email : "",m.observacion].filter(Boolean).join(" · "))}</div></div>`;
    }).join("") : '<div class="vale-timeline-meta">Sin movimientos registrados.</div>'}</div>
  </article>`;
}

async function renderHistorialExotico(){
  currentView="historial_exotico";
  const previo=document.getElementById("filtrosHistorialExotico");
  const filtros=previo ? Object.fromEntries(new FormData(previo)) : {};
  appEl.innerHTML=`<section class="provider-dashboard-modern">
    <div class="provider-dashboard-hero"><div class="provider-dashboard-hero-copy"><div class="provider-dashboard-hero-icon" aria-hidden="true">🧭</div><div><h2>Historial de devoluciones de Exótico</h2><p>Recorrido desde la elaboración hasta el cierre o cancelación.</p></div></div><div class="provider-dashboard-date" id="exoticoHistorialTotal" role="status"></div></div>
    <form class="dashboard-toolbar" id="filtrosHistorialExotico" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
      <input type="search" name="buscar" aria-label="Buscar en el historial" placeholder="Folio, proveedor, material..." value="${esc(filtros.buscar || "")}">
      <input type="date" name="desde" aria-label="Fecha inicial" value="${esc(filtros.desde || "")}">
      <input type="date" name="hasta" aria-label="Fecha final" value="${esc(filtros.hasta || "")}">
      <select name="estado" aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(EXOTICO_ESTADOS).map(([key,label])=>`<option value="${key}" ${filtros.estado===key ? "selected" : ""}>${esc(label)}</option>`).join("")}</select>
      <button type="submit">Aplicar filtros</button><button type="button" class="secondary" id="refrescarHistorialExotico">Actualizar</button>
    </form>
    <div class="vale-history-grid" id="historialExoticoResultados"></div>
  </section>`;
  const form=document.getElementById("filtrosHistorialExotico");
  const resultados=document.getElementById("historialExoticoResultados");
  const total=document.getElementById("exoticoHistorialTotal");
  let cache=null;
  let rangoCargado="";
  let peticion=0;
  async function consultar(refrescar=false){
    const {buscar,desde,hasta,estado}=Object.fromEntries(new FormData(form));
    const version=++peticion;
    if(desde && hasta && desde>hasta){
      total.textContent="";
      resultados.innerHTML='<div class="card">La fecha inicial debe ser anterior o igual a la fecha final.</div>';
      return;
    }
    try{
      const rango=desde+"|"+hasta;
      if(refrescar || !cache || rango!==rangoCargado){
        total.textContent="Cargando…";
        const condiciones=[];
        if(desde) condiciones.push(where("creadoTs",">=",new Date(desde+"T00:00:00").getTime()));
        if(hasta){
          const fin=new Date(hasta+"T00:00:00");fin.setDate(fin.getDate()+1);
          condiciones.push(where("creadoTs","<",fin.getTime()));
        }
        const snap=await getDocs(query(collection(db,EXOTICO_COL),...condiciones,orderBy("creadoTs","desc"),limit(300)));
        if(version!==peticion || !form.isConnected) return;
        cache=snap.docs.map(d=>{const v=d.data();return {...v,id:d.id,folio:folioExotico(v)};});
        rangoCargado=rango;
      }
      const texto=buscar.trim().toLocaleLowerCase("es-MX");
      const lista=cache.filter(v=>(!estado || v.estado===estado) &&
        [v.folio,v.proveedor,...v.partidas.flatMap(p=>[p.material,p.referencia])].join(" ").toLocaleLowerCase("es-MX").includes(texto));
      exoticoHistorialVales=lista;
      total.textContent=lista.length+" registros";
      resultados.innerHTML=lista.map(tarjetaHistorialExotico).join("") || '<div class="card">No hay devoluciones que coincidan con los filtros.</div>';
    }catch(error){
      if(version!==peticion || !form.isConnected) return;
      console.warn("No se pudo cargar el historial de Exótico",error);
      total.textContent="";
      resultados.innerHTML='<div class="card">No se pudo cargar el historial. Verifica la conexión e inténtalo de nuevo.</div>';
    }
  }
  form.onsubmit=e=>{e.preventDefault();consultar();};
  document.getElementById("refrescarHistorialExotico").onclick=()=>consultar(true);
  await consultar();
}

async function renderDevolucionesExotico({ historial=false, buscar="" }={}){
  if(!puedeVerExotico()) return toast("Acceso restringido","Tu perfil no puede consultar devoluciones de Exótico.","warn");
  if(historial) return renderHistorialExotico();
  currentView = "devoluciones_exotico";
  const view = currentView;
  appEl.innerHTML = '<div class="card" role="status">Cargando devoluciones de Exótico…</div>';
  try{
    const ref=collection(db,EXOTICO_COL);
    const activos=query(ref,where("estado","in",EXOTICO_ACTIVOS),limit(150));
    const consultas=[activos,query(ref,where("actualizadoTs",">=",daysAgoStartTs(0)),orderBy("actualizadoTs","desc"),limit(100))];
    const docs=(await Promise.all(consultas.map(q=>getDocs(q)))).flatMap(s=>s.docs);
    if(currentView !== view) return;
    exoticoVales=[...new Map(docs.map(d=>{
      const v=d.data();
      return [d.id,{...v,id:d.id,folio:folioExotico(v)}];
    })).values()]
      .filter(v=>!exoticoEsCerrado(v) || isSameDay(v.actualizadoTs,new Date()))
      .sort((a,b)=>b.actualizadoTs-a.actualizadoTs);
    const lanes=[
      ["Por validar y autorizar",["elaborado","validado"]],
      ["Recolección",["autorizado","pendiente_recoleccion","conformidad","aclaracion"]],
      ["Reposición",["pendiente_reposicion"]],
      ["Concluidos / Cancelados",["concluido","cancelado"]]
    ];
    appEl.innerHTML=`<section class="provider-dashboard-modern vale-dashboard-modern">
      <div class="provider-dashboard-hero"><div class="provider-dashboard-hero-copy"><div class="provider-dashboard-hero-icon" aria-hidden="true">📦</div><div><h2>${historial ? "Historial de devoluciones" : "Devoluciones de Exótico"}</h2><p>Sobrantes, cambios físicos y reposiciones</p></div></div><div class="provider-dashboard-date">${esc(new Date().toLocaleDateString("es-MX"))}</div></div>
      <div class="dashboard-toolbar vale-dashboard-head provider-summary-tools"><div class="provider-summary" aria-label="Resumen de devoluciones">
        ${[[exoticoVales.filter(v=>v.fecha===todayISO()).length,"Vales de hoy","▣",""],[exoticoVales.filter(v=>v.estado==="pendiente_reposicion").length,"Pendientes de reposición","↗","bad"],[exoticoVales.filter(v=>v.estado==="concluido").length,"Concluidos","✓","final"]].map(([total,label,icon,tone])=>`<div class="provider-summary-item ${tone}"><span class="provider-summary-icon" aria-hidden="true">${icon}</span><span class="provider-summary-copy"><strong>${total}</strong><span>${label}</span></span></div>`).join("")}
      </div><div class="vale-dashboard-tools">
      <input type="search" id="buscarExotico" aria-label="Buscar devoluciones" placeholder="Buscar folio, proveedor o material" value="${esc(buscar)}">
      ${!historial && puedeOperarExotico("calidad") ? exoticoBtn("exoticoNuevo","Nuevo vale") : ""}
      ${exoticoBtn(historial ? "exoticoTablero" : "exoticoHistorial",historial ? "Dashboard" : "Historial")}
      ${exoticoBtn(historial ? "exoticoHistorial" : "exoticoTablero","Actualizar")}
      </div></div>
      <div class="grid vales-grid vale-personal-board" id="tableroExotico"></div></section>`;
    const search=document.getElementById("buscarExotico");
    function pintar(){
      const texto=search.value.trim().toLocaleLowerCase("es-MX");
      const datos=exoticoVales.filter(v=>[v.folio,v.proveedor,...v.partidas.map(p=>p.material)].join(" ").toLocaleLowerCase("es-MX").includes(texto));
      document.getElementById("tableroExotico").innerHTML=lanes.map(([titulo,estados])=>{
        const items=datos.filter(v=>estados.includes(v.estado));
        return `<div class="col provider-stage active"><div class="provider-stage-head"><span>${titulo}</span><span class="provider-stage-count">${items.length}</span></div><div class="vale-personal-stage-list">${items.map(tarjetaExotico).join("") || '<div class="provider-empty">Sin vales</div>'}</div></div>`;
      }).join("");
    }
    search.addEventListener("input",pintar);
    pintar();
    return true;
  }catch(error){
    if(currentView !== view) return;
    console.warn("No se pudieron cargar devoluciones de Exótico",error);
    appEl.innerHTML=`<div class="card"><h3>No se pudieron cargar las devoluciones</h3><p>Verifica la conexión y las reglas de Firestore del módulo.</p>${exoticoBtn(historial ? "exoticoHistorial" : "exoticoTablero","Reintentar")}</div>`;
  }
}

function dialogoExotico(titulo,contenido,guardar){
  const d=document.createElement("dialog");
  d.className="vale-activo-detail-dialog";
  d.innerHTML=`<div class="vale-activo-detail-head"><h3>${esc(titulo)}</h3></div><form class="vale-activo-detail-body">${contenido}<p role="alert" hidden></p><div class="row"><button type="submit" class="ok">Confirmar</button><button type="button" class="secondary">Cancelar</button></div></form>`;
  d.querySelector('.row button[type="button"]').onclick=()=>d.close();
  d.addEventListener("close",()=>d.remove(),{once:true});
  d.querySelector("form").onsubmit=async e=>{
    e.preventDefault();
    const submit=d.querySelector('button[type="submit"]');
    submit.disabled=true;
    try{await guardar(new FormData(e.currentTarget));d.close();}
    catch(error){const aviso=d.querySelector('[role="alert"]');aviso.hidden=false;aviso.textContent=error.message || "No se pudo confirmar la operación.";}
    finally{submit.disabled=false;}
  };
  document.body.append(d);d.showModal();
  return d;
}

function exoticoEvento(titulo,observacion="",identidad=currentUser){
  return {titulo,observacion,ts:Date.now(),uid:identidad.uid,nombre:identidad.nombre || identidad.email || "",email:identidad.email || ""};
}

function nuevoValeExotico(){
  if(!puedeOperarExotico("calidad")) return;
  const partida=`<fieldset class="two"><label>Material <input name="material" maxlength="150" required></label>
    <label>Cantidad <input name="cantidad" type="number" min="0.001" step="any" required></label>
    <label>Unidad <input name="unidad" maxlength="30" required></label>
    <label>Referencia documental <input name="referencia" maxlength="150" required></label>
    <label>Clasificación o incumplimiento <input name="clasificacion" maxlength="150" required></label></fieldset>`;
  const d=dialogoExotico("Nuevo vale de Exótico",`
    <label>Proveedor <input name="proveedor" maxlength="120" required></label>
    <label>Tipo <select name="tipo"><option value="sobrante">Devolución de sobrantes</option><option value="cambio">Cambio físico</option></select></label>
    <label>Folio cancelado que reemplaza, si aplica <input name="folioAnterior" maxlength="36"></label>
    <div class="exotico-partidas">${partida}</div><button type="button" class="secondary exotico-agregar">Agregar partida</button>`,
    async data=>{
      const campos=["material","cantidad","unidad","referencia","clasificacion"];
      const valores=campos.map(c=>data.getAll(c));
      const partidas=valores[0].map((_,i)=>Object.fromEntries(campos.map((c,j)=>[c,c==="cantidad" ? Number(valores[j][i]) : String(valores[j][i]).trim()])));
      const proveedor=String(data.get("proveedor")).trim();
      if(!proveedor || partidas.some(p=>campos.some(c=>!p[c]) || !Number.isFinite(p.cantidad) || p.cantidad<=0)) throw new Error("Completa el proveedor y los datos de cada partida.");
      const ref=doc(collection(db,EXOTICO_COL));
      const evento=exoticoEvento("Vale creado");
      const fecha=todayISO();
      const folioAnio=fecha.slice(0,4);
      const consecutivo=doc(db,EXOTICO_CONSECUTIVOS,folioAnio);
      await runTransaction(db,async tx=>{
        const anterior=(await tx.get(consecutivo)).data()?.ultimoNumero ?? 0;
        const folioNumero=anterior+1;
        tx.set(consecutivo,{ultimoNumero:folioNumero,ultimoValeId:ref.id});
        tx.set(ref,{
          folioAnio,folioNumero,fecha,proveedor,tipo:String(data.get("tipo")),partidas,
          folioAnterior:String(data.get("folioAnterior")).trim(),estado:"elaborado",creadoPorUid:currentUser.uid,
          creadoTs:evento.ts,actualizadoTs:evento.ts,movimientos:[evento]
        });
      });
      await renderDevolucionesExotico();
    });
  const agregar=d.querySelector(".exotico-agregar");
  agregar.onclick=()=>{const div=d.querySelector(".exotico-partidas");if(div.children.length<20) div.insertAdjacentHTML("beforeend",partida);};
}

async function moverValeExotico(id,inicial,destino,evento){
  const ref=doc(db,EXOTICO_COL,id);
  await runTransaction(db,async tx=>{
    const v=(await tx.get(ref)).data();
    if(!v || v.estado!==inicial) throw new Error("El vale cambió de estado. Actualiza el tablero.");
    tx.update(ref,{estado:destino,actualizadoTs:evento.ts,movimientos:[...v.movimientos,evento]});
  });
}

function abrirMovimientoExotico(action,id){
  const v=exoticoBuscar(id);
  if(!v || !puedeVerExotico()) return;
  let info=EXOTICO_TRANSICIONES[v.estado];
  if(action==="exoticoIncidencia" && ["pendiente_recoleccion","conformidad"].includes(v.estado) && puedeOperarExotico("guardia")){
    info=["aclaracion","Diferencia registrada","guardia","Describe la inconsistencia"];
  }else if(action==="exoticoCancelar" && !exoticoEsCerrado(v) && v.estado!=="pendiente_reposicion" && currentUser.role===ROLES.ADMIN){
    info=["cancelado","Vale cancelado",null,"Motivo de la cancelación"];
  }else if(action!=="exoticoAvanzar" || !info || !puedeOperarExotico(info[2])) return;
  const [destino,titulo,,campo]=info;
  dialogoExotico(titulo,campo ? `<label>${esc(campo)}<textarea name="observacion" maxlength="400" required></textarea></label>` : `<p>Confirma el movimiento del folio ${esc(v.folio)}.</p>`,async data=>{
    const observacion=String(data.get("observacion")||"").trim();
    if(campo && !observacion) throw new Error("Captura la información solicitada.");
    await moverValeExotico(id,v.estado,destino,exoticoEvento(titulo,observacion));
    await renderDevolucionesExotico();
  });
}

async function salidaValeExotico(id){
  const v=exoticoBuscar(id);
  if(!puedeOperarExotico("guardia") || v?.estado!=="conformidad" || !await loadFeatureDependencies("camera","la cámara")) return;
  let guardia;
  const d=dialogoExotico("Registrar salida",`<p>Escanea tu gafete y registra la referencia del cotejo y la evidencia de salida.</p><div id="lectorExotico"></div><p id="estadoLectorExotico" role="status"></p><label>Referencia de la evidencia <input name="evidencia" maxlength="200" required></label>`,async data=>{
    const evidencia=String(data.get("evidencia")||"").trim();
    if(!guardia || !evidencia) throw new Error("Valida tu gafete y captura la evidencia.");
    await moverValeExotico(id,"conformidad",v.tipo==="cambio" ? "pendiente_reposicion" : "concluido",exoticoEvento("Salida registrada",evidencia,guardia));
    await renderDevolucionesExotico();
  });
  const scanner=new Html5Qrcode("lectorExotico");
  const estado=d.querySelector("#estadoLectorExotico");
  let running=false, validating=false;
  async function stop(){
    if(!running) return;
    running=false;
    try{await scanner.stop();scanner.clear();}catch{}
  }
  d.addEventListener("close",stop,{once:true});
  try{
    await scanner.start({facingMode:"environment"},{fps:8,qrbox:200},async text=>{
      if(validating || guardia || !d.open) return;
      validating=true;
      try{
        guardia=await validarCredencialGuardiaValeActivo(parseRondineroGuardiaQr(String(text).trim()));
        if(guardia.uid!==currentUser?.uid){guardia=null;throw new Error("Escanea el gafete de la cuenta de Guardia que inició sesión.");}
        estado.textContent=`Gafete validado: ${guardia.nombre}`;
        await stop();
      }catch(error){estado.textContent=error.message || "Gafete no válido.";}
      finally{validating=false;}
    },()=>{});
    running=true;if(!d.open || guardia) await stop();
  }catch{estado.textContent="No se pudo iniciar la cámara.";}
}

async function verQrExotico(id){
  const v=exoticoBuscar(id);
  if(!puedeVerExotico() || !v || exoticoEsCerrado(v) || !await loadFeatureDependencies("qr","el QR")) return;
  currentView="qr_exotico";
  const payload=EXOTICO_QR+id;
  appEl.innerHTML=renderValePermisoPass({
    title:"Vale de Devolución de Exótico",kindLabel:"Folio",tipo:v.folio,payload,folio:v.folio,
    personLabel:"Proveedor",nombre:v.proveedor,dato1:v.partidas.map(p=>`${p.material} · ${p.cantidad} ${p.unidad}`).join(" | "),
    factTypeLabel:"Tipo",tipoPermiso:v.tipo==="cambio" ? "Cambio físico" : "Sobrantes",
    fecha:valePassDate(v.fecha),autoriza:v.movimientos.find(m=>m.titulo==="Autorizar · Compras")?.nombre || "Pendiente",
    instrucciones:"Presenta el QR de este vale al recoger el material. La entrega requiere la verificación de Seguridad.",
    volverAction:"exoticoTablero"
  });
  setupValePassActions({payload,folio:v.folio,filename:`${v.folio}.png`,shareText:`Vale de devolución ${v.folio}`});
}
