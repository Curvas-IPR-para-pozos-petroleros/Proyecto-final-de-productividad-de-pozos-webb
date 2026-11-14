// Instancias de gráficas Chart.js
let charts = {
  est1: null,
  est2: null,
  v1: null,
  v2: null,
  st1: null,
  st2: null,
  jbg1: null,
  jbg2: null
};

// Variables globales almacenadas tras cada cálculo para construir las tablas y curvas IPR
let datosIPR = {
  est1: { J: 0, Pe: 0, puntos: [] },
  est2: { J: 0, Pe: 0, puntos: [] },
  v1:   { qmax: 0, Pr: 0, puntos: [] },
  v2:   { qmax: 0, Pr: 0, puntos: [] },
  st1:  { qmax1: 0, Pr: 0, ef: 1, puntos: [] },
  st2:  { qmax1: 0, Pr: 0, ef: 1, puntos: [] },
  jbg1: { a: 0, b: 0, Pr: 0, qmax: 0, puntos: [] },
  jbg2: { a: 0, b: 0, Pr: 0, qmax: 0, puntos: [] }
};

function irASlide(numeroSlide) {
  let slides = document.querySelectorAll('.slide');
  slides.forEach(slide => {
    slide.classList.remove('activa');
    slide.classList.add('oculta');
    if (slide.classList.contains('scrollable')) slide.scrollTop = 0;
  });

  let slideActiva = document.getElementById('slide' + numeroSlide);
  if (slideActiva) {
    slideActiva.classList.remove('oculta');
    slideActiva.classList.add('activa');
  }
}

function navegarMetodo() {
  let selector = document.getElementById("selectorMetodo").value;
  if (selector === "estacionario") irASlide(2);
  else if (selector === "vogel") irASlide(5);
  else if (selector === "standing") irASlide(8);
  else if (selector === "jbg") irASlide(11);
}

// Reinicia la visualización de tabla y gráfica cuando se hace un nuevo cálculo
function reiniciarSeccionIPR(clave) {
  datosIPR[clave].puntos = [];
  document.getElementById("ipr_sec_" + clave).classList.remove("oculta");
  document.getElementById("wrap_tabla_" + clave).classList.add("oculta");
  document.getElementById("btn_graf_" + clave).classList.add("oculta");
  document.getElementById("wrap_graf_" + clave).classList.add("oculta");
  if (charts[clave]) {
    charts[clave].destroy();
    charts[clave] = null;
  }
}

// =========================================================================
// MÉTODO 1: FLUJO RADIAL EN RÉGIMEN ESTACIONARIO
// =========================================================================

function calcularEstacionario1() {
  let qo  = parseFloat(document.getElementById("est1_qo").value);
  let pe  = parseFloat(document.getElementById("est1_pe").value);
  let pwf = parseFloat(document.getElementById("est1_pwf").value);

  if (isNaN(qo) || isNaN(pe) || isNaN(pwf) || pe <= pwf || qo < 0) {
    return alert("Verifica los datos: pe debe ser mayor que pwf y qo >= 0.");
  }

  let j = qo / (pe - pwf);
  datosIPR.est1.J  = j;
  datosIPR.est1.Pe = pe;

  document.getElementById("res_est1").innerText = j.toFixed(4);
  document.getElementById("res_box_est1").classList.remove("oculta");
  reiniciarSeccionIPR("est1");
}

function calcularEstacionario2() {
  let h   = parseFloat(document.getElementById("est2_h").value);
  let ko  = parseFloat(document.getElementById("est2_ko").value);
  let bo  = parseFloat(document.getElementById("est2_bo").value);
  let muo = parseFloat(document.getElementById("est2_muo").value);
  let re  = parseFloat(document.getElementById("est2_re").value);
  let rw  = parseFloat(document.getElementById("est2_rw").value);
  let s   = parseFloat(document.getElementById("est2_s").value);
  let pe  = parseFloat(document.getElementById("est2_pe").value);

  if (isNaN(h) || isNaN(ko) || isNaN(bo) || isNaN(muo) || isNaN(re) || isNaN(rw) || isNaN(s) || isNaN(pe)) {
    return alert("Por favor completa todos los campos petrofísicos y de presión estática.");
  }
  if (re <= rw || rw <= 0 || bo <= 0 || muo <= 0 || pe <= 0) {
    return alert("Verifica los valores: re > rw > 0, Bo > 0, μo > 0 y pe > 0.");
  }

  let denom = 141.2 * bo * muo * (Math.log(re / rw) + s);
  if (denom <= 0) return alert("El denominador resultó <= 0. Revisa el factor de daño S.");

  let j = (h * ko) / denom;
  datosIPR.est2.J  = j;
  datosIPR.est2.Pe = pe;

  document.getElementById("res_est2").innerText = j.toFixed(4);
  document.getElementById("res_box_est2").classList.remove("oculta");
  reiniciarSeccionIPR("est2");
}

