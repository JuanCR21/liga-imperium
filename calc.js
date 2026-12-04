/* Lógica compartida de Liga Imperium Fantasy */

const CONVERSION = [
  { min: 0,   max: 44,       goles: 0 },
  { min: 45,  max: 58,       goles: 1 },
  { min: 59,  max: 69,       goles: 2 },
  { min: 70,  max: 77,       goles: 3 },
  { min: 78,  max: 84,       goles: 4 },
  { min: 85,  max: 90,       goles: 5 },
  { min: 91,  max: 100,      goles: 6 },
  { min: 101, max: Infinity, goles: 7 },
];

function pointsToGoals(points) {
  if (isNaN(points)) return null;
  for (const c of CONVERSION) {
    if (points >= c.min && points <= c.max) return c.goles;
  }
  return 0;
}

function emptyTeamRow() {
  return { pts: 0, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 };
}

function applyNormalMatch(table, home, away, pHome, pAway) {
  const gHome = pointsToGoals(pHome);
  const gAway = pointsToGoals(pAway);
  if (gHome === null || gAway === null) return null;

  table[home].pj++; table[away].pj++;
  table[home].gf += gHome; table[home].gc += gAway;
  table[away].gf += gAway; table[away].gc += gHome;

  if (gHome > gAway) {
    table[home].pts += 3; table[home].g++; table[away].p++;
  } else if (gAway > gHome) {
    table[away].pts += 3; table[away].g++; table[home].p++;
  } else {
    table[home].pts += 1; table[away].pts += 1;
    table[home].e++; table[away].e++;
  }
  return { gHome, gAway };
}

function applyCaosResult(table, team, points) {
  if (isNaN(points)) return null;
  const added = Math.floor(points / 10);
  table[team].pts += added;
  table[team].pj += 1;
  return added;
}

function compareTeams(nameA, dataA, nameB, dataB) {
  if (dataB.pts !== dataA.pts) return dataB.pts - dataA.pts;
  const dgA = dataA.gf - dataA.gc, dgB = dataB.gf - dataB.gc;
  if (dgB !== dgA) return dgB - dgA;
  if (dataB.gf !== dataA.gf) return dataB.gf - dataA.gf;
  if (dataB.g !== dataA.g) return dataB.g - dataA.g;
  return nameA.localeCompare(nameB, 'es');
}

function sortedStandings(table) {
  return Object.entries(table)
    .map(([name, data]) => ({ name, data }))
    .sort((a, b) => compareTeams(a.name, a.data, b.name, b.data));
}

function revertNormalMatch(table, m) {
  const { home, away, gHome, gAway } = m;
  table[home].pj--; table[away].pj--;
  table[home].gf -= gHome; table[home].gc -= gAway;
  table[away].gf -= gAway; table[away].gc -= gHome;
  if (gHome > gAway) {
    table[home].pts -= 3; table[home].g--; table[away].p--;
  } else if (gAway > gHome) {
    table[away].pts -= 3; table[away].g--; table[home].p--;
  } else {
    table[home].pts -= 1; table[away].pts -= 1; table[home].e--; table[away].e--;
  }
}

function revertCaosResult(table, m) {
  table[m.team].pts -= m.added;
  table[m.team].pj -= 1;
}

function cloneTable(table) {
  const out = {};
  for (const k in table) out[k] = { ...table[k] };
  return out;
}

/* Funciones de solo lectura */

function partidosDeEquipo(history, nombre) {
  const partidos = [];
  (history || []).forEach(j => {
    if (j.type === 'caos') {
      const m = j.matches.find(m => m.team === nombre);
      if (m) partidos.push({ jornada: j.number, caos: true, added: m.added, points: m.points });
    } else {
      j.matches.forEach(m => {
        if (m.home === nombre) {
          partidos.push({ jornada: j.number, rival: m.away, propio: m.gHome, ajeno: m.gAway, ptsPropio: m.pHome, ptsAjeno: m.pAway });
        } else if (m.away === nombre) {
          partidos.push({ jornada: j.number, rival: m.home, propio: m.gAway, ajeno: m.gHome, ptsPropio: m.pAway, ptsAjeno: m.pHome });
        }
      });
    }
  });
  return partidos.sort((a, b) => a.jornada - b.jornada);
}

