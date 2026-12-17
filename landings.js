/* Las 6 landings (/1 … /6) y sus eventos. Se administran desde /landings.

   Cada espacio tiene un evento con id propio. Al terminar un evento y reutilizar
   el espacio se genera un id nuevo, así los registrados nunca se mezclan.

   PUBLICADO es lo que ven todos los visitantes. Lo que se guarda en el panel queda
   en localStorage (solo ese navegador) hasta conectar la base de datos: ahí se
   cambian leer() y guardar() por llamadas a ella. Necesita datos.js antes. */
(function () {
  const KEY = "hrl_landings_v1";
  const TOTAL = 6;
  const VACIO = { id: "", ciudad: "", lugar: "", direccion: "", mapa: "", fecha: "", hora: "", cupo: 0, vip: true, activa: true, mensaje: "" };

  const PUBLICADO = {
    1: { id: "ini-gdl", ciudad: "Guadalajara" },
    2: { id: "ini-qro", ciudad: "Querétaro" },
    3: { id: "ini-pue", ciudad: "Puebla" },
    4: { id: "ini-4" },
    5: { id: "ini-5" },
    6: { id: "ini-6" }
  };

  const ESTADOS = {
    activa: "Recibiendo registros",
    lleno: "Cupo lleno",
    pausada: "En pausa",
    termino: "El evento ya pasó",
    libre: "Espacio libre"
  };

  const leer = () => {
    let g = {};
    try { g = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    return { espacios: g.espacios || {}, historial: Array.isArray(g.historial) ? g.historial : [] };
  };
  const guardar = (g) => {
    try { localStorage.setItem(KEY, JSON.stringify(g)); return true; } catch (e) { return false; }
  };
  const nuevoId = () => "e" + Date.now().toString(36);
  const dos = (n) => String(n).padStart(2, "0");
  const hoy = () => { const d = new Date(); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); };

  const obtener = (n) => Object.assign({}, VACIO, PUBLICADO[n], leer().espacios[n], { n: Number(n) });
  const todas = () => Array.from({ length: TOTAL }, (_, i) => obtener(i + 1));
  const historial = () => leer().historial.map((e) => Object.assign({}, VACIO, e));

  const registrados = (id) => window.HRL.todos().filter((l) => l.evento && l.evento.id === id);
  const ocupados = (id) => registrados(id).filter((l) => l.etapa !== "perdido").length;

  const estado = (e) => {
    if (!e.ciudad) return "libre";
    if (!e.activa) return "pausada";
    if (e.fecha && e.fecha < hoy()) return "termino";
    if (e.cupo > 0 && ocupados(e.id) >= e.cupo) return "lleno";
    return "activa";
  };

  /* Solo enlaces de Google Maps. Acepta también el texto completo que copia la app
     ("Hotel X https://maps.app.goo.gl/…"). Devuelve "" si no sirve. */
  const limpiarMapa = (texto) => {
    const m = String(texto || "").match(/https:\/\/[^\s"'<>]+/i);
    if (!m) return "";
    let u;
    try { u = new URL(m[0]); } catch (e) { return ""; }
    const h = u.hostname.toLowerCase(), p = u.pathname;
    if (u.username || u.password || u.port || /^\/maps\/embed/.test(p)) return "";
    if (h === "maps.app.goo.gl" && p.length > 1) return u.href;
    if (h === "goo.gl" && p.startsWith("/maps/")) return u.href;
    if (/^maps\.google\.(com|com\.[a-z]{2}|es)$/.test(h)) return u.href;
    if (/^(www\.)?google\.(com|com\.[a-z]{2}|es)$/.test(h) && /^\/maps(\/|$)/.test(p)) return u.href;
    return "";
  };

  const comoFecha = (f) => new Date(f + "T12:00");
  const fechaCorta = (e) => (e && e.fecha ? comoFecha(e.fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "");
  const horaTexto = (e) => {
    if (!e || !/^\d{2}:\d{2}$/.test(e.hora || "")) return "";
    const h = parseInt(e.hora, 10);
    return (h % 12 || 12) + e.hora.slice(2) + (h < 12 ? " a. m." : " p. m.");
  };
  const fechaLarga = (e) => {
    if (!e || !e.fecha) return "";
    const t = comoFecha(e.fecha).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(",", "");
    return [t.charAt(0).toUpperCase() + t.slice(1), horaTexto(e)].filter(Boolean).join(" · ");
  };
  const nombre = (e) => (e && e.ciudad ? window.HRL.nombreCiudad(e.ciudad) + " · " + (fechaCorta(e) || "sin fecha") : "");

  /* Lo que se guarda en cada registro */
  const copia = (e) => ({ id: e.id, ciudad: e.ciudad, lugar: e.lugar, fecha: e.fecha, hora: e.hora });

  const porId = (id) => (id && (todas().find((e) => e.id === id && e.ciudad) || historial().find((e) => e.id === id))) || null;
  /* Datos al día del evento de una persona; si ya no existe, los que se guardaron al registrarse */
  const eventoDe = (l) => (l && l.evento ? porId(l.evento.id) || l.evento : null);

  /* Todos los eventos conocidos: los de las landings, los terminados y los que solo traen los registros */
  const eventos = () => {
    const out = todas().filter((e) => e.ciudad).concat(historial());
    window.HRL.todos().forEach((l) => {
      if (l.evento && l.evento.id && !out.some((e) => e.id === l.evento.id)) out.push(Object.assign({}, VACIO, l.evento));
    });
    return out;
  };

  window.HRLLand = {
    TOTAL, ESTADOS, KEY, hoy, obtener, todas, historial, registrados, ocupados, estado,
    limpiarMapa, fechaCorta, fechaLarga, horaTexto, nombre, copia, porId, eventoDe, eventos,
    /* 1-6 si la dirección es de una landing numerada; 0 si es la principal */
    desdeRuta: (ruta) => { const m = String(ruta).match(/^\/([1-6])\/?$/); return m ? Number(m[1]) : 0; },
    nombreLanding: (n) => (n === "0" ? "Principal" : n ? "/" + n : ""),
    guardar(n, datos) {
      const g = leer(), e = Object.assign(obtener(n), datos);
      delete e.n;
      g.espacios[n] = e;
      return guardar(g);
    },
    /* Archiva el evento y deja el espacio libre, con id nuevo */
    terminar(n) {
      const g = leer(), e = obtener(n);
      if (e.ciudad) g.historial.unshift(Object.assign(e, { terminado: new Date().toISOString() }));
      g.espacios[n] = Object.assign({}, VACIO, { id: nuevoId() });
      return guardar(g);
    },
    /* Regresa un evento archivado a su espacio, o al primero que esté libre */
    reabrir(id) {
      const g = leer(), i = g.historial.findIndex((e) => e.id === id);
      if (i < 0) return 0;
      const libres = todas().filter((e) => !e.ciudad).map((e) => e.n);
      if (!libres.length) return 0;
      const e = g.historial[i], n = libres.includes(e.n) ? e.n : libres[0];
      g.historial.splice(i, 1);
      delete e.terminado; delete e.n;
      g.espacios[n] = e;
      return guardar(g) ? n : 0;
    },
    configuracion: () => JSON.stringify(todas().reduce((o, e) => { const c = Object.assign({}, e); delete c.n; o[e.n] = c; return o; }, {}), null, 1)
  };
})();