function generarTablaEstacionario(clave) {
  let { J, Pe } = datosIPR[clave];
  if (!J || !Pe) return alert("Primero realiza el cálculo de J*.");

  let deltaP = parseFloat(document.getElementById("paso_" + clave).value);
  if (isNaN(deltaP) || deltaP <= 0) return alert("Ingresa un tamaño de paso Δp válido (> 0).");

  let puntosXY = [];
  let tbodyHTML = "";
  let punto = 1;

  for (let pwf = Pe; pwf >= 0; pwf -= deltaP) {
    let pwfVal = pwf < 0 ? 0 : pwf;
    let qoVal  = J * (Pe - pwfVal);

    puntosXY.push({ x: parseFloat(qoVal.toFixed(2)), y: parseFloat(pwfVal.toFixed(2)) });
    tbodyHTML += `<tr><td>${punto}</td><td>${pwfVal.toFixed(2)}</td><td>${qoVal.toFixed(2)}</td></tr>`;
    punto++;

    if (pwfVal === 0) break;
  }

  if (puntosXY[puntosXY.length - 1].y > 0) {
    let qoMax = J * Pe;
    puntosXY.push({ x: parseFloat(qoMax.toFixed(2)), y: 0 });
    tbodyHTML += `<tr><td>${punto}</td><td>0.00</td><td>${qoMax.toFixed(2)}</td></tr>`;
  }

  datosIPR[clave].puntos = puntosXY;
  document.querySelector(`#tabla_${clave} tbody`).innerHTML = tbodyHTML;
  document.getElementById("wrap_tabla_" + clave).classList.remove("oculta");
  document.getElementById("btn_graf_" + clave).classList.remove("oculta");
}

// =========================================================================
// MÉTODO 2: CORRELACIÓN DE VOGEL
// =========================================================================

function cambiarModoVogel1() {
  let modo = document.getElementById("modo_vogel1").value;
  if (modo === "qmax") {
    document.getElementById("bloque_v1_qo").classList.remove("oculta");
    document.getElementById("bloque_v1_qmax").classList.add("oculta");
  } else {
    document.getElementById("bloque_v1_qo").classList.add("oculta");
    document.getElementById("bloque_v1_qmax").classList.remove("oculta");
  }
  document.getElementById("res_box_v1").classList.add("oculta");
}

function calcularVogel1() {
  let modo = document.getElementById("modo_vogel1").value;
  let pr   = parseFloat(document.getElementById("v1_pr").value);
  let pwf  = parseFloat(document.getElementById("v1_pwf").value);

  if (isNaN(pr) || isNaN(pwf) || pr <= 0 || pwf < 0 || pwf >= pr) {
    return alert("Verifica las presiones: debe cumplirse 0 <= pwf < pR.");
  }

  let rel = pwf / pr;
  let factorVogel = 1 - 0.2 * rel - 0.8 * Math.pow(rel, 2);

  if (modo === "qmax") {
    let qo = parseFloat(document.getElementById("v1_qo").value);
    if (isNaN(qo) || qo <= 0) return alert("Ingresa un gasto de prueba qo válido (> 0).");

    let qmax = qo / factorVogel;
    datosIPR.v1.qmax = qmax;
    datosIPR.v1.Pr   = pr;
    document.getElementById("res_v1").innerHTML = `q<sub>omax</sub> = ${qmax.toFixed(2)} [stb/d]`;
  } else {
    let qmax = parseFloat(document.getElementById("v1_qmax").value);
    if (isNaN(qmax) || qmax <= 0) return alert("Ingresa un gasto máximo q_omax válido (> 0).");

    let qo = qmax * factorVogel;
    datosIPR.v1.qmax = qmax;
    datosIPR.v1.Pr   = pr;
    document.getElementById("res_v1").innerHTML = `q<sub>o</sub> = ${qo.toFixed(2)} [stb/d]`;
  }

  document.getElementById("res_box_v1").classList.remove("oculta");
  reiniciarSeccionIPR("v1");
}