function evolucionPosiciones(history, teams) {
  const ordenado = [...(history || [])].sort((a, b) => a.number - b.number);
  const tabla = {};
  Object.keys(teams).forEach(n => { tabla[n] = emptyTeamRow(); });

  const jornadas = [];
  const posiciones = {};
  Object.keys(teams).forEach(n => { posiciones[n] = []; });

  ordenado.forEach(j => {
    if (j.type === 'caos') {
      j.matches.forEach(m => { if (tabla[m.team]) applyCaosResult(tabla, m.team, m.points); });
    } else {
      j.matches.forEach(m => {
        if (tabla[m.home] && tabla[m.away]) applyNormalMatch(tabla, m.home, m.away, m.pHome, m.pAway);
      });
    }
    jornadas.push(j.number);
    const orden = sortedStandings(tabla);
    orden.forEach((f, i) => { if (posiciones[f.name]) posiciones[f.name].push(i + 1); });
  });

  return { jornadas, posiciones };
}

/* Calendario y predicción */

const TOTAL_NORMALES = 36;
const TOTAL_JORNADAS = 38;

function calendarioDeducido(season) {
  const equipos = Object.keys(season.teams);
  const periodo = equipos.length - 1;
  const conocidas = {};
  (season.history || []).forEach(h => {
    if (h.type !== 'caos') conocidas[h.number] = h.matches.map(m => ({ home: m.home, away: m.away }));
  });
  const cj = season.currentJornada;
  if (cj && cj.type === 'normal' && cj.number && cj.matches && cj.matches.length && !conocidas[cj.number]) {
    conocidas[cj.number] = cj.matches.map(m => ({ home: m.home, away: m.away }));
  }

  const clave = ms => ms.map(m => [m.home, m.away].sort().join('|')).sort().join(';');
  const rondas = {};
  let consistente = periodo > 0;
  Object.keys(conocidas).forEach(k => {
    const n = Number(k);
    if (n > TOTAL_NORMALES) return;
    const r = (n - 1) % periodo;
    if (!rondas[r]) rondas[r] = conocidas[k];
    else if (clave(rondas[r]) !== clave(conocidas[k])) consistente = false;
  });

  if (consistente) {
    const faltan = [];
    for (let r = 0; r < periodo; r++) if (!rondas[r]) faltan.push(r);
    if (faltan.length === 1) {
      const usadas = new Set();
      Object.values(rondas).forEach(ms => ms.forEach(m => usadas.add([m.home, m.away].sort().join('|'))));
      const libres = [];
      for (let i = 0; i < equipos.length; i++) {
        for (let j = i + 1; j < equipos.length; j++) {
          const par = [equipos[i], equipos[j]].sort();
          if (!usadas.has(par.join('|'))) libres.push({ home: par[0], away: par[1] });
        }
      }
      const vistos = new Set();
      libres.forEach(m => { vistos.add(m.home); vistos.add(m.away); });
      if (libres.length === equipos.length / 2 && vistos.size === equipos.length) rondas[faltan[0]] = libres;
    }
  }

  const cal = {};
  for (let n = 1; n <= TOTAL_NORMALES; n++) {
    if (conocidas[n]) cal[n] = { matches: conocidas[n], previsto: false };
    else if (consistente && rondas[(n - 1) % periodo]) cal[n] = { matches: rondas[(n - 1) % periodo], previsto: true };
  }
  const manual = season.calendario || {};
  Object.keys(manual).forEach(k => {
    const n = Number(k);
    if (n < 1 || n > TOTAL_NORMALES || conocidas[n] || !Array.isArray(manual[k]) || !manual[k].length) return;
    cal[n] = { matches: manual[k].map(m => ({ home: m.home, away: m.away })), previsto: false, manual: true };
  });
  return cal;
}

function erf(x) {
  const signo = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return signo * y;
}

