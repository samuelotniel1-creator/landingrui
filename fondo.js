/* Fondo de seda animado (WebGL), adaptado del componente "Silk Shader Hero Background"
   de 21st.dev (@kedhareswer) a JavaScript sin React. Paleta "claret" ajustada a la marca.
   Uso: HRLSeda(elementoContenedor, { anillos: true, malla: 0.12 })
   Si el navegador no tiene WebGL, no hace nada y queda el degradado CSS del contenedor. */
(function () {
  const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FRAG =
    "precision highp float;" +
    "uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uHover;uniform float uIntro;" +
    "uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform float uMesh;uniform float uRings;" +
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float silk(vec2 p,float t){vec2 w=p*2.1;for(int i=1;i<7;i++){float fi=float(i);w+=vec2(.62/fi*sin(fi*w.y*.85+t*.32+fi*1.7),.5/fi*cos(fi*w.x*.75-t*.26+fi*.9));}return .5+.5*sin(w.x*1.9+w.y*1.2);}" +
    "void main(){" +
    "vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;float t=uTime;" +
    "vec2 dm=p-uMouse;float md=dot(dm,dm);p+=dm*.22*exp(-md*7.)*uHover;" +
    "float h0=silk(p,t);vec2 e=vec2(.004,0.);float hx=silk(p+e.xy,t)-h0;float hy=silk(p+e.yx,t)-h0;" +
    "vec3 n=normalize(vec3(-hx/e.x*.26,-hy/e.x*.26,1.));vec3 L=normalize(vec3(-.45,.6,.75));" +
    "float dif=clamp(dot(n,L),0.,1.);float spec=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),16.);" +
    "vec3 col=mix(uC0,uC1,smoothstep(.0,.85,h0));" +
    "col=mix(col,uC2,smoothstep(.35,1.,dif)*.85);" +
    "col=mix(col,uC0,smoothstep(.45,.0,dif)*.55);" +
    "col+=uC3*spec*.8;" +
    "vec2 r=vec2(hx,hy)*40.;" +
    "vec2 g=(p+r*.02+n.xy*.05)*vec2(15.,15.);vec2 gd=abs(fract(g)-.5);float line=1.-smoothstep(0.,.05,min(gd.x,gd.y));" +
    "col=mix(col,uC3,line*uMesh*(.25+.75*smoothstep(.8,.0,uv.y))*(.3+.7*dif));" +
    "vec2 rc=vec2(.42*uRes.x/uRes.y,-.18);float rd=length(p-rc);float ring=0.;" +
    "for(int k=0;k<3;k++){float ph=fract(t*.12+float(k)/3.);ring+=smoothstep(.004,0.,abs(rd-ph*.75))*(1.-ph)*smoothstep(0.,.08,ph);}" +
    "col+=uC3*ring*.28*uRings;" +
    "float vig=smoothstep(1.25,.35,length((uv-.5)*vec2(1.1,1.3)));col*=mix(.55,1.,vig);" +
    "col+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.035;" +
    "col*=uIntro;" +
    "gl_FragColor=vec4(col,1.);}";

  const PALETA = ["#16050a", "#5a1120", "#a8403a", "#f2d4b0"];
  const rgb = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };

  function HRLSeda(host, op) {
    op = Object.assign({ anillos: false, malla: 0.1, velocidad: 1, colores: PALETA }, op || {});
    const cv = document.createElement("canvas");
    cv.className = "seda";
    cv.setAttribute("aria-hidden", "true");
    host.prepend(cv);
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) { cv.remove(); return null; }
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG), pr = gl.createProgram();
    if (!vs || !fs) { cv.remove(); return null; }
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uTime", "uMouse", "uHover", "uIntro", "uC0", "uC1", "uC2", "uC3", "uMesh", "uRings"].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));
    const c = op.colores.map(rgb);
    [U.uC0, U.uC1, U.uC2, U.uC3].forEach((u, i) => gl.uniform3f(u, c[i][0], c[i][1], c[i][2]));
    gl.uniform1f(U.uMesh, op.malla);

    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const movil = matchMedia("(max-width: 820px)");
    const pt = { x: 0, y: 0, tx: 0, ty: 0, h: 0, th: 0 };
    let t = 0, ultimo = performance.now(), inicio = performance.now(), raf = 0, visible = true;

    const medir = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(movil.matches ? 1 : 1.5, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
      if (!raf) cuadro(performance.now());
    };
    const cuadro = (ahora) => {
      const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
      if (!quieto.matches) t += dt * op.velocidad;
      const intro = quieto.matches ? 1 : Math.min(1, (ahora - inicio) / 1600);
      pt.x += (pt.tx - pt.x) * 0.06; pt.y += (pt.ty - pt.y) * 0.06; pt.h += (pt.th - pt.h) * 0.05;
      gl.uniform2f(U.uRes, cv.width, cv.height);
      gl.uniform1f(U.uTime, t + 11);
      gl.uniform2f(U.uMouse, pt.x, pt.y);
      gl.uniform1f(U.uHover, quieto.matches ? 0 : pt.h);
      gl.uniform1f(U.uIntro, 1 - Math.pow(1 - intro, 3));
      gl.uniform1f(U.uRings, op.anillos && !quieto.matches ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bucle = (ahora) => { cuadro(ahora); raf = requestAnimationFrame(bucle); };
    const sync = () => {
      const correr = visible && !document.hidden && !quieto.matches;
      if (correr && !raf) { ultimo = performance.now(); raf = requestAnimationFrame(bucle); }
      if (!correr && raf) { cancelAnimationFrame(raf); raf = 0; cuadro(performance.now()); }
    };

    host.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      pt.tx = (e.clientX - r.left - r.width / 2) / r.height;
      pt.ty = -(e.clientY - r.top - r.height / 2) / r.height;
      pt.th = 1;
    }, { passive: true });
    host.addEventListener("pointerleave", () => (pt.th = 0));
    new ResizeObserver(medir).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(cv);
    document.addEventListener("visibilitychange", sync);
    quieto.addEventListener?.("change", sync);
    medir(); sync();
    return cv;
  }
  window.HRLSeda = HRLSeda;
})();
