# Proway Pedidos 1.26.0

**Envío al taller de diseño y selección directa por prenda.** En Taller → Diseño, Administración marca el diseño aprobado y pulsa «Enviar tarea a taller de diseño». Se conserva la fecha de envío y el historial; el equipo de Diseño ve los trabajos enviados que aún no se liberan a costura. Enviar no valida el anticipo ni inicia el plazo de producción. Los trabajos anteriores ya iniciados siguen disponibles. Una corrección de imágenes o de la asignación vuelve a requerir aprobación y envío. La selección directa permite buscar por persona, talla, producto o color, elegir el diseño del pedido en cada renglón, y separar una pieza de un grupo sin alterar cantidades ni importes. Se conserva la asignación por lote y los permisos de Administración. Para actualizar la colaboración, ejecutar `backend/proway-design-dispatch.sql` después de las actualizaciones anteriores; `backend/test-design-dispatch.sql` valida el flujo en una transacción aislada y reversible.

## Versión 1.25.1

**Estabilidad de captura y búsqueda de pedidos.** Busca por nombre o folio en todos los pedidos, incluidos los entregados, cerrados y descartados; las coincidencias parciales se identifican. Elegir un resultado no crea, renombra ni modifica un pedido. La sesión recupera el folio activo del dispositivo. Mientras se captura una persona o se usa un selector, las sincronizaciones automáticas esperan a que termine la interacción para aplicar cambios; las modificaciones ya guardadas permanecen en la cola local. Un evento de historial o una normalización sin cambios no reconstruye la pantalla de captura. Se conserva el mismo esquema, base local y servidor; actualiza desde el botón de la aplicación con respaldo previo.

La versión 1.25.0 separa la persona que recibe las prendas del texto que se imprimirá. En capturas nuevas, el nombre identifica a la persona y su bolsa; la casilla de personalización está desactivada hasta que se solicite impresión. Cotización, taller, Excel de nombres y etiquetas conservan ambas funciones separadas. Los pedidos anteriores conservan sus datos. Elegir diseño permite subir frente o espalda en cada tarjeta, crear imágenes para un código escrito y reemplazarlas desde la misma ventana, con respaldo y protección de cambios concurrentes. Las cargas no asignan diseños ni alteran prendas, precios o pagos. La identificación se sincroniza con todos los departamentos mediante la actualización privada proway_person_identity.

La versión 1.24.0 permite capturar como una compra: el pedido empieza vacío, se elige Butarga, Playera, Short o Conjunto y el resumen muestra cantidades por producto, total y prendas aún por guardar. Los botones + y − ajustan cantidades sin recargar el formulario. El mismo selector de diseño acepta un nombre escrito o una imagen por artículo, persona o grupo; la biblioteca también admite nombres sin imagen y evita duplicados. Cliente, imágenes, importación y opciones de grupo quedan plegados al iniciar. Guardar confirma la persona y limpia el siguiente borrador sin precargar productos. Se mantiene la protección de cambios concurrentes, precios, pagos y trabajo sin conexión.

La versión anterior muestra el diseño escrito y la elección por imagen junto a cada artículo, permite marcar varios artículos de una persona para asignarles el mismo texto de diseño y separar una pieza de una cantidad sin aumentar el total ni perder su precio capturado. Los cambios siguen en borrador hasta guardar la persona. La lista de personas muestra el diseño de cada artículo. Etiquetas abre por defecto con una bolsa por nombre y número dentro del mismo pedido, aunque haya varios productos, cantidades, colores o diseños; ignora diferencias de espacios y mayúsculas para evitar duplicados de captura y conserva separadas las piezas sin nombre. Muestra el total de prendas dentro de las bolsas y mantiene Carta de 4 columnas × 10 filas. Se conserva la opción de una etiqueta por prenda y los documentos históricos. No cambia pedidos ni pagos al imprimir y no requiere migración del servidor.

La versión 1.22.0 reúne los pedidos de varios clientes en **Taller → Conteo general**. Selecciona al entrar los pedidos con cotización aprobada pendientes de entrega y conserva el orden de llegada. Suma cantidades reales por producto, talla y corte, muestra subtotales de butargas, playeras y shorts y permite desglosar por color o por diseño y pedido. La sección Solo conteo por producto permite elegir butargas, playeras, shorts o todos. PDF Carta separa las tablas por producto; Excel conserva el resumen y agrega una hoja por producto con un total que se recalcula al corregir cantidades, compatible con Google Sheets, sin precios, nombres impresos ni imágenes. El filtro se aplica a la vista previa y las descargas, indica cuántas piezas se exportan y conserva la selección de pedidos. Los listados completos de Diseño siguen disponibles en una sección desplegable. La vista del conteo elimina controles de captura que no afectan las sumas y compacta los pedidos disponibles en celular. Se corrige el espacio vacío antes del contenido en computadora al incluir la barra de entrega dentro de la misma distribución. Las selecciones son de consulta: no aprueban ni avanzan la producción, no cambian los pedidos ni sus pagos y no requieren cambios del servidor.

La versión 1.21.0 imprime solo **Etiqueta N** y el **nombre impreso** en cada etiqueta de bolsa, con letra más grande. La numeración comienza en 1 para cada pedido, también en lotes de varios clientes. Cambiar de pedido selecciona ese pedido y reinicia el uso de una hoja empezada. PDF, vista previa y la pestaña Etiquetas Carta del Excel usan los mismos dos datos y conservan 4 columnas × 10 filas. La pestaña Documento conserva el detalle editable de prendas, cantidades, tallas, cortes, colores y folios. Los documentos históricos mantienen el formato con el que se emitieron. No modifica pedidos, pagos ni producción y no requiere cambios del servidor.

La versión 1.20.0 presenta el documento como **Cotización**, con RFC y datos comerciales de Proway, fecha de cotización editable, equipo y cliente por separado. El régimen fiscal no aparece en el documento del cliente; el cálculo de IVA y retención se conserva. RFC, domicilio, teléfono y web se configuran en **Datos de Proway** y se sincronizan como configuración privada de administración. Los datos personales reales no se incluyen en el código público. El servidor admite el campo opcional `quoteBrand` con el instalador `backend/proway-quote-presentation.sql`; los clientes anteriores conservan esa configuración aunque no conozcan el nuevo campo.

**Diseño previo de Proway o imagen** permite elegir los modelos rojo/azul originales, un diseño guardado del catálogo o del pedido activo, y cargar frente o espalda desde el dispositivo. El PDF incorpora las imágenes de referencia; el texto para WhatsApp identifica el diseño. La fecha, equipo, cliente, datos de contacto y archivos quedan en cada versión guardada. Cambiar la imagen genera una versión nueva sin alterar las anteriores ni las prendas, cantidades, tarifas o cobros.

