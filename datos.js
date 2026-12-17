/* Almacén de registros compartido entre la landing y el panel.
   Prototipo: guarda en localStorage del navegador. Para producción,
   cambia estas funciones por llamadas a tu backend o CRM real. */
(function () {
  const KEY = "hrl_leads_v1";

  const ETAPAS = [
    { id: "nuevo", nombre: "Nuevo" },
    { id: "contactado", nombre: "Contactado" },
    { id: "confirmado", nombre: "Confirmó asistencia" },
    { id: "asistio", nombre: "Asistió" },
    { id: "legado", nombre: "Inscrito en LEGADO" },
    { id: "perdido", nombre: "Perdido" }
  ];

  const ACCESOS = [
    { id: "general", nombre: "General" },
    { id: "vip_interes", nombre: "VIP interesado" },
    { id: "vip_pagado", nombre: "VIP pagado" }
  ];

  const CIUDADES = [
    { id: "gdl", nombre: "Guadalajara" },
    { id: "qro", nombre: "Querétaro" },
    { id: "pue", nombre: "Puebla" }
  ];

  /* Precios y comisiones acordados (IVA incluido) */
  const PRECIOS = { legado: 8997, legadoMeses: 10437, vip: 1000, vipDoble: 1600, comiLegado: 400, comiVip: 100, comiVipDoble: 150 };

  const VIPS = [
    { id: "", nombre: "Sin VIP", monto: 0, comision: 0 },
    { id: "individual", nombre: "VIP individual", monto: PRECIOS.vip, comision: PRECIOS.comiVip },
    { id: "doble", nombre: "Pase doble (2 personas)", monto: PRECIOS.vipDoble, comision: PRECIOS.comiVipDoble }
  ];

  const FORMAS = [
    { id: "", nombre: "Sin pago todavía", monto: 0 },
    { id: "transferencia", nombre: "Transferencia", monto: PRECIOS.legado },
    { id: "tarjeta", nombre: "Tarjeta, un pago", monto: PRECIOS.legado },
    { id: "msi3", nombre: "3 meses sin intereses", monto: PRECIOS.legadoMeses },
    { id: "msi6", nombre: "6 meses sin intereses", monto: PRECIOS.legadoMeses }
  ];

  const FORMAS_VIP = [
    { id: "", nombre: "Sin pago todavía" },
    { id: "transferencia", nombre: "Transferencia" },
    { id: "tarjeta", nombre: "Tarjeta" }
  ];

  /* Completa los campos nuevos en registros guardados con versiones anteriores */
  const normalizar = (l) => {
    l.ciudad = l.ciudad || "";
    l.vip = Object.assign({ tipo: "", forma: "", fecha: "", ref: "", acomp: "", acompTel: "" }, l.vip || {});
    l.legado = Object.assign({ forma: "", folio: "", fecha: "", ref: "", rfc: "" }, l.legado || {});
    if (l.acceso === "vip_pagado" && !l.vip.tipo) l.vip.tipo = "individual";
    l.historial = l.historial || [];
    l.asistio = l.asistio || null;
    l.landing = l.landing || "";
    /* registros anteriores a las landings numeradas: solo traían la ciudad */
    const inicial = (c) => (CIUDADES.some((x) => x.id === c) ? "ini-" + c : "");
    if (l.evento === undefined) l.evento = inicial(l.ciudad) ? { id: inicial(l.ciudad), ciudad: l.ciudad, lugar: "", fecha: "", hora: "" } : null;
    if (l.asistio && l.asistio.evento === undefined) l.asistio.evento = inicial(l.asistio.ciudad);
    return l;
  };

  const leer = () => {
    try { return (JSON.parse(localStorage.getItem(KEY)) || []).map(normalizar); } catch (e) { return []; }
  };
  const guardar = (lista) => {
    try { localStorage.setItem(KEY, JSON.stringify(lista)); return true; } catch (e) { return false; }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ahora = () => new Date().toISOString();
  const maxNum = (lista, campo) => lista.reduce((m, l) => Math.max(m, parseInt(String(campo(l) || "").replace(/\D/g, ""), 10) || 0), 0);
  const siguienteFolio = (lista) => "HRL-" + String(maxNum(lista, (l) => l.folio) + 1).padStart(4, "0");
  const buscar = (arr, id) => arr.find((x) => x.id === id) || { nombre: id || "", monto: 0, comision: 0 };

  const HRL = {
    ETAPAS, ACCESOS, CIUDADES, PRECIOS, VIPS, FORMAS, FORMAS_VIP,
    nombreEtapa: (id) => buscar(ETAPAS, id).nombre,
    nombreAcceso: (id) => buscar(ACCESOS, id).nombre,
    nombreCiudad: (id) => buscar(CIUDADES, id).nombre,
    /* Las ciudades escritas en el panel se guardan con su id si lo tienen, o tal cual */
    idCiudad: (nombre) => (CIUDADES.find((c) => c.nombre.toLowerCase() === String(nombre || "").trim().toLowerCase()) || { id: String(nombre || "").trim() }).id,
    nombreVip: (id) => buscar(VIPS, id).nombre,
    nombreForma: (id) => buscar(FORMAS, id).nombre,
    /* Lo cobrado: LEGADO solo si ya tiene forma de pago; VIP solo si está pagado */
    montoLegado: (l) => (l.legado && l.legado.forma ? buscar(FORMAS, l.legado.forma).monto : 0),
    montoVip: (l) => (l.acceso === "vip_pagado" && l.vip ? buscar(VIPS, l.vip.tipo).monto : 0),
    comision: (l) => (l.legado && l.legado.forma ? PRECIOS.comiLegado : 0) + (l.acceso === "vip_pagado" && l.vip ? buscar(VIPS, l.vip.tipo).comision : 0),
    siguienteFolioContrato: () => "LEG-" + String(maxNum(leer(), (l) => l.legado && l.legado.folio) + 1).padStart(4, "0"),
    todos: leer,
    obtener: (id) => leer().find((l) => l.id === id) || null,
    /* El mismo correo puede ir a varios eventos: se busca dentro de uno */
    porEmail: (email, eventoId) => leer().find((l) => l.email.toLowerCase() === String(email).trim().toLowerCase() && ((l.evento && l.evento.id) || "") === (eventoId || "")) || null,
    crear(datos, origen) {
      const lista = leer();
      const lead = normalizar({
        id: uid(),
        folio: siguienteFolio(lista),
        nombre: datos.nombre,
        email: datos.email,
        tel: datos.tel,
        ciudad: datos.evento ? HRL.idCiudad(datos.evento.ciudad) : datos.ciudad || "",
        evento: datos.evento || undefined,
        landing: datos.landing || "",
        acceso: datos.acceso || "general",
        vip: { tipo: datos.vipTipo || "" },
        etapa: datos.etapa || "nuevo",
        vendedor: datos.vendedor || "",
        proxima: datos.proxima || "",
        utm: datos.utm || {},
        ejemplo: !!datos.ejemplo,
        creado: datos.creado || ahora(),
        actualizado: ahora(),
        historial: [{ t: datos.creado || ahora(), tipo: "sistema", texto: origen || "Se registró desde la landing" }]
      });
      lista.unshift(lead);
      guardar(lista);
      return lead;
    },
    actualizar(id, cambio) {
      const lista = leer();
      const lead = lista.find((l) => l.id === id);
      if (!lead) return null;
      cambio(lead);
      lead.actualizado = ahora();
      guardar(lista);
      return lead;
    },
    registrar(id, tipo, texto, autor) {
      return HRL.actualizar(id, (l) => l.historial.push({ t: ahora(), tipo, texto, autor: autor || "" }));
    },
    /* Registra la llegada al evento. p viene del QR del Pasaporte General
       ({id, nombre, email, tel, ciudad, evento, landing}) o es un registro que ya existe.
       evento es el de hoy; delPase, el del pasaporte con sus datos completos.
       Si la persona se registró en otro dispositivo, se da de alta aquí. */
    entrada(p, evento, autor, delPase) {
      const lista = leer();
      const correo = String(p.email || "").toLowerCase();
      const suyo = delPase || evento;
      const ciudadEvento = HRL.idCiudad(evento.ciudad);
      let l = lista.find((x) => x.id === p.id) || (correo && lista.find((x) => x.email.toLowerCase() === correo && x.evento && x.evento.id === suyo.id)) || null;
      let nuevo = false;
      if (!l) {
        if (!p.nombre) return null;
        const t = ahora();
        l = normalizar({
          id: p.id, folio: siguienteFolio(lista), nombre: p.nombre, email: correo, tel: p.tel || "",
          ciudad: HRL.idCiudad(suyo.ciudad), evento: suyo, landing: p.landing || "", acceso: "general", vip: {}, etapa: "nuevo", vendedor: "", proxima: "",
          utm: {}, creado: t, actualizado: t,
          historial: [{ t, tipo: "sistema", texto: "Se dio de alta al escanear su Pasaporte General (se registró desde su celular)" }]
        });
        lista.unshift(l);
        nuevo = true;
      }
      const ya = l.asistio && l.asistio.t ? Object.assign({}, l.asistio) : null;
      if (!ya) {
        const t = ahora(), dondeId = ciudadEvento;
        l.asistio = { t, ciudad: dondeId, evento: evento.id, por: autor || "" };
        l.historial.push({ t, tipo: "sistema", texto: "Llegó al evento" + (dondeId ? " de " + buscar(CIUDADES, dondeId).nombre : "") + " con su Pasaporte General", autor: autor || "" });
        if (["nuevo", "contactado", "confirmado"].includes(l.etapa)) l.etapa = "asistio";
      }
      l.actualizado = ahora();
      guardar(lista);
      return { lead: l, nuevo, ya };
    },
    borrar(id) { guardar(leer().filter((l) => l.id !== id)); },
    reemplazarTodo: guardar,
    KEY
  };

  window.HRL = HRL;
})();
