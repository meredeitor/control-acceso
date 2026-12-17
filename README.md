# Control de Acceso Unificado

Aplicacion PWA para control operativo de accesos, citas, vales, bitacora de guardias, reportes y rondines de seguridad.

Version actual de produccion: `v290`.

Aplicacion publicada: https://meredeitor.github.io/control-acceso/

## Novedades de v290

- Devoluciones de Exótico se oculta del menú principal.

## Novedades de v289

- El reporte de Permisos internos muestra los minutos registrados por nómina para revisión de RH.

## Novedades de v288

- Permisos internos incorpora historial. Reportes incluye conteos y tiempos de permisos internos por área.

## Novedades de v287

- Permisos internos reúne contadores, búsqueda y acciones en una sola barra.

## Novedades de v286

- Permisos internos incorpora un encabezado con icono, subtítulos por etapa y búsqueda por nombre, nómina o área.

## Novedades de v285

- Permisos internos muestra los movimientos en una línea de tiempo con fecha y hora.

## Novedades de v284

- Permisos internos registra Baño y Servicio Médico con el gafete y muestra las etapas en el Kanban.

## Novedades de v283

- Proveedores y kiosco incorporan Recepción de Herramentales, con una cita por bloque de 30 minutos.

## Novedades de v282

- Los vales de personal e IMSS usan folios semanales reservados en Firestore.

## Novedades de v281

- Vales de activo agrega el retorno de suajes reparados con fecha estimada opcional y permite a Administración reabrir los que se cerraron al salir.

## Novedades de v280

- Sesiones activas y Último resumen muestran iconos propios.

## Novedades de v279

- Jefe de TI puede autorizar con PIN los vales de personal que le asignen.

## Novedades de v278

- Mis pases pendientes permite consultar el QR sin habilitar el acceso antes de la autorización.

## Novedades de v277

- Administración puede inicializar el consecutivo anual de Vales de activo desde el tablero.

## Novedades de v276

- Vales de activo usa un consecutivo anual compartido, inicializado con el mayor folio existente.

## Novedades de v275

- El rol Jefe puede ver sus propios vales a partir de la autorización.

## Novedades de v274

- El tablero de Vales de activo se actualiza con los registros confirmados por Firebase.

## Novedades de v273

- Visitantes verifica citas duplicadas y confirma el borrado en Firebase antes de retirar la tarjeta.

## Novedades de v272

- Devoluciones de Exótico incorpora tablero, historial, detalle, folios anuales, QR por vale y el rol Calidad Exótico.

## Novedades de v271

- Los vales de activo cerrados se muestran en el tablero únicamente el día del cierre.

## Novedades de v270

- Las tarjetas de Vales de activo cancelados muestran la marca de agua CANCELADO.

## Novedades de v269

- El tablero de Vales de activo muestra a los autorizadores sus vales propios y los pendientes asignados.

## Novedades de v268

- El historial de Vales de personal permite a Administración corregir el regreso con la fecha y hora reales.

## Novedades de v267

- Vales de activo incluye modalidades de retorno y nuevas opciones de tipo y motivo en la app y el kiosco.

## Novedades de v266

- Jefe de Desarrollo se incluye entre los autorizadores de vales de personal.

## Novedades de v265

- Nuevos roles Desarrollo y Jefe de Desarrollo para citas de proveedores y vales de activo. Jefe de Desarrollo también puede crear vales de personal.

## Novedades de v264

- Los iconos de acción de Vales de personal se alinean horizontalmente en teléfonos.

## Novedades de v263

- Las acciones de las tarjetas de Vales de personal usan botones de 34 × 34 px en teléfonos.

## Novedades de v262

- Vales de activo incluye detalle, edición pendiente, salida sin regreso, solicitud por WhatsApp y opciones de residuos.
- Las tarjetas de Vales de personal muestran acciones con iconos y tooltips.

## Novedades de v261

- Se carga el permiso individual para autorizar vales de activo al iniciar sesión.

