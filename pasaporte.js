/* Pasaporte General: código QR personal para entrar al evento.
   El QR lleva los datos de la persona (id, nombre, correo, teléfono y ciudad),
   así el panel puede registrar su llegada aunque se haya registrado en otro
   dispositivo. Necesita lib/qrcode.js para dibujar el código. */
(function () {
  const PRE = "HRL1.";   /* formato anterior (base64) */
  const PRE2 = "HRL2";   /* actual: solo mayúsculas y números, para lectores que escriben como teclado */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const b32e = (s) => {
    let bits = 0, val = 0, out = "";
    new TextEncoder().encode(s).forEach((x) => {
      val = (val << 8) | x; bits += 8;
      while (bits >= 5) { out += AB[(val >>> (bits - 5)) & 31]; bits -= 5; }
    });
    if (bits > 0) out += AB[(val << (5 - bits)) & 31];
    return out;
  };
  const b32d = (s) => {
    let bits = 0, val = 0;
    const out = [];
    for (const ch of s) {
      const i = AB.indexOf(ch);
      if (i < 0) throw new Error("carácter inválido");
      val = (val << 5) | i; bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new TextDecoder().decode(new Uint8Array(out));
  };

  const b64e = (s) => {
    let t = "";
    new TextEncoder().encode(s).forEach((x) => (t += String.fromCharCode(x)));
    return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const b64d = (s) => {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
  };

  /* Clave corta y única que se imprime bajo el QR */
  const clave = (l) => "PG-" + String(l.id || "").slice(-6).toUpperCase();

  const codigo = (l) =>
    PRE2 + b32e(JSON.stringify({ i: l.id, n: l.nombre, e: l.email, t: l.tel, c: l.ciudad || "", v: (l.evento && l.evento.id) || "", l: l.landing || "" }));

  const leer = (txt) => {
    try {
      txt = String(txt || "").trim();
      let o;
      const up = txt.toUpperCase().replace(/\s+/g, ""), k2 = up.indexOf(PRE2);
      if (k2 >= 0) o = JSON.parse(b32d(up.slice(k2 + PRE2.length)));
      else {
        const k = txt.indexOf(PRE);
        if (k < 0) return null;
        o = JSON.parse(b64d(txt.slice(k + PRE.length)));
      }
      if (!o || !o.i || !o.n) return null;
      return { id: String(o.i), nombre: String(o.n), email: String(o.e || ""), tel: String(o.t || ""), ciudad: String(o.c || ""), evento: String(o.v || ""), landing: String(o.l || "") };
    } catch (e) {
      return null;
    }
  };

  /* Divide un texto en renglones que quepan en el ancho */
  const renglones = (ctx, texto, ancho, max) => {
    const pal = String(texto).split(/\s+/);
    const out = [];
    let r = "";
    pal.forEach((p) => {
      const prueba = r ? r + " " + p : p;
      if (ctx.measureText(prueba).width > ancho && r) { out.push(r); r = p; } else r = prueba;
    });
    if (r) out.push(r);
    if (out.length > max) { out.length = max; out[max - 1] += "…"; }
    return out;
  };

  const redondo = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  /* Achica la letra hasta que el texto quepa en un renglón */
  const ajustar = (ctx, texto, tam, peso, ancho) => {
    do { ctx.font = `${peso} ${tam}px "DM Sans", sans-serif`; } while (ctx.measureText(texto).width > ancho && --tam > 24);
    return renglones(ctx, texto, ancho, 1)[0] || "";
  };

  /* Dibuja el pasaporte en un canvas de 1080 × 1920 (pantalla de celular).
     evento: { ciudad, fecha, lugar } ya escritos como se van a leer */
  async function dibujar(l, evento) {
    evento = evento || {};
    try {
      await Promise.all([
        document.fonts.load('800 80px "Playfair Display"'),
        document.fonts.load('700 50px "DM Sans"'),
        document.fonts.load('400 40px "DM Sans"'),
        document.fonts.load('120px "Caveat Brush"')
      ]);
    } catch (e) {}
    const W = 1080, H = 1920;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");

    const fondo = ctx.createLinearGradient(0, 0, W, H);
    fondo.addColorStop(0, "#5c1320");
    fondo.addColorStop(.55, "#4A0E18");
    fondo.addColorStop(1, "#2b070e");
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#C9A24B";
    ctx.lineWidth = 4;
    redondo(ctx, 44, 44, W - 88, H - 88, 36);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 12]);
    redondo(ctx, 64, 64, W - 128, H - 128, 26);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#F3E7D3";
    ctx.font = '130px "Caveat Brush", cursive';
    const a = "Haz ", b = "Rui-do";
    const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, x0 = W / 2 - (wa + wb) / 2;
    ctx.textAlign = "left";
    ctx.fillText(a, x0, 250);
    ctx.fillStyle = "#e2334a";
    ctx.fillText(b, x0 + wa, 250);
    ctx.textAlign = "center";
    ctx.fillStyle = "#C9A24B";
    ctx.font = '700 40px "DM Sans", sans-serif';
    ctx.fillText("L I V E", W / 2, 312);

    ctx.fillStyle = "#e8c97f";
    ctx.font = '800 92px "Playfair Display", Georgia, serif';
    ctx.fillText("Pasaporte", W / 2, 460);
    ctx.fillText("General", W / 2, 560);

    ctx.fillStyle = "#F3E7D3";
    let tam = 62;
    ctx.font = `700 ${tam}px "DM Sans", sans-serif`;
    let lin = renglones(ctx, l.nombre, W - 220, 2);
    if (lin.length > 1) { tam = 54; ctx.font = `700 ${tam}px "DM Sans", sans-serif`; lin = renglones(ctx, l.nombre, W - 220, 2); }
    lin.forEach((t, i) => ctx.fillText(t, W / 2, 680 + i * (tam + 10)));
    const yDato = 680 + lin.length * (tam + 10) + 6;
    ctx.fillStyle = "#d9c3a8";
    ctx.fillText(ajustar(ctx, [evento.ciudad, evento.fecha].filter(Boolean).join(" · "), 40, 400, W - 240), W / 2, yDato);

    /* QR */
    const qr = window.qrcode(0, "M");
    qr.addData(codigo(l), "Alphanumeric");
    qr.make();
    const n = qr.getModuleCount(), caja = 600, pad = 44, cel = Math.floor((caja - 2 * pad) / n), lado = cel * n;
    const qx = (W - caja) / 2, qy = 830;
    ctx.fillStyle = "#ffffff";
    redondo(ctx, qx, qy, caja, caja, 28);
    ctx.fill();
    const ox = qx + (caja - lado) / 2, oy = qy + (caja - lado) / 2;
    ctx.fillStyle = "#14060a";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(ox + c * cel, oy + r * cel, cel, cel);

    ctx.fillStyle = "#e8c97f";
    ctx.font = '700 48px "DM Sans", sans-serif';
    ctx.fillText(clave(l), W / 2, qy + caja + 80);

    if (evento.lugar) ctx.fillText(ajustar(ctx, evento.lugar, 40, 700, W - 180), W / 2, 1586);
    ctx.fillStyle = "#F3E7D3";
    ctx.font = '400 38px "DM Sans", sans-serif';
    ["Muestra este código en la entrada.", "Es personal: uno por persona.", "Acceso general sin costo."].forEach((t, i) => ctx.fillText(t, W / 2, (evento.lugar ? 1656 : 1640) + i * 54));
    ctx.fillStyle = "#C9A24B";
    ctx.font = '400 30px "DM Sans", sans-serif';
    ctx.fillText(evento.web || "rui-do-live.vercel.app", W / 2, 1830);
    return cv;
  }

  window.HRLPase = { codigo, leer, clave, dibujar };
})();