function calcularVogel2() {
  let qo   = parseFloat(document.getElementById("v2_qo").value);
  let qmax = parseFloat(document.getElementById("v2_qmax").value);
  let pr   = parseFloat(document.getElementById("v2_pr").value);

  if (isNaN(qo) || isNaN(qmax) || isNaN(pr) || qmax <= 0 || pr <= 0 || qo < 0 || qo > qmax) {
    return alert("Verifica los datos: debe cumplirse 0 <= qo <= q_omax y pR > 0.");
  }

  let pwf = 0.125 * pr * (-1 + Math.sqrt(81 - 80 * (qo / qmax)));
  datosIPR.v2.qmax = qmax;
  datosIPR.v2.Pr   = pr;

  document.getElementById("res_v2").innerText = pwf.toFixed(2);
  document.getElementById("res_box_v2").classList.remove("oculta");
  reiniciarSeccionIPR("v2");
}

function generarTablaVogel(clave) {
  let { qmax, Pr } = datosIPR[clave];
  if (!qmax || !Pr) return alert("Primero realiza el cálculo correspondiente.");

  let deltaP = parseFloat(document.getElementById("paso_" + clave).value);
  if (isNaN(deltaP) || deltaP <= 0) return alert("Ingresa un tamaño de paso Δp válido (> 0).");

  let puntosXY = [];
  let tbodyHTML = "";
  let punto = 1;

  for (let pwf = Pr; pwf >= 0; pwf -= deltaP) {
    let pwfVal = pwf < 0 ? 0 : pwf;
    let rel    = pwfVal / Pr;
    let qoVal  = qmax * (1 - 0.2 * rel - 0.8 * Math.pow(rel, 2));
    if (qoVal < 0) qoVal = 0;

    puntosXY.push({ x: parseFloat(qoVal.toFixed(2)), y: parseFloat(pwfVal.toFixed(2)) });
    tbodyHTML += `<tr><td>${punto}</td><td>${pwfVal.toFixed(2)}</td><td>${qoVal.toFixed(2)}</td></tr>`;
    punto++;

    if (pwfVal === 0) break;
  }

  if (puntosXY[puntosXY.length - 1].y > 0) {
    puntosXY.push({ x: parseFloat(qmax.toFixed(2)), y: 0 });
    tbodyHTML += `<tr><td>${punto}</td><td>0.00</td><td>${qmax.toFixed(2)}</td></tr>`;
  }

  datosIPR[clave].puntos = puntosXY;
  document.querySelector(`#tabla_${clave} tbody`).innerHTML = tbodyHTML;
  document.getElementById("wrap_tabla_" + clave).classList.remove("oculta");
  document.getElementById("btn_graf_" + clave).classList.remove("oculta");
}

// =========================================================================
// MÉTODO 3: MÉTODO DE STANDING (EFICIENCIA DE FLUJO EF)
// =========================================================================

function cambiarModoStanding(clave) {
  let modo = document.getElementById("modo_" + clave).value;
  if (modo === "qmax_ef1") {
    document.getElementById(`bloque_${clave}_qo`).classList.remove("oculta");
    document.getElementById(`bloque_${clave}_qmax1`).classList.add("oculta");
  } else {
    document.getElementById(`bloque_${clave}_qo`).classList.add("oculta");
    document.getElementById(`bloque_${clave}_qmax1`).classList.remove("oculta");
  }
  document.getElementById("res_box_" + clave).classList.add("oculta");
}

function obtenerCondicionPozoEF(ef) {
  if (ef === 1) return "Pozo sin daño (EF = 1)";
  if (ef < 1) return "Pozo dañado (EF < 1)";
  return "Pozo estimulado (EF > 1)";
}

function calcularQomaxEF(qmax1, ef) {
  if (ef === 1) return qmax1;
  if (ef < 1) return qmax1 * (1.8 * ef - 0.8 * ef * ef);
  return qmax1 * (0.624 + 0.376 * ef);
}

