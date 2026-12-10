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

  const leer = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  };
  const guardar = (lista) => {
    try { localStorage.setItem(KEY, JSON.stringify(lista)); return true; } catch (e) { return false; }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ahora = () => new Date().toISOString();
  const siguienteFolio = (lista) => {
    const max = lista.reduce((m, l) => Math.max(m, parseInt(String(l.folio || "").replace(/\D/g, ""), 10) || 0), 0);
    return "HRL-" + String(max + 1).padStart(4, "0");
  };

  const HRL = {
    ETAPAS, ACCESOS,
    nombreEtapa: (id) => (ETAPAS.find((e) => e.id === id) || { nombre: id }).nombre,
    nombreAcceso: (id) => (ACCESOS.find((a) => a.id === id) || { nombre: id }).nombre,
    todos: leer,
    obtener: (id) => leer().find((l) => l.id === id) || null,
    porEmail: (email) => leer().find((l) => l.email.toLowerCase() === String(email).trim().toLowerCase()) || null,
    crear(datos, origen) {
      const lista = leer();
      const lead = {
        id: uid(),
        folio: siguienteFolio(lista),
        nombre: datos.nombre,
        email: datos.email,
        tel: datos.tel,
        acceso: datos.acceso || "general",
        etapa: datos.etapa || "nuevo",
        vendedor: datos.vendedor || "",
        proxima: datos.proxima || "",
        utm: datos.utm || {},
        ejemplo: !!datos.ejemplo,
        creado: datos.creado || ahora(),
        actualizado: ahora(),
        historial: [{ t: datos.creado || ahora(), tipo: "sistema", texto: origen || "Se registró desde la landing" }]
      };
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
    borrar(id) { guardar(leer().filter((l) => l.id !== id)); },
    reemplazarTodo: guardar,
    KEY
  };

  window.HRL = HRL;
})();