La versión 1.19.2 incorpora **Tipo de cliente** y **Envío cobrado al cliente** a Cotización rápida. Proway se identifica como persona física en RESICO (626); el comprador puede ser persona física, persona moral o quedar pendiente de confirmar. Elegir persona moral activa inicialmente el IVA adicional y calcula la retención de ISR del **1.25% sobre el subtotal sin IVA**, incluido el envío cobrado, con total antes de retenciones y neto a depositar. El IVA conserva su control explícito. Elegir persona física quita la retención de persona moral. El cálculo corresponde a venta de prendas; no agrega retención de IVA por servicios profesionales.

El envío admite importe y descripción opcional y forma parte del subtotal antes de impuestos. Pantalla, PDF y resumen para WhatsApp conservan el mismo desglose. Las versiones guardadas incluyen tipo de cliente y envío; las anteriores conservan su contenido y al abrirlas no se inventan esos datos. La cotización sigue funcionando sin nombres, números, tallas ni cortes y sus importes no registran cobros ni egresos. Referencias: [LISR 113-J](https://wwwmat.sat.gob.mx/articulo/59511/articulo-113-j), [LIVA 1](https://wwwmatnp.sat.gob.mx/articulo/19848/articulo-1), [LIVA 12](https://wwwmatnp.sat.gob.mx/articulo/67101/articulo-12) y [LIVA 1-A](https://wwwmatnp.sat.gob.mx/articulo/18243/articulo-1-a).

La versión 1.19.1 agrega **Cotización rápida** en Inicio y Cobro para cotizar sin nombres, números, tallas ni cortes. Cada renglón captura producto, deporte, cantidad y precio unitario; admite productos y deportes escritos libremente. Los productos con tarifa toman su precio actual de venta y permiten un ajuste para esa cotización. Un precio vacío queda pendiente; cero es un precio explícito válido. Se calcula el importe y el total con IVA adicional opcional. **Copiar para WhatsApp** prepara el resumen para pegarlo y **Descargar PDF** genera la proforma en Carta. Ninguna acción envía mensajes automáticamente.

**Guardar cotización**, copiar o descargar conservan una versión en el historial de documentos de este dispositivo y cuenta, junto con su folio COT. También se recupera desde Cotizaciones rápidas guardadas; cambiar un importe crea una versión nueva y conserva la anterior. Las cotizaciones rápidas todavía no crean prendas de producción, anticipos ni ventas en Dinero. Los detalles de personalización se capturan al levantar el pedido. El guardado local y los respaldos usan el formato de documentos existente; no se modifica el esquema de la base ni la sincronización.

La versión 1.19.0 simplifica las etiquetas de bolsa. **Taller → Etiquetas** permite elegir una etiqueta por producto (prenda física) o por persona (el mismo nombre y número dentro del pedido). Conserva colores y cantidades; Azul y Rojo aparecen cuando están capturados. El PDF y la primera pestaña del Excel, **Etiquetas Carta**, usan tamaño Carta con **4 columnas × 10 filas = 40 etiquetas por hoja**. Se imprime al 100 %. Solo aparece Etiqueta N, cliente, nombre/número, contenido y folio; no se imprimen revisión, posición, diseño ni observaciones de producción. Si un contenido no cabe completo, la descarga solicita usar Por producto o acortar los datos, sin recortar silenciosamente. La vista previa conserva todas las etiquetas, el uso de hojas empezadas es opcional y la numeración del lote comienza en 1. La pestaña Documento conserva el listado editable. Los documentos históricos sin el formato nuevo conservan su cuadrícula anterior. No requiere cambios de servidor ni altera pedidos, pagos o control de calidad.

La versión 1.18.0 agrega **Marcar pedido como entregado** junto al selector de pedido. Confirma entrega personal o paquetería, fecha y recepción completa. Administración puede documentar una entrega personal real sin inventar guía ni validaciones de producción; Envío requiere empaque validado. Los entregados salen de la cola de trabajo y conservan su saldo en Por cobrar. Al liquidarse pasan a Cerrados. Historial → Entregados conserva todas las entregas y Corregir entrega permite volver a pendientes con respaldo y registro del cambio.

Los filtros superiores son Pendientes, Por cobrar y Ver todos. Los pedidos se muestran por fecha de alta, del más antiguo al más reciente, con un número de lista visible. La fecha de alta se captura sin conexión, se conserva en la sincronización y no cambia al editar el nombre ni al cobrar. La actualización del servidor recupera la fecha de los pedidos anteriores desde su primer evento registrado, sin cambiar sus datos de negocio. Los listados conjuntos mantienen el orden de llegada de clientes y las prendas conservan talla → corte → persona. Para instalar el servidor, ejecutar `backend/proway-delivery-order.sql` después de las actualizaciones anteriores.

La versión 1.17.0 agrega **Marcar como pagado** en Taller sublimación → Pago de trabajos, para un pedido o varios seleccionados. Confirma fecha, referencia y total de un pago ya realizado: se registra un egreso por pedido y los trabajos liquidados salen de Pendientes. Pagados conserva los movimientos y permite corregir una captura errónea con respaldo previo. Los pagos manuales anteriores de Sublimación y corte asociados al pedido también se reconocen. Si crece el costo por prendas, extras o tarifas nuevas, solo la diferencia base vuelve a pendientes. El IVA se agrega sobre ese saldo cuando se selecciona; PDF y Excel descuentan la base ya pagada. Los egresos de pedidos aún no aprobados aparecen en Dinero sin sumar ventas previstas. No se realiza ninguna transferencia bancaria desde la app. El estado usa el registro de egresos existente: funciona sin conexión y se sincroniza con el equipo al conectarse, sin cambiar el esquema de la base.

La versión 1.16.0 agrega **Elegir diseño con imágenes**: busca por nombre y toca una tarjeta con frente y espalda. El mismo selector se abre para grupos de prendas, una persona o un artículo. Elegir en la ventana modifica solo el formulario: guarda la persona o aplica la asignación por lote para confirmar. Se conserva la selección de prendas al elegir el modelo. Las imágenes pendientes se indican y Sin diseño permite retirar la asignación. Cargar o editar diseños abre la biblioteca del mismo pedido.

**Editar nombre del pedido** aparece junto al pedido activo. Permite guardar o cancelar; conserva el mismo folio, prendas, precios, pagos, aprobaciones y fechas. Los nuevos documentos usan el nombre actualizado y las versiones ya emitidas conservan su contenido. El nombre admite 1 a 200 caracteres y se crea un punto de recuperación antes de cambiarlo. Si falla el respaldo o cambia el pedido, la edición no se aplica. El campo de nombre en Datos usa la misma validación. No se modifica la versión ni el formato de la base de datos.

La versión 1.15.1 permite desplazarse en el celular con un solo movimiento de página: Personas, biblioteca de diseños y selección de prendas ya no atrapan el gesto dentro de listas pequeñas. Los controles de asignación y guardado quedan dentro del contenido y dejan libre la pantalla; los accesos a Datos, Personas, Diseños y Opciones se mantienen arriba y dejan de fijarse en pantallas de poca altura. Hay mayor separación entre campos y botones de al menos 48 px. En computadora las listas mantienen su desplazamiento interno.

**Agregar persona** tiene una sola entrada: al abrirla muestra **Datos de la persona**, **Agregar al pedido** y **Cancelar**. Cancelar cierra el formulario sin guardar y conserva el buscador; una edición guardada regresa a la lista sin abrir otra captura. Las cantidades, diseños, precios, cobros y base existente no se modifican por esta actualización.

La versión 1.15.0 agregó accesos a Datos, Personas, Diseños y Opciones. Personas abre directamente el buscador de guardadas y regresa al resultado después de guardar. En computadora las listas y bibliotecas conservan su posición al seleccionar prendas.

**Diseños** ofrece vistas compactas de frente y espalda y nombres editables, incluido el principal. El principal nombrado pasa a un modelo del pedido utilizando los campos existentes; conserva sus imágenes y vínculos. Cambiar solo el nombre conserva la aprobación y el calendario de producción. En el formulario por persona se pueden elegir nombres de diseños cargados desde las sugerencias, sin volver a escribir sus códigos. Se mantienen hasta 9 diseños por pedido; si los 9 espacios están ocupados, hay que retirar uno para nombrar el principal. La asignación reúne destino y acciones arriba: marcar prendas y asignar, o filtrar por producto/talla/corte y aplicar directamente a todas las visibles. Quitar diseño de seleccionadas las marca explícitamente **Sin diseño**. Cada imagen tiene Quitar frente/espalda; Limpiar imágenes conserva nombre y vínculos; Eliminar diseño retira imágenes y deja sus prendas Sin diseño, con revisión antes de retirar un modelo asignado. Esos cambios guardan primero un punto de recuperación y respetan el permiso de cada departamento. Una prenda Sin diseño bloquea su aprobación. No cambian cantidades, precios ni cobros.

Las nuevas **vistas previas, PDF y Excel** usan siempre talla de menor a mayor → Hombre/Mujer → persona dentro de cada pedido. La preferencia Persona de la captura solo facilita editar: no cambia el orden de impresión. Los documentos ya emitidos conservan su orden original. Todas las impresiones mantienen tamaño Carta. No se cambia la versión de la base ni se agregan pedidos de demostración.


La versión 1.14.0 aprovecha el ancho de la computadora con la navegación principal a la izquierda, conserva la barra inferior en el celular y permite ampliar imágenes tocándolas (Cerrar o Escape para volver).

**Pedido → Biblioteca de diseños** permite precargar frente y espalda desde la galería, nombrar cada modelo y elegirlo para varias prendas. Después filtra por producto, talla, diseño actual o persona, marca las visibles o filas individuales y guarda la asignación. Repite con otro grupo en el mismo pedido. Los diseños, cantidades, precios, cobros y folios anteriores se conservan; un cambio real de diseño requiere revisar su aprobación y producción. El principal puede guardarse en el catálogo para reutilizarlo en otros pedidos. Se mantienen los límites existentes de 9 diseños por pedido y 20 en el catálogo.

**Orden de listados** aplica Talla → Persona de forma predeterminada, con tallas numéricas primero, tallas de adulto después y A medida al final. También puedes elegir Persona → Talla. La preferencia se conserva en este dispositivo. N.º es el consecutivo de presentación; el número impreso, incluidos sus ceros, no cambia. Las vistas nuevas, PDF y Excel comparten el orden, incluidas etiquetas, revisión de cotización y el listado de envío. Los lotes conservan la separación por cliente. Los documentos y enlaces ya emitidos mantienen su contenido y orden; genera una nueva versión para enviarlos con el orden nuevo. Los respaldos conservan la secuencia e identificadores originales de los datos. Todas las hojas de impresión y PDF se configuran en Carta.


La versión 1.12.0 reúne altas y correcciones en **Pedido → Personas y artículos**. Busca una persona guardada y toca **Editar persona y artículos**; se abre el mismo formulario de captura con sus prendas. Puedes cambiar nombre, número, tallas, cortes, cantidades, colores, códigos de diseño y observaciones; agregar artículos o retirarlos. Guarda los cambios para aplicarlos o cancela para descartarlos. Las prendas existentes conservan su precio individual, incluso los especiales; cambiar el producto de una fila automática toma el precio del producto nuevo. Los cobros permanecen registrados y un cambio real de prendas reinicia la revisión del pedido. Una edición sin cambios conserva las aprobaciones. Antes de corregir o retirar prendas se guarda un punto de recuperación; si falla, cambia el cliente o la persona se modificó en otro lugar, se impide sobrescribir datos. Los renglones sin nombre se muestran por separado. Para quitar todos los artículos de una persona se solicita una confirmación en el mismo formulario. La edición funciona sin conexión y sincroniza al reconectar.

También se simplifican los menús: **Aplicar color por lote** queda dentro de Personas y artículos; **Diseños del pedido** reúne imágenes y catálogo; **Cobro → Precios del pedido** reúne métodos por producto, prenda y talla/corte. **Respaldo** tiene una sola ubicación en **Dinero → Respaldo**. Los departamentos conservan sus submenús a la izquierda.

La versión 1.11.0 agrega **Pedido → Agregar persona y varios artículos**. Captura nombre y número una sola vez; el acceso **Playera + short** prepara el conjunto de básquet y **Agregar artículo** permite incluir más prendas. Cada artículo lleva su talla, corte y cantidad; color y diseño pueden heredarse de los generales o cambiarse por artículo. Nombre y número se guardan juntos en el texto de impresión existente, por ejemplo **Ana López · #00**, para que lleguen a Cotización, Diseño, Costura, Empaque, etiquetas y exportaciones sin cambiar la base. Los ceros iniciales se conservan. El Excel de Diseño separa Nombre y Número para copiar cada uno con facilidad. Al reimportarlo se reconocen Número o Dorsal y se conserva la identidad completa. Una playera más un short son 2 prendas; 2 de cada uno son 4. Cada producto toma su precio automático y permite después la edición individual. No se modifican prendas anteriores ni cobros. La captura se valida completa antes de guardar y sus borradores se mantienen separados por pedido durante la sesión; tras guardar se limpian nombre, número y observaciones y las cantidades vuelven a 1. Los pedidos guardados funcionan sin conexión y se comparten al sincronizar.

La versión 1.10.1 agrega **Cobro → Precio individual por prenda**. Cambia el precio por nombre, producto, talla y corte, aunque coincidan con otras prendas. Se guarda al salir del campo y solo afecta el renglón elegido. Si contiene varias piezas, **Separar 1 pieza para otro precio** permite asignar precios distintos sin aumentar prendas ni importe. Separar conserva las validaciones y reparte el conteo de calidad entre los renglones; primero guarda un respaldo. Cambiar un importe requiere volver a aprobar la cotización y conserva los cobros reales. El IVA se agrega sobre el precio base cuando se activa; 0 es un precio especial válido y un campo vacío recupera el precio automático del producto (o queda pendiente si aún no existe tarifa de venta). Funciona sin conexión y se comparte con el equipo al sincronizar.

La versión 1.10.0 agrega **Taller → Diseño → Agrupar pedidos para Diseño**, también disponible en el menú izquierdo **Varios pedidos**. Selecciona todos, solo los pendientes de liberar a costura o algunos clientes. Revisa el conteo por talla/corte y todos sus nombres, colores, indicaciones e imágenes por cliente. Exporta un PDF Carta con cada pedido identificado o un Excel con Nombres para diseño, conteos y vistas del diseño. Las versiones guardadas conservan el contenido emitido. La selección funciona sin conexión, es local a cada dispositivo y no altera pedidos, cobros, fechas ni aprobaciones. Una diseñadora con acceso al mismo equipo puede seleccionar los pedidos sincronizados desde su cuenta; para recibir cambios necesita conexión.

La versión 1.9.2 agrega **Descripción u observaciones** en **Pedido → Agregar prenda** y **Prendas → Editar esta prenda**. Admite hasta 500 caracteres y conserva las indicaciones anteriores. El campo llega a los listados y exportaciones de Pedido, Diseño, Costura y Empaque. La plantilla vacía incluye Observaciones; al importar Excel o CSV se conservan también las columnas Indicaciones, Indicaciones de impresión o Descripción. Las notas son por prenda y se consultan en el taller; la cotización del cliente mantiene su información actual. También se puede capturar el código del diseño al agregar la prenda.

La versión 1.9.1 permite cambiar precios por producto desde **Cotización y cobro → Editar precio base de varios productos**. Marca Playera, Short o Butarga, captura el precio base por prenda y usa **Aplicar precios seleccionados**. Se aplica a todas las tallas y cortes de los productos elegidos; puedes activar **Conservar precios especiales** para mantener las excepciones. Cambiar un importe requiere revisar la aprobación, conserva cobros y documentos emitidos y crea un respaldo antes de aplicar. El catálogo general conserva sus precios.

La versión 1.9.0 calcula el cobro de cada prenda a partir de su producto. Conserva pedidos, cobros, diseños y cotizaciones anteriores.

1. Abre **Taller sublimación → Precios** y define el precio base de **Butarga**, **Playera** y **Short**. Playera y Short empiezan pendientes; no se les asigna el precio general de $800. Cero significa un precio explícito sin cargo.
2. Agrega prendas o importa el pedido del cliente. Cada fila nueva sin precio toma el de su producto y conserva ese importe. Un conjunto suma una playera y un short. Un precio capturado en Excel se conserva como especial, incluido cero.
3. Revisa **Cobro**. Puedes ajustar el precio especial de cada grupo por producto, talla y corte. Vaciar ese campo vuelve a tomar el precio del producto. **Agregar IVA** suma 16% al importe base, sin extraer impuesto de los precios capturados.
4. Cambiar la tabla de productos solo afecta a nuevas prendas. Para recalcular un pedido existente, usa **Revisar precios automáticos de este pedido → Aplicar precios a este pedido**. Se muestran los importes antes y después, se crea un respaldo y se conservan precios especiales y cobros. Si cambia el precio, revisa nuevamente la aprobación y el avance antes de producir.
5. Un precio pendiente impide aprobar o emitir la cotización; completa el catálogo o escribe el precio especial. Los documentos y pagos anteriores permanecen con su versión original. La tabla de precios sincroniza entre administradores al reconectar; las vistas del taller no reciben precios privados.

La actualización del servicio compartido usa `backend/proway-product-prices.sql`: amplía dos validadores de campos opcionales sin transformar los pedidos ni modificar los permisos. Las pruebas incluyen precios distintos por producto, 28 conjuntos / 56 prendas, precios especiales, importación con cero, IVA adicional, PDF/Excel, recuperación de datos 1.8 y trabajo sin conexión en celular y computadora.

La versión 1.8.0 incorpora revisión explícita de extras, detalle de tarifas pendientes, datos de entrega editables, checklist de calidad, un mismo folio para cotización y pedido, y navegación táctil entre departamentos. Conserva pedidos, pagos, imágenes, avances y documentos en la misma base local y compartida.

Para actualizar la app instalada, ábrela con internet y pulsa **Actualizar app** cuando aparezca. Se crea un respaldo antes del cambio de versión. La actualización mantiene la instalación y los datos existentes.

## Cierre, pendientes y repetición (1.7)

- Un pedido aprobado, con prendas, **entrega confirmada y saldo liquidado** se cierra automáticamente. Sale de la selección y de las listas de trabajo activo. Un pedido pagado pendiente de entrega sigue en producción; uno entregado con saldo aparece en **Por cobrar**. Los pagos, gastos, diseños, prendas y documentos se conservan en el mismo registro y siguen incluidos en Dinero.
- **Historial → Cerrados** permite consultar el expediente y su cotización. El cierre es una vista calculada a partir de campos existentes: no mueve ni elimina registros ni requiere una migración de base. Si se modifica el precio general, las prendas cerradas que lo usaban conservan su precio anterior como precio especial.
- **Inicio** muestra abiertos, cotizaciones por aprobar, por cobrar, envíos y alertas. Las alertas identifican únicamente la siguiente etapa responsable: diseño día hábil 5, costura 15, empaque 18 y salida 20. La entrega usa la fecha estimada de la paquetería. El calendario del taller determina días hábiles y festivos.
- **Repetir pedido con folio nuevo** conserva cliente, prendas, nombres, colores y diseños, con identificadores nuevos. Comienza sin pagos, devoluciones, aprobación, validaciones de producción ni guía anterior. Crea primero un respaldo y evita crear dos folios con un doble toque. Revisa precios, prendas y diseño antes de aprobar la nueva cotización.
- Las vistas nuevas usan la base local y la misma sincronización del equipo. Las alertas se consultan dentro de la app; esta versión no envía mensajes ni notificaciones fuera de ella.

## Cortes de dinero (1.7)

**Dinero → Cortes** permite elegir una semana de lunes a domingo, un mes o fechas personalizadas, y seleccionar los pedidos que sumarán. Incluye abiertos y cerrados; los gastos generales son opcionales y se suman una sola vez. Los anticipos capturados sin validar nunca se consideran ingresos recibidos.

El corte separa cobros originales, devoluciones pagadas, egresos, resultado de caja del período, saldo anterior y saldo acumulado de la selección. Los saldos se basan en los movimientos registrados, por lo que deben conciliarse con los comprobantes. La base, el IVA y la retención se muestran según el tratamiento histórico de cada pago, sin cambiar el precio de las prendas.

La utilidad prevista se muestra por pedido completo, con sus costos actuales, para los pedidos con movimientos en el período. No representa una utilidad mensual: los gastos generales aparecen en caja y no se distribuyen entre clientes. **Dinero → Resumen** mantiene la previsión global con sus gastos generales. El corte no modifica el cálculo ni los registros de ISR.

El PDF y las tres hojas Excel del corte usan **Carta horizontal**. Incluyen los movimientos, el desglose por cliente y la utilidad prevista. Los gastos generales tienen una fila separada para conciliar los totales. En Excel se pueden corregir los movimientos y recalcular los totales de efectivo; las tablas de referencia conservan los importes al emitir el documento. El Excel también puede importarse en Google Sheets con conexión.

La versión 1.6.3 muestra **todas las etiquetas seleccionadas** en la app, agrupadas por hoja y con las posiciones usadas indicadas. El PDF de etiquetas usa **Carta (21.59 × 27.94 cm)**, con 24 posiciones por hoja: 4 columnas y 6 filas. La altura de las etiquetas se ajusta a Carta para que la última fila quede dentro del papel. El Excel de etiquetas también queda configurado para impresión en Carta. Se conserva el detalle de colores y nombres de la cotización incorporado en 1.6.2.

La versión 1.6.2 agrega **Prendas para revisar** a la cotización: producto, talla, corte, cantidad, color y nombre impreso de cada fila de Pedido. El detalle aparece en la vista previa, PDF, enlace del cliente y la hoja **Prendas para revisión** del Excel, tanto con IVA como sin desglose. Los precios mantienen su resumen por talla y corte. Los documentos y enlaces emitidos antes de la actualización conservan su versión original; para enviar el nuevo detalle hay que generar una cotización nueva desde el pedido.

La versión 1.6.1 elimina el resumen contable duplicado de **Taller sublimación → Precios**, que incluía cotizaciones descartadas en el total. Esa pantalla conserva precio general y datos fiscales, con un acceso a **Dinero** para consultar y exportar los totales de la selección. Las cotizaciones descartadas permanecen en Historial y los pedidos, cobros y gastos guardados se conservan.

## Vista de prueba 1.5.1

`/prueba/` contiene una vista funcional independiente para revisar la siguiente actualización en celular y computadora. Se inicia con cinco pedidos ficticios, usa `proway-prueba-v15` en IndexedDB y no tiene acceso a la cuenta ni al espacio de colaboración real. Solo acepta sus propios respaldos. La app principal 1.6 incorpora estas funciones, mantiene la base anterior y conecta con el equipo real.

- Control de dinero tiene pestaña propia, selección de pedidos y apartados separados para aprobados y cotizaciones pendientes. Exportar mantiene la misma selección. Los gastos generales son opcionales y se descuentan una sola vez.
- Los precios capturados son base: la casilla Agregar IVA suma 16% sin descontarlo del precio ni del costo de sublimación/corte. La cotización muestra el desglose únicamente al agregarlo. La utilidad operativa es venta base menos costos base, antes de ISR; el IVA se muestra aparte para conciliación, sin acreditar impuestos automáticamente.
- Aprobar no registra efectivo. Los anticipos solo cuentan tras validarse y los pagos guardan el tratamiento fiscal vigente cuando se registraron. Corregir precios invalida aprobación/producción y conserva los cobros reales. Descartar una cotización sin pagos conserva filas, imágenes y versiones.
- Pedido permite aplicar un color a filas seleccionadas, a todas las prendas o a las que comparten un color actual. Las cantidades y los precios se conservan.
- Cotización, PDF, Excel y enlace incluyen proway.com.mx y WhatsApp 33 1007 9695. El icono de prueba tiene fondo blanco y el emblema Proway ampliado.
- Ejecuta `npm run test:preview` para comprobar captura, aprobación, efectivo, IVA, selección, colores, imágenes, documentos, departamentos, envío, almacenamiento aislado y apertura sin conexión. La colaboración real se sigue comprobando con las pruebas de la aplicación principal.

Para probar: abre la vista de prueba, elige Pedido nuevo de prueba, agrega prendas en Pedido, revisa los datos, continúa a Cobro, selecciona tipo de cliente, activa IVA si corresponde y pulsa Aprobar cotización. Registra y valida un anticipo ficticio para continuar por Taller. Los datos de prueba permanecen únicamente en ese dispositivo.

Para actualizar el servidor de producción se aplica backend/proway-operations.sql. La carpeta de prueba sigue usando su propia base sin acceso al equipo real.

App instalable para trabajar primero en el celular y, más adelante, en la computadora. Pedidos, imágenes, cobros, versiones y avances se guardan en una base local del dispositivo. La colaboración sincroniza los pedidos con el equipo cuando hay conexión.

## Instalar en el celular

1. Abre la dirección HTTPS publicada de la app con conexión. Espera a que aparezca **Guardado en este equipo** y a que termine la carga.
2. En Android usa Chrome → menú → **Instalar app** o **Agregar a pantalla principal**. En iPhone usa Safari → Compartir → **Agregar a pantalla de inicio**.
3. Abre la app desde su icono. Para colaboración, el propietario usa su invitación privada de primer acceso y crea su cuenta. Los demás entran mediante invitaciones creadas por el propietario en **Equipo**. Para trabajar solo en este dispositivo, puedes importar tu respaldo en **Dinero → Respaldo**.
4. Comprueba el pedido seleccionado. Después prueba abrir la app en modo avión.

La app está publicada en [proway-pedidos.netlify.app](https://proway-pedidos.netlify.app/). La instalación en un celular requiere HTTPS.

## Probar un pedido nuevo

1. **Inicio → Crear nuevo pedido.** Completa los campos verdes del cliente, prendas, tallas y corte Hombre o Mujer. El botón del formulario del cliente muestra únicamente su pedido.
2. **Cobro.** Elige si el cliente verá el desglose de IVA o solo los precios finales, el anticipo y el saldo. La retención de ISR de personas morales se muestra cuando corresponde. Confirma si pagará una persona física o moral. Configura el precio automático de cada producto en Taller sublimación → Precios; ajusta el especial por talla y corte cuando lo necesites. El precio general inicial de $800 se conserva para listados anteriores sin precio individual: no se descuenta IVA. **Agregar IVA** suma 16% y muestra el desglose; sin marcarlo se envía el precio, anticipo y saldo. Usa **Aprobar cotización** después de revisar el pedido.
3. Captura el depósito neto y, cuando exista, la retención real por separado. Valida el pago recibido. Los cobros ya validados permanecen en el control fiscal aunque después corrijas la cotización.
4. **Diseño.** Elige las imágenes originales Proway rojo o azul con vista delantera y trasera. Desde Pedido, Cobro o Diseño puedes agregar hasta ocho diseños adicionales a la misma cotización, nombrarlos y cargar sus imágenes desde la galería. Escribe el nombre o código en la columna Diseño de las prendas correspondientes. Aprueba el diseño y valida pedido, cotización y anticipo. Inicia entonces el plazo de 20 días hábiles.
5. Valida la impresión para pasar a **Costura**, valida la costura para pasar a **Empaque**, confirma conteo físico, nombres/tallas y diseño/colores, valida Calidad y libera a **Envío**.
6. Captura paquetería, guía, fechas y estado. El historial de envío se actualiza manualmente.

El conteo por producto, talla y corte se calcula desde el mismo listado. Las tarifas de sublimación y short conservadas en el respaldo se usan para el costo interno. Los precios y costos se consultan en sus pestañas; las medidas no aparecen en el costeo. **Taller sublimación → Pago de sublimación y corte** reúne el pago del proveedor por producto, talla y corte. Agrega errores o impresiones extra y marca si también requieren corte. Estos extras no aumentan las prendas del cliente. Puedes elegir sin IVA adicional o más IVA. Los importes capturados siempre son base. Una tarifa faltante se muestra como pendiente; completa la tabla antes de pagar. La hoja Excel permite editar cantidades y tarifas y recalcula los importes.

## Pagos conjuntos y control de dinero

En **Taller sublimación → Pago de trabajos**, selecciona varios pedidos para sumarlos en un solo pago al proveedor. Elige el IVA del lote y descarga el PDF o Excel; ambos identifican los clientes y el Excel incluye sus totales separados. Descargar no registra un pago.

En **Dinero → Resumen** se ven los totales cotizados con y sin IVA, sublimación y corte previstos, lo cobrado y validado, saldos y egresos. Registra pagos reales de hilos, tela, reparaciones, costura, sublimación, envío u otros gastos; puedes asociarlos a un pedido. **Disponible de cobros = cobros originales − devoluciones pagadas − egresos registrados**. Los costos previstos no se descuentan otra vez. El restante cotizado después del taller no es una utilidad fiscal. Los egresos no alteran el ISR RESICO.

Los egresos se guardan y sincronizan con la cuenta de administración. Los departamentos no reciben estos datos. El PDF y el Excel del control de dinero incluyen movimientos y una tabla de totales por cliente.

## Documentos y cliente

- **Pedido → Descargar plantilla vacía para cliente** genera un Excel limpio, con celdas verdes e instrucciones. Al importarlo, también se recuperan cliente, contacto, teléfono y dirección. No incluye precios ni datos del taller.
- Los submenús de departamentos, taller, historial, formatos de exportación y acceso al equipo quedan a la izquierda. **Diseño → Excel para nombres de diseño** descarga una hoja con el nombre en la primera columna para copiarlo fácilmente.
- Los nombres de los archivos PDF y Excel incluyen el cliente, folio, sección y versión.
- Cada sección ofrece **Vista previa** y **Exportar** en PDF y Excel. El PDF incluye los registros completos y las imágenes cargadas. Las etiquetas se distribuyen en cuatro columnas y seis filas, con 24 posiciones por hoja Carta.
- El Excel de cotización permite corregir cantidad y precio en las celdas verdes. Sus importes, IVA, retención y saldo estimado se recalculan con fórmulas.
- La exportación para Google Sheets descarga un Excel. Con conexión, impórtalo en Sheets para crear una hoja editable.
- **Compartir cotización** prepara un enlace de consulta cuando la app está publicada en HTTPS. Incluye solo cotización y miniaturas de diseño, y conserva la versión enviada. Quien reciba el enlace puede verlo. El PDF conserva el diseño con mayor resolución.
- Puedes compartir el PDF mediante el menú del celular o descargarlo. La app abre el menú; tú eliges destinatario y confirmas el envío.
- La importación acepta `.xlsx`, CSV y TSV. Revisa la hoja y el tratamiento del precio antes de confirmar. Para archivos `.xls` antiguos, guarda primero como `.xlsx`. Una hoja de Google Sheets compartida para lectura puede importarse con conexión; para hojas privadas, descarga el Excel.
- Al importar un listado en un pedido existente, se conservan sus datos de contacto. Las filas idénticas se omiten al agregar; el código de diseño forma parte de la comparación.

## Etiquetas de varios pedidos

En **Taller → Etiquetas**, marca los pedidos que quieres imprimir juntos. **Seleccionar todos** incluye únicamente pedidos con prendas. La pantalla suma etiquetas y hojas necesarias; descarga un solo PDF o Excel. Cada etiqueta conserva cliente, folio y número de pieza dentro de su propio pedido. Los clientes se acomodan seguidos para aprovechar la hoja.

**Primera etiqueta libre de la hoja** permite comenzar en una posición posterior cuando ya usaste parte de la hoja. Imprime el PDF en Carta a **100 % / tamaño real**. La vista previa muestra todas las etiquetas y las posiciones utilizadas, agrupadas por hoja. Se admiten hasta 10,000 etiquetas por descarga.

Los diseños adicionales se guardan en el mismo pedido y aparecen en su cotización, enlace del cliente, PDF, Excel y vistas de los departamentos. Agregar una imagen no duplica prendas ni modifica el precio. Un cambio de diseño requiere volver a aprobarlo y validar la producción.

## RESICO persona física

Proway está configurado como emisor persona física, régimen 626. Completa el nombre fiscal, RFC y código postal reales en **Taller sublimación → Precios**.

- Para venta de prendas a persona moral, se estima la retención de ISR del 1.25% sobre el subtotal sin IVA y se muestra el neto a pagar.
- El control mensual interno calcula ISR sobre los cobros validados sin IVA, con la tabla mensual del artículo 113-E. No descuenta costos de producción.
- Las retenciones registradas se acreditan en la estimación cuando se marcan como respaldadas en CFDI. Puedes agregar ingresos RESICO fuera de la app para completar el mes, sin duplicar los pedidos registrados.
- La cotización es una **proforma sin timbrar**. Esta versión no timbra CFDI ni presenta declaraciones al SAT. El cálculo mensual es una estimación que debe conciliarse con los CFDI y los demás ingresos del régimen.

Fuentes: [LISR, artículos 113-E y 113-J](https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf), [Ley del IVA](https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf), [requisitos de facturación SAT](https://www.sat.gob.mx/minisitio/Factura/solicita_requisitos.htm).

## Computadora y respaldos

Cuando tengas computadora, abre la misma dirección e instala la app desde Chrome o Edge. En **Equipo**, entra con la misma cuenta del celular. Los pedidos compartidos se descargan al conectar; cada dispositivo conserva una copia para trabajar sin internet.

- Cada colaborador tiene su propia cuenta. Administración ve y edita precios, pagos, tarifas y permisos. Diseño libera la impresión; Costura / armado valida el cosido; Empaque valida el paquete; Envío captura paquetería y guía. Consulta solo revisa los datos de producción.
- El servidor entrega a los departamentos un listado sin precios, anticipos, pagos ni datos fiscales. Las tareas se validan en orden; no se puede saltar una etapa.
- **Equipo → Sincronizar ahora** envía los cambios pendientes. También se sincronizan al recuperar internet y durante el uso de la app. Si dos personas modifican campos diferentes se combinan; si cambian el mismo campo, revisa las copias antes de elegir.
- Al entrar por primera vez, **Equipo → Pedidos que ya tenías en este equipo** permite revisar y compartir tus pedidos locales anteriores. La base local original y su respaldo se conservan. No incorpores un pedido vacío sobre uno que tiene prendas.
- Las invitaciones de colaboradores son de un solo uso y duran siete días. Puedes limitar una invitación a un correo y cambiar o desactivar permisos. La primera invitación del propietario se entrega por separado; no va en el código público.
- Descargar un respaldo completo sigue siendo útil para conservar versiones y archivos. El respaldo automático a Google Drive no está conectado. La sincronización de equipo usa Supabase.
- Cerrar sesión oculta la cuenta anterior y conserva su copia para el siguiente acceso. Sin internet se usa el último permiso autorizado; una revocación se comprueba al volver a conectar.

## Backend de colaboración

`backend/proway-collaboration.sql` define el esquema privado, la validación del proceso y la API con control de roles. Aplica el SQL en un proyecto propio y configura el URL, la clave **publicable** y el identificador del espacio en `www/cloud-config.js`. El esquema evita acceso directo a tablas desde clientes.

Para actualizar una instalación que ya usa el backend de la versión 1.1, aplica `backend/proway-expenses.sql`. Solo amplía la validación de configuración para egresos; conserva pedidos y permisos. `backend/test-expenses.sql` verifica el cambio en una transacción aislada que termina en rollback. Para actualizar de 1.2 a 1.3, aplica `backend/proway-multiple-designs.sql`: amplía los diseños por pedido y su proyección por departamento, conservando los pedidos existentes y permisos. `backend/test-multiple-designs.sql` comprueba compatibilidad, validación, sincronización, permisos y protección ante cambios simultáneos en una transacción aislada.

`backend/proway-cuentas/index.ts` permite crear cuentas únicamente con una invitación válida. La clave de servicio se usa dentro de la función del servidor; nunca va en `www` ni en el repositorio. Despliega esta función con el nombre `proway-cuentas`. No se cambia la configuración de registro de otras aplicaciones del proyecto.

La creación inicial del espacio de trabajo y la invitación del propietario son una operación administrativa separada. Los datos reales, correos, contraseñas, invitaciones y respaldos quedan fuera de GitHub. La carpeta pública solo contiene código, las imágenes Proway aprobadas para el catálogo y configuración publicable.

## Publicar desde GitHub

El código de la app se mantiene en [ghexplosion-glitch/Proway](https://github.com/ghexplosion-glitch/Proway). El archivo privado de pedidos iniciales y los respaldos van separados del repositorio y de la carpeta pública `www`.

Para Netlify: en tu cuenta importa el repositorio **Proway** desde GitHub, selecciona la rama **main**, deja vacío el comando de compilación y usa **www** como directorio de publicación. El archivo `netlify.toml` ya conserva esta configuración y permite que el navegador detecte las actualizaciones de la app. La app es estática y ya incluye sus bibliotecas para trabajar sin conexión.

La carpeta local `.netlify` está excluida de Git para mantener separada la configuración de acceso al proyecto. Publicar consume los créditos incluidos en tu plan de Netlify; comprueba el saldo en **Usage & billing**.

Fuentes: [Netlify: configuración](https://docs.netlify.com/build/configure-builds/file-based-configuration/), [instalación PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

## Ejecutar y comprobar el código

Con Node.js 22 o posterior (24 recomendado):

```sh
node server.mjs
```

Abre `http://localhost:4173` en esa computadora. Para las pruebas:

```sh
npm ci
npx playwright install chromium
npm test
```

Docker es opcional para servir la app desde una computadora del taller:

```sh
docker compose up --build -d
```

Abre `http://localhost:8080`. Docker sirve los archivos; los pedidos siguen guardándose en cada dispositivo. Para instalar y usar el modo sin conexión en teléfonos, publica con HTTPS.

## Actualizar

La versión 1.3 añade impresión de etiquetas de varios pedidos, diseños adicionales por cotización y los cuatro archivos originales Proway rojo y azul. Los submenús quedan a la izquierda. Conserva la corrección de recargas por JSONB, la carga de imágenes durante cambios remotos y los iconos con fondo blanco. La actualización no modifica los registros existentes para inicializar diseños vacíos. Los respaldos admiten archivos de hasta 100 MB. El sistema del celular puede tardar en renovar el icono instalado; la actualización conserva la base y no requiere desinstalar.

Incrementa la versión del caché en `www/sw.js` en cada publicación. Cuando el dispositivo tenga conexión, detectará la nueva versión y mostrará **Actualizar app**. Ese botón guarda los cambios antes de cargar la actualización; la base local se conserva.

Las bibliotecas están incluidas en `www/vendor` con sus licencias. La app no necesita CDNs ni instalar paquetes para su uso normal.

## Cotizaciones, envío y utilidad prevista (1.4)

- En **Cobro → Cotización no aprobada → Descartar cotización**, archiva una cotización sin cobros validados ni producción iniciada. Las prendas, imágenes y versiones se conservan. Se excluye de los pedidos activos, de los lotes de etiquetas y de la previsión financiera. **Historial → Descartadas → Recuperar** permite reutilizarla. Documentos y enlaces emitidos conservan su versión; el archivo no revoca copias enviadas.
- **Cobro → Envío cobrado al cliente** agrega el envío como concepto de la cotización, PDF, Excel y enlace. Aplica el mismo modo de IVA que las prendas. El importe y detalle se pueden editar; se vuelve a validar cotización/anticipo, conservando los cobros ya registrados. El costo real o previsto para Proway se captura internamente.
- **Cobro → Costos y utilidad prevista** permite presupuestar tela adicional, costura, envío y otros costos de cada pedido. Sublimación, corte, errores y tela de short se calculan de sus tablas. **Dinero → Resumen** muestra la utilidad total aunque los pedidos tengan saldo pendiente: venta cotizada sin IVA menos costos totales previstos/pagados y gastos generales, antes de ISR. Suma pedidos aprobados seleccionados; las propuestas por aprobar se consultan aparte y las descartadas se excluyen. La utilidad se calcula con ventas y costos base, sin descontar IVA del precio ni acreditar impuestos automáticamente.
- Para evitar doble conteo, cada categoría de egreso vinculada al mismo pedido sustituye su presupuesto cuando el gasto pagado es mayor. Se usa el mayor de presupuesto y pagos por categoría (taller, tela, costura, envío u otros). Los gastos generales y los egresos de cotizaciones descartadas se descuentan una sola vez del total. Sin una tarifa necesaria la utilidad queda **pendiente**; los costos todavía no capturados permanecen en cero y deben completarse para afinar la estimación. La previsión no altera el efectivo ni el cálculo mensual de ISR basado en cobros.
- La actualización conserva IndexedDB versión 1 y schemaVersion 1. Para un backend 1.3, aplica **backend/proway-quote-profit.sql**; reemplaza solo tres validadores/helpers privados y conserva registros y permisos. **backend/test-quote-profit.sql** verifica el cambio en una transacción aislada con rollback.

## Actualización integrada 1.6

- **Dinero** reúne selección de pedidos, efectivo validado, devoluciones, egresos, saldos, utilidad operativa, pendientes, ISR RESICO y respaldos. Aprobar una cotización nunca registra efectivo. Los pagos históricos conservan su modo fiscal y las cotizaciones emitidas mantienen sus importes originales.
- Los precios de prendas, envío, sublimación y corte son base. **Agregar IVA** suma 16%; nunca extrae IVA de esos importes. Los egresos con IVA separan base, impuesto y total. ISR y facturación conservan sus controles separados.
- **Cobro → Cancelar pedido y conservar pagos** muestra cliente, cobros, gastos y motivo antes de confirmar. No borra prendas, diseños ni recibos. Los pedidos cancelados dejan de avanzar y no suman ventas previstas; sus gastos pagados permanecen. Registra una devolución únicamente cuando realmente se pagó y hasta el efectivo recibido. No se ajusta automáticamente ISR histórico; concilia las devoluciones con el contador y los comprobantes fiscales.
- **Empaque → Revisión de calidad** reutiliza nombres, tallas y diseño del listado. La liberación requiere cantidad física exacta, revisión de nombres/tallas y diseño/colores, y validación fechada. Cambiar prendas o diseño reinicia la revisión. Los empaques ya validados antes de actualizar se conservan. Calidad y fechas tienen PDF/Excel con el cliente.
- Desde el inicio aprobado, las metas son diseño día hábil 5, costura 15, calidad/empaque 18 y salida 20. Se respeta el calendario del taller. Cada departamento guarda su propia fecha de validación; atrasos y vencimientos se muestran automáticamente. La entrega de la paquetería se sigue aparte.
- Se crean respaldos locales antes de actualizar, importar, recuperar, cancelar o resolver conflictos, y con el primer guardado de un nuevo día. Hasta ocho copias y un objetivo de 64 MB; si una sola copia supera ese tamaño se conserva esa copia. **Dinero → Respaldo** permite revisar cantidades, descargar y recuperar. Recuperar datos compartidos mantiene la revisión de conflictos; no borra el historial del servidor. Descarga una copia para tener respaldo fuera del dispositivo.
- Usa la misma cuenta y equipo en celular y computadora. Los cambios sin internet quedan en la cola local; se comparten al reconectar. Las ediciones incompatibles requieren elegir una copia y conservar primero un respaldo. La app intercambia cambios cada 20 segundos cuando está visible. La cuenta y el dispositivo mantienen sus bases separadas.
- El icono de producción tiene fondo blanco, emblema ampliado y rutas nuevas para facilitar su renovación en Android. El sistema puede tardar en actualizar el icono instalado; conserva la instalación y los datos.

Aplica **backend/proway-operations.sql** a una base 1.4 antes de publicar www 1.6. Reemplaza solo validadores/helpers privados, sin reescribir pedidos ni cambiar tablas o permisos. Los clientes anteriores mantienen compatibilidad de lectura; una nueva liberación de empaque requiere actualizar para completar Calidad. **backend/test-operations.sql** y **backend/test-quote-profit.sql** comprueban servidor, permisos y conservación en transacciones sintéticas que terminan en rollback.

**npm test** comprueba actualización de IndexedDB, cotizaciones, documentos, costos, efectivo, colores, diseños, etiquetas, cancelación/devolución, calidad, fechas, respaldos y dos dispositivos con el SDK real de Supabase contra un servidor HTTP simulado. Ninguna prueba usa cuentas ni pedidos reales.


## Extras, entrega, calidad y folios (1.8)

Estas funciones usan los registros existentes y no requieren una migración de la base compartida. Los extras ya guardados se conservan; el nuevo formulario comienza vacío y requiere confirmación antes de añadir otro.

- Extras: editor cerrado, opciones y cantidad vacías, revisión de cliente/costo antes de confirmar. Cambiar de cliente no guarda extras. Se comprueba el pedido y la cuenta al confirmar.
- Tarifas pendientes: producto, talla, corte, cantidad, origen y cliente; acceso para completar una tarifa o revisar los extras guardados. El lote muestra sus clientes seleccionados y conserva su selección independiente del cliente activo.
- Entrega: dirección, contacto y teléfono editables por administración en Envío, con los mismos datos que Pedido. Corregirlos conserva las validaciones de producción. Se muestran los campos que faltan para registrar la salida.
- Calidad: listado esperado y casillas de revisión. Se conserva el formato previo de verificaciones, la fecha de validación y los pedidos ya empacados. No se recapturan cantidades. La casilla de cada grupo confirma también acabados, costuras y etiqueta; nombres/tallas/corte y diseño/colores tienen controles propios.
- Folio de nuevas cotizaciones: `PRW-2026-1234567890AB`. El sufijo aleatorio permite crear desde dos equipos sin un contador compartido; no es una numeración consecutiva. Aprobar no crea otro pedido ni cambia su folio. Repetir genera uno nuevo. Los folios y documentos históricos se conservan.
- Touch: gesto lateral entre departamentos del taller; se ignoran campos, botones, imágenes, etiquetas y tablas desplazables. El desplazamiento vertical permanece disponible.

`tests/proposal-workflow.cjs` usa pedidos ficticios, un origen aislado y bloquea cualquier llamada a Supabase. Comprueba guardado explícito de extras, selección independiente de lotes, conservación de avances al editar envío, validación de calidad, folios y gestos táctiles reales.

### Diseños por lote y retiro de pedidos · 1.13.0
En **Pedido → Diseños del pedido → Seleccionar prendas y asignar diseño**, filtra por producto, diseño actual o persona; selecciona varios renglones y elige un diseño existente o crea uno con nombre. Los códigos importados (por ejemplo, ASIS-SEC, ASIS-PREPA y ASIS-PERSONAL) ofrecen directamente su espacio de imágenes. Carga frente o espalda desde la galería: todos los modelos pertenecen al mismo folio. Cada renglón cuenta sus piezas, incluyendo cantidades mayores a uno. Precios, nombres, cantidades y cobros se conservan. Cambiar un diseño exige revisar su aprobación y producción; guardar el mismo diseño conserva las validaciones. Un diseño vinculado no se puede quitar hasta reasignar sus prendas; renombrarlo desde administración actualiza sus vínculos. El cliente ve el código junto a su prenda en la cotización, PDF y Excel. Los diseños nombrados permiten aprobar sin llenar el principal cuando todas las prendas tienen un modelo con imagen.

**Pedido → Opciones del pedido → Eliminar pedido** retira un pedido sin cobros, egresos ni producción iniciada. Muestra cliente y folio, pide confirmación y guarda un punto de recuperación. El expediente persiste como descartado, se sincroniza y se recupera desde Historial → Descartadas. Los pedidos con movimientos usan Cancelar pedido en el mismo menú y mantienen su contabilidad. No hay borrado físico ni cambios en el esquema local. La migración `backend/proway-order-designs.sql` solo amplía la validación de imágenes nombradas; conserva permisos y registros.

Los accesos **Asignar diseños** y **Opciones del pedido** al inicio de Pedido abren directamente el panel correspondiente, aunque la lista de personas sea larga. Desde Cobro, **Asignar diseños a varias prendas** regresa al mismo editor.

La sincronización manual espera a la subida automática que esté en curso y después revisa los cambios nuevos. Así, al recuperar la conexión durante una carga de imágenes, el segundo dispositivo recibe el diseño y sus prendas antes de dar por terminada la sincronización manual.

La comparación de sincronización distingue los campos opcionales normalizados de una edición real: una lista `additionalDesigns: []` añadida al abrir un pedido antiguo ya no oculta imágenes nuevas recibidas desde otro dispositivo. Las eliminaciones explícitas de diseños sí se conservan.