function calcularStanding1() {
  let modo = document.getElementById("modo_st1").value;
  let pr   = parseFloat(document.getElementById("st1_pr").value);
  let pwf  = parseFloat(document.getElementById("st1_pwf").value);
  let ef   = parseFloat(document.getElementById("st1_ef").value);

  if (isNaN(pr) || isNaN(pwf) || isNaN(ef) || pr <= 0 || pwf < 0 || pwf >= pr || ef <= 0) {
    return alert("Verifica los datos: 0 <= pwf < pR y EF > 0.");
  }

  let pwfPrima = pr - (pr - pwf) * ef;
  if (pwfPrima < 0) {
    return alert(`Con EF = ${ef} y pwf = ${pwf} psia, la presión con daño p'wf = ${pwfPrima.toFixed(2)} psia resulta negativa. Para EF > 1 debe cumplirse pwf >= ${(pr * (1 - 1 / ef)).toFixed(2)} psia.`);
  }

  let rel = pwfPrima / pr;
  let factor = 1 - 0.2 * rel - 0.8 * Math.pow(rel, 2);

  let qmax1 = 0;
  let textoRes = "";

  if (modo === "qmax_ef1") {
    let qo = parseFloat(document.getElementById("st1_qo").value);
    if (isNaN(qo) || qo <= 0) return alert("Ingresa un gasto de prueba qo válido (> 0).");
    qmax1 = qo / factor;
    let qmaxEF = calcularQomaxEF(qmax1, ef);
    textoRes = `p'<sub>wf</sub> = ${pwfPrima.toFixed(2)} [psia]  |  q<sub>o(max) EF=1</sub> = ${qmax1.toFixed(2)} [stb/d]<br>q<sub>o(max) EF=${ef}</sub> = ${qmaxEF.toFixed(2)} [stb/d] (${obtenerCondicionPozoEF(ef)})`;
  } else {
    qmax1 = parseFloat(document.getElementById("st1_qmax1").value);
    if (isNaN(qmax1) || qmax1 <= 0) return alert("Ingresa un potencial sin daño q_o(max) EF=1 válido (> 0).");
    let qoEF = qmax1 * factor;
    let qmaxEF = calcularQomaxEF(qmax1, ef);
    textoRes = `p'<sub>wf</sub> = ${pwfPrima.toFixed(2)} [psia]  |  q<sub>o EF</sub> = ${qoEF.toFixed(2)} [stb/d]<br>q<sub>o(max) EF=${ef}</sub> = ${qmaxEF.toFixed(2)} [stb/d] (${obtenerCondicionPozoEF(ef)})`;
  }

  datosIPR.st1.qmax1 = qmax1;
  datosIPR.st1.Pr    = pr;
  datosIPR.st1.ef    = ef;
  document.getElementById("ef_curva_st1").value = ef;

  document.getElementById("res_st1").innerHTML = textoRes;
  document.getElementById("res_box_st1").classList.remove("oculta");
  reiniciarSeccionIPR("st1");
}

function calcularStanding2() {
  let modo = document.getElementById("modo_st2").value;
  let pr   = parseFloat(document.getElementById("st2_pr").value);
  let pwf  = parseFloat(document.getElementById("st2_pwf").value);
  let ef   = parseFloat(document.getElementById("st2_ef").value);

  if (isNaN(pr) || isNaN(pwf) || isNaN(ef) || pr <= 0 || pwf < 0 || pwf >= pr || ef <= 0) {
    return alert("Verifica los datos: 0 <= pwf < pR y EF > 0.");
  }

  let pwfPrima = pr - (pr - pwf) * ef;
  if (pwfPrima < 0) {
    return alert(`Para EF > 1 debe cumplirse p'wf >= 0, es decir, pwf >= ${(pr * (1 - 1 / ef)).toFixed(2)} psia.`);
  }

  let abatimientoRel = 1 - (pwf / pr);
  let factor = 1.8 * ef * abatimientoRel - 0.8 * Math.pow(ef, 2) * Math.pow(abatimientoRel, 2);

  let qmax1 = 0;
  let textoRes = "";

  if (modo === "qmax_ef1") {
    let qo = parseFloat(document.getElementById("st2_qo").value);
    if (isNaN(qo) || qo <= 0) return alert("Ingresa un gasto de prueba qo válido (> 0).");
    qmax1 = qo / factor;
    let qmaxEF = calcularQomaxEF(qmax1, ef);
    textoRes = `q<sub>o(max) EF=1</sub> = ${qmax1.toFixed(2)} [stb/d]  |  q<sub>o(max) EF=${ef}</sub> = ${qmaxEF.toFixed(2)} [stb/d]<br>${obtenerCondicionPozoEF(ef)}`;
  } else {
    qmax1 = parseFloat(document.getElementById("st2_qmax1").value);
    if (isNaN(qmax1) || qmax1 <= 0) return alert("Ingresa un potencial sin daño q_o(max) EF=1 válido (> 0).");
    let qoEF = qmax1 * factor;
    let qmaxEF = calcularQomaxEF(qmax1, ef);
    textoRes = `q<sub>o EF</sub> = ${qoEF.toFixed(2)} [stb/d]  |  q<sub>o(max) EF=${ef}</sub> = ${qmaxEF.toFixed(2)} [stb/d]<br>${obtenerCondicionPozoEF(ef)}`;
  }

  datosIPR.st2.qmax1 = qmax1;
  datosIPR.st2.Pr    = pr;
  datosIPR.st2.ef    = ef;
  document.getElementById("ef_curva_st2").value = ef;

  document.getElementById("res_st2").innerHTML = textoRes;
  document.getElementById("res_box_st2").classList.remove("oculta");
  reiniciarSeccionIPR("st2");
}