## Novedades de v260

- El Kanban de Vales de activo adopta la estructura visual compacta de las tarjetas de Proveedores.
- Las tarjetas muestran estado, folio, departamento, elaboración, activo, autorizador y progreso de firmas.
- QR y movimientos utilizan iconos alineados; las acciones operativas permanecen como botones visibles.
- Firmas y responsables permanece plegado y utiliza fuentes compactas congruentes con la tarjeta.

## Novedades de v259

- Los vales de activo muestran las evidencias de Elaboró, Autorizó, Guardia de salida y Guardia de regreso.
- La firma de Elaboró se obtiene del usuario que crea el vale y la autorización conserva la validación mediante PIN.
- La salida y el regreso siguen requiriendo escanear y validar en Firebase el gafete de un Guardia activo.
- Las firmas se muestran en la tarjeta, el pase descargable y el historial de movimientos.

## Novedades de v258

- Los vales de personal pendientes separan Compartir QR y Solicitar autorizacion según su destinatario.
- Solicitar autorizacion abre WhatsApp instalado con los datos del vale y el enlace al modulo del autorizador.
- La vista del QR permanece abierta para guardar o compartir el pase al regresar de WhatsApp.
- El mismo comportamiento se aplica en la aplicación principal y en el kiosco de vales de personal.

## Novedades de v257

- Jefe de Compras recibe el permiso `crear_cita_visitante` para generar citas y QR de visitantes.
- Los permisos guardados de versiones anteriores se migran al esquema 8.
- El cambio no agrega facultades de Guardia, edición, cancelación ni autorización especial.

## Novedades de v256

- El buscador del dashboard de Proveedores ya no reconstruye el campo mientras se escribe en telefono o tablet.
- La busqueda tactil se confirma con Enter/Buscar o al terminar la captura, conservando el teclado y los caracteres escritos.
- Facturas y ordenes de compra se acomodan en una columna en telefono y tablet, con ajuste completo de numeros largos.

## Novedades de v255

- El formulario de visitantes permite elegir Visita normal, Visita especial o Devolucion.
- Visita normal queda seleccionada por defecto.
- Las tarjetas especiales se muestran en ambar y las devoluciones en violeta, con una etiqueta visible.
- Visita especial conserva la autorizacion administrativa; Devolucion utiliza el flujo normal de visitantes.

## Novedades de v254

- Aplicacion principal dividida en modulos para facilitar mantenimiento y pruebas.
- Dependencias de Firebase, QR, camara, Excel, PDF y graficas alojadas en el proyecto con versiones fijas.
- Carga diferida de camara, QR, Excel, PDF y graficas solamente cuando se necesitan.
- Pantalla de inicio de sesion disponible mientras se validan credenciales y permisos.
- Pantalla de recuperacion y diagnostico cuando el dispositivo no puede completar el arranque.
- Una sola cita por horario para Aduana Peleteria, Avios y Otros.
- Service Worker, Manifest y control de actualizaciones alineados con v254.

## Modulos principales

- Proveedores: citas, autorizacion, entrada, salida, dictamen y trazabilidad.
- Visitantes: citas y flujo independiente de registro, entrada y finalizacion.
- Vales de salida de activo: solicitud, autorizacion, QR y salida fisica de activos.
- Vales de salida de personal: registro y seguimiento de salidas de personal.
- Bitacora de novedades: registro operativo por guardia mediante credencial QR.
- Rondinero: rondines digitales por puntos QR.
- Reportes: indicadores, historiales y exportacion a Excel.
- Configuracion: usuarios, roles, permisos, proveedores y catalogos.

## Tecnologia

- HTML, CSS y JavaScript con fuente modular y compilacion optimizada para navegador.
- Firebase Authentication para sesiones.
- Firebase Firestore como base de datos.
- LocalStorage e IndexedDB para soporte local/offline-first.
- Service Worker y Manifest para funcionamiento PWA.
- Codigos QR para citas, vales, rondines y tarjetas de guardia.
- Dependencias locales con versiones fijas; la operacion no depende de unpkg, jsDelivr o cdnjs.