function cdfNormal(x) {
  if (x === Infinity) return 1;
  if (x === -Infinity) return 0;
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

function modeloFantasy(history, equipos, extra) {
  const por = {};
  equipos.forEach(e => { por[e] = []; });
  [...(history || [])].sort((a, b) => a.number - b.number).forEach(h => {
    if (h.type === 'caos') {
      h.matches.forEach(m => { if (por[m.team]) por[m.team].push(m.points); });
    } else {
      h.matches.forEach(m => {
        if (por[m.home]) por[m.home].push(m.pHome);
        if (por[m.away]) por[m.away].push(m.pAway);
      });
    }
  });
  if (extra) Object.keys(extra).forEach(e => { if (por[e]) por[e].push(...extra[e]); });
  const media = v => v.reduce((a, b) => a + b, 0) / v.length;
  const todos = [].concat(...equipos.map(e => por[e]));
  const global = todos.length ? media(todos) : 55;
  const mu = {};
  let suma = 0, grados = 0;
  equipos.forEach(e => {
    const v = por[e];
    if (!v.length) { mu[e] = global; return; }
    const m = media(v);
    mu[e] = v.length >= 6 ? 0.6 * m + 0.4 * media(v.slice(-6)) : m;
    v.forEach(x => { suma += (x - m) * (x - m); });
    grados += v.length - 1;
  });
  let sigma = grados > 0 ? Math.sqrt(suma / grados) : 15;
  sigma = Math.min(25, Math.max(8, sigma));
  const maximo = todos.length ? Math.max(...todos) : 100;
  return { mu, sigma, maxCaos: Math.max(12, Math.floor(maximo / 10) + 2) };
}

function pmfGoles(mu, sigma) {
  return CONVERSION.map(c => {
    const bajo = c.min === 0 ? -Infinity : c.min - 0.5;
    const alto = c.max === Infinity ? Infinity : c.max + 0.5;
    return cdfNormal((alto - mu) / sigma) - cdfNormal((bajo - mu) / sigma);
  });
}

function esperadoVs(pmfA, pmfB) {
  let pw = 0, pe = 0, pl = 0, gf = 0, gc = 0;
  for (let i = 0; i < pmfA.length; i++) {
    gf += i * pmfA[i];
    gc += i * pmfB[i];
    for (let j = 0; j < pmfB.length; j++) {
      const p = pmfA[i] * pmfB[j];
      if (i > j) pw += p; else if (i === j) pe += p; else pl += p;
    }
  }
  return { pw, pe, pl, gf, gc, pts: 3 * pw + pe };
}

function esperadoCaos(mu, sigma) {
  let e = 0;
  for (let k = 1; k <= 30; k++) e += 1 - cdfNormal((10 * k - 0.5 - mu) / sigma);
  return e;
}

function sumarEsperado(fila, r) {
  fila.pj += 1;
  fila.pts += r.pts;
  fila.g += r.pw; fila.e += r.pe; fila.p += r.pl;
  fila.gf += r.gf; fila.gc += r.gc;
}

function esperadoUniforme(equipo, equipos, pmf) {
  const rivales = equipos.filter(e => e !== equipo);
  const total = { pw: 0, pe: 0, pl: 0, gf: 0, gc: 0, pts: 0 };
  rivales.forEach(r => {
    const x = esperadoVs(pmf[equipo], pmf[r]);
    for (const k in total) total[k] += x[k] / rivales.length;
  });
  return total;
}

/* Tabla esperada tras cada jornada pendiente */
function predecirTemporada({ tabla, equipos, modelo, pendientes }) {
  const pmf = {};
  equipos.forEach(e => { pmf[e] = pmfGoles(modelo.mu[e], modelo.sigma); });
  const actual = cloneTable(tabla);
  const pasos = [];
  pendientes.forEach(j => {
    if (j.tipo === 'caos') {
      (j.equipos || equipos).forEach(e => {
        actual[e].pts += esperadoCaos(modelo.mu[e], modelo.sigma);
        actual[e].pj += 1;
      });
    } else if (j.partidos) {
      j.partidos.forEach(m => {
        sumarEsperado(actual[m.home], esperadoVs(pmf[m.home], pmf[m.away]));
        sumarEsperado(actual[m.away], esperadoVs(pmf[m.away], pmf[m.home]));
      });
    } else {
      equipos.forEach(e => sumarEsperado(actual[e], esperadoUniforme(e, equipos, pmf)));
    }
    pasos.push({ n: j.n, tipo: j.tipo, tabla: cloneTable(actual), pendientes: j.equipos || null });
  });
  return variarTrayectoria(pasos, tabla, equipos, modelo);
}

function hashTexto(txt) {
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) {
    h ^= txt.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crearAzar(semilla) {
  let a = semilla >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalAzar(azar) {
  const u = Math.max(azar(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * azar());
}

/* Vaivenes de la trayectoria y reparto de las jornadas caos con muchos más cambios */
function variarTrayectoria(pasos, tabla, equipos, modelo) {
  const firma = equipos.map(e => `${e}:${tabla[e].pts}:${tabla[e].gf}:${tabla[e].gc}:${tabla[e].g}`).join('|');
  const azar = crearAzar(hashTexto(firma));
  const normales = pasos.filter(p => p.tipo === 'normal');
  const K = normales.length;

  if (K > 1) {
    equipos.forEach(e => {
      const final = normales[K - 1].tabla[e].pts;
      let desvio = 0;
      let previo = tabla[e].pts;
      for (let k = 0; k < K - 1; k++) {
        desvio = 0.78 * desvio + normalAzar(azar) * 3.6;
        const ajuste = Math.min(1, (K - 1 - k) / 3);
        const valor = normales[k].tabla[e].pts + desvio * ajuste;
        previo = Math.max(previo, Math.min(valor, final));
        normales[k].tabla[e].pts = previo;
      }
    });
  }

  const c37 = pasos.find(p => p.tipo === 'caos' && p.n === TOTAL_NORMALES + 1);
  const c38 = pasos.find(p => p.tipo === 'caos' && p.n === TOTAL_NORMALES + 2);
  const gana = e => {
    const fantasy = Math.max(10, Math.min(250,
      modelo.mu[e] + modelo.sigma * normalAzar(azar)));
    return Math.floor(fantasy / 10);
  };
  if (c38) {
    const previa = c37 ? K ? normales[K - 1].tabla : tabla : pasos[pasos.indexOf(c38) - 1] ? pasos[pasos.indexOf(c38) - 1].tabla : tabla;
    equipos.forEach(e => {
      let base = previa[e].pts;
      if (c37 && (!c37.pendientes || c37.pendientes.includes(e))) {
        base += gana(e);
        c37.tabla[e].pts = base;
      } else if (c37) {
        base = c37.tabla[e].pts;
      }
      if (!c38.pendientes || c38.pendientes.includes(e)) {
        base += gana(e);
      }
      c38.tabla[e].pts = base;
    });

    const incertidumbre = Math.min(7, Math.max(1.5, Math.sqrt(K + 2) * 1.25));
    equipos.forEach(e => {
      c38.tabla[e].pts = Math.max(c37 ? c37.tabla[e].pts : tabla[e].pts,
        c38.tabla[e].pts + normalAzar(azar) * incertidumbre);
    });
  }
  return pasos;
}

function analizarObjetivo({ equipo, posObjetivo, tablaActual, tablaFinal, pendientes, equipos, modelo }) {
  const ordenActual = sortedStandings(tablaActual).map(f => f.name);
  const ordenFinal = sortedStandings(tablaFinal).map(f => f.name);
  const res = {
    posActual: ordenActual.indexOf(equipo) + 1,
    posFinal: ordenFinal.indexOf(equipo) + 1,
    posObjetivo,
    ptsActual: tablaActual[equipo].pts,
    ptsFinal: tablaFinal[equipo].pts,
  };
  const quienEnObjetivoAhora = ordenActual[posObjetivo - 1];
  res.ocupanteActual = quienEnObjetivoAhora;
  res.ptsOcupanteActual = tablaActual[quienEnObjetivoAhora].pts;

  if (res.posFinal <= posObjetivo) {
    const siguiente = ordenFinal[posObjetivo];
    res.estado = 'proyectado';
    res.siguiente = siguiente || null;
    res.margen = siguiente ? tablaFinal[equipo].pts - tablaFinal[siguiente].pts : null;
    return res;
  }

  const rival = ordenFinal[posObjetivo - 1];
  res.rival = rival;
  res.ptsRival = tablaFinal[rival].pts;
  res.extra = Math.floor(res.ptsRival - res.ptsFinal) + 1;

  const pmf = {};
  equipos.forEach(e => { pmf[e] = pmfGoles(modelo.mu[e], modelo.sigma); });
  let tope = 0, normales = 0, caos = 0;
  pendientes.forEach(j => {
    if (j.tipo === 'caos') {
      if (!j.equipos || j.equipos.includes(equipo)) {
        caos++;
        tope += Math.max(0, modelo.maxCaos - esperadoCaos(modelo.mu[equipo], modelo.sigma));
      }
    } else if (j.partidos) {
      j.partidos.forEach(m => {
        if (m.home !== equipo && m.away !== equipo) return;
        const rivalPartido = m.home === equipo ? m.away : m.home;
        normales++;
        tope += 3 - esperadoVs(pmf[equipo], pmf[rivalPartido]).pts;
      });
    } else {
      normales++;
      tope += 3 - esperadoUniforme(equipo, equipos, pmf).pts;
    }
  });
  res.normales = normales;
  res.caos = caos;
  res.tope = tope;
  const ratio = tope > 0 ? res.extra / tope : Infinity;
  res.dificultad = ratio > 1 ? 'imposible' : ratio > 0.7 ? 'casi imposible' : ratio > 0.45 ? 'complicado' : ratio > 0.2 ? 'asumible' : 'muy asumible';
  res.estado = ratio > 1 ? 'imposible' : 'posible';
  return res;
}