function generarTablaStanding(clave) {
  let { qmax1, Pr } = datosIPR[clave];
  if (!qmax1 || !Pr) return alert("Primero realiza el cálculo de Standing.");

  let ef     = parseFloat(document.getElementById("ef_curva_" + clave).value);
  let deltaP = parseFloat(document.getElementById("paso_" + clave).value);

  if (isNaN(ef) || ef <= 0) return alert("Ingresa una Eficiencia de Flujo (EF) válida (> 0).");
  if (isNaN(deltaP) || deltaP <= 0) return alert("Ingresa un tamaño de paso Δp válido (> 0).");

  let notaEl = document.getElementById("nota_" + clave);
  let pwfMinima = 0;

  if (ef > 1) {
    pwfMinima = Pr * (1 - 1 / ef);
    notaEl.innerText = `Nota (EF > 1): Para mantener p'wf ≥ 0 y qo ≤ qo(max)EF=1, la presión mínima válida es Pwf = ${pwfMinima.toFixed(2)} psia.`;
    notaEl.classList.remove("oculta");
  } else {
    notaEl.classList.add("oculta");
  }

  let puntosXY = [];
  let tbodyHTML = "";
  let punto = 1;

  for (let pwf = Pr; pwf >= pwfMinima; pwf -= deltaP) {
    let pwfVal = pwf < pwfMinima ? pwfMinima : pwf;
    let pwfPrima = Pr - (Pr - pwfVal) * ef;
    if (pwfPrima < 0) pwfPrima = 0;

    let qoVal = 0;
    if (ef === 1) {
      let rel = pwfVal / Pr;
      qoVal = qmax1 * (1 - 0.2 * rel - 0.8 * Math.pow(rel, 2));
    } else {
      let abat = 1 - (pwfVal / Pr);
      qoVal = qmax1 * (1.8 * ef * abat - 0.8 * Math.pow(ef, 2) * Math.pow(abat, 2));
    }
    if (qoVal < 0) qoVal = 0;

    puntosXY.push({ x: parseFloat(qoVal.toFixed(2)), y: parseFloat(pwfVal.toFixed(2)) });
    tbodyHTML += `<tr><td>${punto}</td><td>${pwfVal.toFixed(2)}</td><td>${pwfPrima.toFixed(2)}</td><td>${qoVal.toFixed(2)}</td></tr>`;
    punto++;

    if (pwfVal <= pwfMinima + 1e-6) break;
  }

  let ultimoPwf = puntosXY[puntosXY.length - 1].y;
  if (ultimoPwf > pwfMinima + 0.01) {
    let pwfVal = pwfMinima;
    let pwfPrima = Math.max(0, Pr - (Pr - pwfVal) * ef);
    let abat = 1 - (pwfVal / Pr);
    let qoVal = ef === 1
      ? qmax1
      : qmax1 * (1.8 * ef * abat - 0.8 * Math.pow(ef, 2) * Math.pow(abat, 2));

    puntosXY.push({ x: parseFloat(qoVal.toFixed(2)), y: parseFloat(pwfVal.toFixed(2)) });
    tbodyHTML += `<tr><td>${punto}</td><td>${pwfVal.toFixed(2)}</td><td>${pwfPrima.toFixed(2)}</td><td>${qoVal.toFixed(2)}</td></tr>`;
  }

  datosIPR[clave].puntos = puntosXY;
  document.querySelector(`#tabla_${clave} tbody`).innerHTML = tbodyHTML;
  document.getElementById("wrap_tabla_" + clave).classList.remove("oculta");
  document.getElementById("btn_graf_" + clave).classList.remove("oculta");
}

// =========================================================================
// MÉTODO 4: MÉTODO DE JONES, BLOUNT Y GLAZE (JBG - FLUJO NO DARCIANO)
// =========================================================================