Archivos principales:

- `index.html`: estructura principal y pantalla inicial de acceso.
- `app.css`: estilos de la aplicacion.
- `src/`: modulos fuente de autenticacion, proveedores, visitantes, vales, rondinero y reportes.
- `assets/app.min.js`: compilacion productiva generada desde `src/`.
- `vendor/`: dependencias externas conservadas localmente con versiones fijas.
- `dependency-loader.js`: carga componentes pesados solo cuando se utilizan.
- `diagnostico.html`: diagnostico y reparacion de cache por dispositivo.
- `service-worker.js`: cache PWA.
- `manifest.json`: configuracion de instalacion.
- `version.json`: version productiva publicada.
- `reglas.txt`: reglas sugeridas para Firestore.

## Roles

La app contempla roles operativos como:

- Administrador
- Coordinador / Supervisor
- Guardia
- Compras
- Jefe de compras
- Anfitrion
- Jefe
- Calidad
- Contraloria
- Proveedor

Los permisos se controlan desde la configuracion de usuarios y desde las reglas de Firestore.

## Proveedores

El modulo de proveedores gestiona el acceso de transportistas, proveedores y visitas relacionadas con operacion.

Funciones principales:

- Dashboard independiente de proveedores.
- Creacion de nueva cita de proveedor.
- Consulta de citas de proveedores.
- Validacion de horarios disponibles.
- Bloqueo de citas a las 5:00 pm o despues.
- Registro de llegada.
- Flujo de entrada, dentro, salida y finalizacion.
- Captura de guardia y gafete.
- Confirmacion de OC y factura cuando aplica.
- Dictamen operativo: pendiente, aceptado o rechazado.
- QR por cita para agilizar caseta.
- Historial por dia y busqueda por folio/QR.

Los proveedores usan la coleccion `visitas`.

## Visitantes

Visitantes tiene flujo separado de proveedores para evitar mezclar informacion operativa.

Funciones principales:

- Dashboard independiente de visitantes.
- Nueva cita de visitante sin selector de tipo proveedor/visitante.
- Tabla propia en Firestore mediante la coleccion `visitantes`.
- Registro de anfitrion, motivo y datos del visitante.
- Entrada y finalizacion del visitante.
- Sin estado `Despachado`; el flujo pasa de `Dentro` a `Finalizado`.
- QR por cita de visitante.
- Historial y consulta separada desde el sidebar.

La separacion permite operar visitantes sin afectar la tabla historica de proveedores.

## Citas y horarios

La agenda no permite generar citas fuera del horario permitido.

Reglas actuales:

- Los horarios de 5:00 pm y 5:30 pm no se muestran.
- No se puede crear una cita a las 5:00 pm o despues.
- No se puede editar una cita para dejarla a las 5:00 pm o despues.
- Se valida capacidad por area y horario.
- Aduana Peleteria, Avios y Otros permiten una sola cita por horario.
- Las citas canceladas dejan de consumir capacidad.
- Las citas del mismo dia requieren al menos 30 minutos de anticipacion y se programan en bloques cerrados de 30 minutos.

## Vales de salida de activo

Este modulo controla la salida fisica de activos mediante autorizacion y QR.

Funciones principales:

- Creacion de vale de activo.
- Captura de solicitante, area, descripcion y datos del activo.
- Flujo de autorizacion segun rol.
- Generacion/consulta de QR del vale.
- Registro de salida en caseta.
- Consulta de vales activos y recientes.
- Sincronizacion con Firestore y respaldo local.

Coleccion principal: `vales_activos`.

## Vales de salida de personal

Este modulo registra salidas de personal y conserva trazabilidad del evento.

Funciones principales:

- Creacion de vale de salida de personal.
- Captura de empleado, area, motivo y fecha.
- Autorizacion segun permisos.
- QR para validacion en caseta.
- Registro de salida.
- Consulta de vales del dia.
- Cierre y seguimiento del estado.

Coleccion principal: `vales_personal`.

## Bitacora de novedades

La bitacora permite que guardias registren novedades del turno.

Funciones principales:

- Consulta por fecha.
- Registro de novedad con titulo, texto, fecha y hora.
- Identificacion del guardia real mediante tarjeta `QR Guardia`.
- Registro del operador de sesion de la tablet.
- Soporte para tablets compartidas.
- Sin fotos ni videos para no saturar Firebase.

Coleccion principal: `bitacora_guardia`.

## Rondinero

El modulo Rondinero permite ejecutar rondines de seguridad por medio de puntos de control con QR.

Flujo administrativo:

1. El administrador o supervisor registra puntos de control.
2. Cada punto tiene nombre, ubicacion, descripcion y codigo QR.
3. Se crean rutas con los puntos que debe visitar el guardia.
4. Desde Configuracion > Usuarios se puede generar el `QR Guardia`.
5. El administrador consulta historial, cumplimiento, avance y detalle de recorridos.

Flujo del guardia:

1. El guardia entra a `Mi rondin` desde su sidebar.
2. Antes de iniciar, escanea su tarjeta `QR Guardia`.
3. Selecciona la ruta asignada.
4. Inicia el rondin.
5. Escanea los QR de los puntos visitados.
6. Puede reportar novedades durante el recorrido.
7. Cierra el rondin al finalizar.

El rondinero guarda:

- Guardia identificado por QR.
- Usuario de la tablet que tenia la sesion abierta.
- Fecha y hora.
- Punto de control.
- Ubicacion.
- Estatus.
- Observaciones.
- Novedades reportadas.
- Tiempo total y avance del recorrido.

Colecciones principales:

- `rondinero_puntos`
- `rondinero_rutas`
- `rondinero_rondines`
- `rondinero_eventos`

Nota: el modulo no guarda fotos ni videos para evitar saturar Firebase.

## Uso compartido de tablet

En caseta puede existir una sesion fija abierta en la misma tablet. Para identificar al guardia real, la app usa una tarjeta QR por guardia.

Esto aplica en:

- Rondinero.
- Bitacora de novedades.

Cuando el guardia escanea su QR, el sistema registra dos identidades:

- Guardia real: quien ejecuta el rondin o registra la novedad.
- Operador de sesion: usuario que esta autenticado en la tablet.

## Reportes

La app incluye reportes e historiales para seguimiento operativo.

Funciones principales:

- Historial por dia.
- Reportes por rango de fechas.
- Indicadores de visitas, estados, tiempos y puntualidad.
- Reportes de cumplimiento del Rondinero.
- Cumplimiento por guardia.
- Cumplimiento por turno.
- Detalle de recorrido.
- Exportacion a Excel hasta el dia actual.

Los reportes por rango consultan Firestore cuando hay conexion y usan datos locales como respaldo cuando no hay internet.

## Depuracion de datos

La app tiene funciones administrativas para limpiar informacion operativa:

- `Depurar (<= hoy)`: elimina registros con fecha hasta el dia actual.
- `Depurar (+30 dias)`: elimina registros mayores a 30 dias.

Estas depuraciones incluyen:

- Citas de proveedores.
- Citas de visitantes.
- Vales de salida de activos.
- Vales de salida de personal.
- Bitacora de novedades.
- Rondines y eventos del Rondinero.
- Resumenes diarios relacionados.

No se borran:

- Usuarios.
- Proveedores del catalogo.
- Puntos QR del Rondinero.
- Rutas del Rondinero.
- Configuracion general.

## Ahorro de datos Firebase

La app esta pensada para reducir consumo de Firestore y evitar lecturas/escrituras innecesarias.

Medidas aplicadas:

- No usa `onSnapshot`; evita listeners en tiempo real consumiendo lecturas constantes.
- Usa lecturas puntuales con `getDocs` y `getDoc`.
- Usa cache local con `localStorage` e `IndexedDB`.
- Usa TTL de lectura para no consultar Firestore en cada cambio de vista.
- El dashboard se sincroniza cada 5 minutos solo si la app esta visible.
- El auto-sync no reenvia citas sin cambios; solo sube registros nuevos o modificados.
- Rondinero no guarda fotos ni videos.
- Bitacora no guarda evidencia pesada.
- Reportes por rango se ejecutan solo cuando el usuario los solicita.
- Las consultas tienen limites por coleccion para controlar lectura masiva.

TTL principales:

- Citas del dia: 5 minutos.
- Vales de activos: 10 minutos.
- Vales de personal: 5 minutos.
- Bitacora: 3 minutos.
- Rondinero: 3 minutos.
- Usuarios pendientes: 5 minutos.

Zonas que mas pueden consumir cuando se usan:

- Reportes y exportaciones por rango.
- Rondinero administrativo con historial y eventos.
- Administracion de usuarios.
- Depuraciones masivas, porque eliminan documentos en varias colecciones.

## Colecciones Firestore

Colecciones principales usadas por la app:

- `users`
- `proveedores`
- `visitas`
- `visitantes`
- `vales_activos`
- `vales_personal`
- `bitacora_guardia`
- `presence`
- `resumen_diario`
- `rondinero_puntos`
- `rondinero_rutas`
- `rondinero_rondines`
- `rondinero_eventos`

## Reglas de Firestore

Las reglas deben publicarse manualmente en Firebase Console tomando como base `reglas.txt`.

Puntos importantes:

- Proveedores usan `visitas`.
- Visitantes usan `visitantes`.
- Rondinero debe permitir que el guardia trabaje con la sesion de la tablet mediante `operadorUid`.
- Bitacora debe permitir guardar novedades cuando el usuario autenticado sea el operador de sesion.
- Administrador y supervisor conservan acceso de consulta y seguimiento.

Si aparece `FirebaseError: Missing or insufficient permissions`, revisar primero:

- Que `reglas.txt` este publicado en Firebase.
- Que el usuario tenga el rol y permisos correctos.
- Que el documento guarde `operadorUid` igual al usuario autenticado.
- Que la tarjeta QR del guardia sea valida.

## PWA y cache

Cuando se publique una nueva version, se debe mantener sincronizado:

1. `APP_VERSION` en `src/auth.js`.
2. `version.json`.
3. `SW_VERSION` y `CACHE_NAME` en `service-worker.js`.
4. La nota de version en Acerca de.
5. La compilacion `assets/app.min.js` mediante `npm run build`.

Esto fuerza a los equipos a descargar la nueva version de la app.

Version actual:

- Aplicacion visible: `v290`
- Service Worker: `v290`
- Cache productiva: `caborca-access-control-v290-20261217`

## Mantenimiento recomendado

- Probar cambios como administrador, guardia y usuario operativo.
- Verificar proveedores y visitantes por separado.
- Verificar vales de activo y vales de personal antes de liberar cambios.
- Verificar que las reglas de Firestore esten publicadas despues de modificar permisos.
- Limpiar cache del navegador si una tablet sigue mostrando una version anterior.
- Mantener la version del sidebar y del service worker sincronizadas.
- Evitar cargar archivos pesados a Firebase desde rondines o bitacora.

## Kioscos de vales

- `kiosko-vales-personal.html`: solicitudes exclusivas de vales de personal.
- `kiosko-vales-activos.html`: solicitudes exclusivas de vales de activos.
- `kiosko-vales.html`: acceso combinado conservado por compatibilidad.

Los dos kioscos dedicados reutilizan la misma lógica para mantener formularios, autorizadores y reglas sincronizados. El selector Autoriza consulta los permisos configurados en Roles y sólo muestra usuarios cuyo rol puede autorizar el tipo de vale correspondiente.