function agregarFilaJBG() {
  let tbody = document.querySelector("#tabla_puntos_jbg1 tbody");
  let num = tbody.rows.length + 1;
  let tr = document.createElement("tr");
  tr.innerHTML = `
    <td>${num}</td>
    <td><input type="number" class="jbg-qo" step="any"></td>
    <td><input type="number" class="jbg-pwf" step="any"></td>
  `;
  tbody.appendChild(tr);
}

function quitarFilaJBG() {
  let tbody = document.querySelector("#tabla_puntos_jbg1 tbody");
  if (tbody.rows.length > 2) {
    tbody.deleteRow(tbody.rows.length - 1);
  } else {
    alert("Se requieren al menos 2 puntos de prueba para ajustar la recta de JBG.");
  }
}

// Resuelve la raíz positiva de: a * qo^2 + b * qo - deltaP = 0
function resolverGastoJBG(a, b, deltaP) {
  if (deltaP <= 0) return 0;
  if (Math.abs(a) < 1e-15) {
    return b > 0 ? deltaP / b : 0;
  }
  let discriminante = b * b + 4 * a * deltaP;
  if (discriminante < 0) return 0;
  return (-b + Math.sqrt(discriminante)) / (2 * a);
}

// Evalúa los criterios diagnósticos de JBG según la lámina
function generarDiagnosticoJBG(a, b, qmax) {
  let bPrima = b + a * qmax;
  let relacion = b > 0 ? (bPrima / b) : Infinity;

  let diagDano = b <= 0.05
    ? `• <b>Daño (b = ${b.toFixed(5)} ≤ 0.05):</b> El pozo <u>no presenta daño</u> a la formación.`
    : `• <b>Daño (b = ${b.toFixed(5)} > 0.05):</b> El pozo <u>presenta daño</u> a la formación.`;

  let diagTurb = relacion <= 2
    ? `• <b>Turbulencia (b'/b = ${relacion.toFixed(2)} ≤ 2):</b> No existe turbulencia o es pequeña.`
    : `• <b>Turbulencia (b'/b = ${relacion.toFixed(2)} > 2):</b> Existe caída de presión significativa por flujo turbulento.`;

  let recomendacion = "";
  if (b <= 0.05 && relacion <= 2) {
    recomendacion = "✅ <b>Conclusión:</b> La terminación del pozo es buena.";
  } else if (b <= 0.05 && relacion > 2) {
    recomendacion = "⚠️ <b>Recomendación:</b> No se recomienda estimular el pozo; la baja productividad es causada por longitud insuficiente del intervalo disparado. Se recomienda <u>incrementar el área disparada (redisparar)</u>.";
  } else if (b > 0.05 && relacion <= 2) {
    recomendacion = "🛠️ <b>Recomendación:</b> Se recomienda realizar un <u>trabajo de estimulación</u> (acidificación / fracturamiento).";
  } else {
    recomendacion = "🛠️ <b>Recomendación:</b> El pozo presenta tanto daño a la formación (b > 0.05) como alta turbulencia (b'/b > 2); se recomienda <u>estimular y ampliar el intervalo disparado</u>.";
  }

  return `${diagDano}<br>${diagTurb}<br>${recomendacion}`;
}

// 1. JBG a partir de Prueba Multipunto (Regresión Lineal de (pR - pwf)/qo vs qo)
function calcularJBG1() {
  let pr = parseFloat(document.getElementById("jbg1_pr").value);
  if (isNaN(pr) || pr <= 0) {
    return alert("Ingresa una presión media del yacimiento (p̄R) válida (> 0).");
  }

  let inputsQo  = document.querySelectorAll("#tabla_puntos_jbg1 .jbg-qo");
  let inputsPwf = document.querySelectorAll("#tabla_puntos_jbg1 .jbg-pwf");

  let puntos = [];
  for (let i = 0; i < inputsQo.length; i++) {
    let q = parseFloat(inputsQo[i].value);
    let p = parseFloat(inputsPwf[i].value);
    if (!isNaN(q) && !isNaN(p)) {
      if (q <= 0 || p < 0 || p >= pr) {
        return alert(`Punto ${i + 1} inválido: debe cumplirse qo > 0 y 0 <= pwf < p̄R.`);
      }
      puntos.push({ x: q, y: (pr - p) / q });
    }
  }

  if (puntos.length < 2) {
    return alert("Ingresa al menos 2 puntos válidos (qo y pwf) para obtener la recta a·qo + b.");
  }

  // Regresión lineal por mínimos cuadrados: Y = a*X + b
  let n = puntos.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  puntos.forEach(pt => {
    sumX  += pt.x;
    sumY  += pt.y;
    sumXY += pt.x * pt.y;
    sumX2 += pt.x * pt.x;
  });

  let denom = n * sumX2 - sumX * sumX;
  if (Math.abs(denom) < 1e-12) {
    return alert("Los gastos ingresados no pueden ser todos iguales.");
  }

  let a = (n * sumXY - sumX * sumY) / denom;
  let b = (sumY - a * sumX) / n;

  if (a < 0) a = 0; // Físicamente el coeficiente de turbulencia no puede ser negativo
  if (b <= 0) {
    return alert(`El intercepto b resultó <= 0 (${b.toFixed(5)}). Revisa la consistencia de los datos de prueba.`);
  }

  let qmax = resolverGastoJBG(a, b, pr);
  let bPrima = b + a * qmax;
  let relBB = bPrima / b;

  datosIPR.jbg1 = { a: a, b: b, Pr: pr, qmax: qmax, puntos: [] };

  document.getElementById("res_jbg1").innerHTML =
    `a = ${a.toExponential(4)} [psi/(stb/d)²]  |  b = ${b.toFixed(5)} [psi/(stb/d)]<br>` +
    `q<sub>o(max)</sub> = ${qmax.toFixed(2)} [stb/d]  |  b' = ${bPrima.toFixed(5)}  |  b'/b = ${relBB.toFixed(2)}`;
  document.getElementById("res_box_jbg1").classList.remove("oculta");

  let diagBox = document.getElementById("diag_box_jbg1");
  diagBox.innerHTML = generarDiagnosticoJBG(a, b, qmax);
  diagBox.classList.remove("oculta");

  reiniciarSeccionIPR("jbg1");
}

// 2. JBG a partir de Propiedades Petrofísicas y del Fluido
function calcularJBG2() {
  let pr   = parseFloat(document.getElementById("jbg2_pr").value);
  let k    = parseFloat(document.getElementById("jbg2_k").value);
  let h    = parseFloat(document.getElementById("jbg2_h").value);
  let hp   = parseFloat(document.getElementById("jbg2_hp").value);
  let beta = parseFloat(document.getElementById("jbg2_beta").value);
  let rho  = parseFloat(document.getElementById("jbg2_rho").value);
  let bo   = parseFloat(document.getElementById("jbg2_bo").value);
  let muo  = parseFloat(document.getElementById("jbg2_muo").value);
  let re   = parseFloat(document.getElementById("jbg2_re").value);
  let rw   = parseFloat(document.getElementById("jbg2_rw").value);
  let s    = parseFloat(document.getElementById("jbg2_s").value);

  if ([pr, k, h, hp, beta, rho, bo, muo, re, rw, s].some(isNaN)) {
    return alert("Por favor completa todos los campos de propiedades petrofísicas y del fluido.");
  }
  if (pr <= 0 || k <= 0 || h <= 0 || hp <= 0 || beta < 0 || rho <= 0 || bo <= 0 || muo <= 0 || re <= rw || rw <= 0) {
    return alert("Verifica los valores: presiones, espesores, permeabilidad, densidad y radios deben ser positivos (re > rw).");
  }

  let a = (9.08e-13 * beta * rho * Math.pow(bo, 2)) / (4 * Math.pow(Math.PI, 2) * Math.pow(hp, 2) * rw);
  let b = (muo * bo * (Math.log(re / rw) - 0.75 + s)) / (0.00708 * k * h);

  if (b <= 0) {
    return alert("El coeficiente b resultó <= 0. Verifica el factor de daño s y los radios re/rw.");
  }

  let qmax = resolverGastoJBG(a, b, pr);
  let bPrima = b + a * qmax;
  let relBB = bPrima / b;

  datosIPR.jbg2 = { a: a, b: b, Pr: pr, qmax: qmax, puntos: [] };

  document.getElementById("res_jbg2").innerHTML =
    `a = ${a.toExponential(4)} [psi/(stb/d)²]  |  b = ${b.toFixed(5)} [psi/(stb/d)]<br>` +
    `q<sub>o(max)</sub> = ${qmax.toFixed(2)} [stb/d]  |  b' = ${bPrima.toFixed(5)}  |  b'/b = ${relBB.toFixed(2)}`;
  document.getElementById("res_box_jbg2").classList.remove("oculta");

  let diagBox = document.getElementById("diag_box_jbg2");
  diagBox.innerHTML = generarDiagnosticoJBG(a, b, qmax);
  diagBox.classList.remove("oculta");

  reiniciarSeccionIPR("jbg2");
}

// Paso 1: Generar Tabla IPR para JBG
function generarTablaJBG(clave) {
  let { a, b, Pr, qmax } = datosIPR[clave];
  if (!b || !Pr) return alert("Primero realiza el cálculo de JBG.");

  let deltaP = parseFloat(document.getElementById("paso_" + clave).value);
  if (isNaN(deltaP) || deltaP <= 0) return alert("Ingresa un tamaño de paso Δp válido (> 0).");

  let puntosXY = [];
  let tbodyHTML = "";
  let punto = 1;

  for (let pwf = Pr; pwf >= 0; pwf -= deltaP) {
    let pwfVal   = pwf < 0 ? 0 : pwf;
    let abatP    = Pr - pwfVal;
    let qoVal    = resolverGastoJBG(a, b, abatP);
    let dpDarc   = b * qoVal;
    let dpNoDarc = a * qoVal * qoVal;

    puntosXY.push({ x: parseFloat(qoVal.toFixed(2)), y: parseFloat(pwfVal.toFixed(2)) });
    tbodyHTML += `<tr>
      <td>${punto}</td>
      <td>${pwfVal.toFixed(2)}</td>
      <td>${qoVal.toFixed(2)}</td>
      <td>${dpDarc.toFixed(2)}</td>
      <td>${dpNoDarc.toFixed(2)}</td>
    </tr>`;
    punto++;

    if (pwfVal === 0) break;
  }

  // Asegurar que el punto final Pwf = 0 (qo_max) esté incluido
  if (puntosXY[puntosXY.length - 1].y > 0) {
    let dpDarc   = b * qmax;
    let dpNoDarc = a * qmax * qmax;
    puntosXY.push({ x: parseFloat(qmax.toFixed(2)), y: 0 });
    tbodyHTML += `<tr>
      <td>${punto}</td>
      <td>0.00</td>
      <td>${qmax.toFixed(2)}</td>
      <td>${dpDarc.toFixed(2)}</td>
      <td>${dpNoDarc.toFixed(2)}</td>
    </tr>`;
  }

  datosIPR[clave].puntos = puntosXY;
  document.querySelector(`#tabla_${clave} tbody`).innerHTML = tbodyHTML;
  document.getElementById("wrap_tabla_" + clave).classList.remove("oculta");
  document.getElementById("btn_graf_" + clave).classList.remove("oculta");
}

// =========================================================================
// PASO 2: FUNCIÓN COMÚN PARA GENERAR LA GRÁFICA DESPUÉS DE LA TABLA
// =========================================================================
function generarGraficaIPR(clave, tituloCurva) {
  let puntosXY = datosIPR[clave].puntos;
  if (!puntosXY || puntosXY.length === 0) {
    return alert("Primero debes generar la Tabla IPR.");
  }

  let wrapGraf = document.getElementById("wrap_graf_" + clave);
  wrapGraf.classList.remove("oculta");

  let ctx = document.getElementById("canvas_" + clave).getContext('2d');
  if (charts[clave]) charts[clave].destroy();

  let etiqueta = tituloCurva;
  if (clave.startsWith("st")) {
    let ef = document.getElementById("ef_curva_" + clave).value;
    etiqueta += ` (EF = ${ef})`;
  }

  charts[clave] = new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [{
        label: etiqueta,
        data: puntosXY,
        borderColor: '#c084fc',
        backgroundColor: 'rgba(192, 132, 252, 0.2)',
        borderWidth: 2.5,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#8b5cf6',
        pointRadius: 4,
        fill: true,
        tension: clave.startsWith('est') ? 0 : 0.35
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          type: 'linear',
          position: 'bottom',
          min: 0,
          title: { display: true, text: 'Gasto de aceite q_o [stb/d]', color: '#f3e8ff', font: { weight: 'bold' } },
          ticks: { color: '#d8b4fe' },
          grid: { color: 'rgba(255, 255, 255, 0.08)' }
        },
        y: {
          min: 0,
          title: { display: true, text: 'Presión de fondo fluyente P_wf [psia]', color: '#f3e8ff', font: { weight: 'bold' } },
          ticks: { color: '#d8b4fe' },
          grid: { color: 'rgba(255, 255, 255, 0.08)' }
        }
      },
      plugins: {
        legend: { labels: { color: '#f3e8ff' } }
      }
    }
  });
}