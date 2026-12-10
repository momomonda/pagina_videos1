const canvas = document.getElementById('quiz-canvas');
const ctx = canvas.getContext('2d');

const channelHandleInput = document.getElementById('channel-handle');
const themeSelect = document.getElementById('theme-select');
const secondsInput = document.getElementById('seconds-per-video');
const batchJsonInput = document.getElementById('batch-json');
const btnLoadSample = document.getElementById('btn-load-sample');
const btnPreview = document.getElementById('btn-preview');
const btnStartBatch = document.getElementById('btn-start-batch');
const batchCounter = document.getElementById('batch-counter');
const batchPercent = document.getElementById('batch-percent');
const batchProgressBar = document.getElementById('batch-progress-bar');
const recBadge = document.getElementById('rec-badge');

const THEMES = {
  cyber: { bg1: '#090d16', bg2: '#1e1b4b', accent: '#38bdf8', card: 'rgba(30, 41, 59, 0.85)' },
  gold: { bg1: '#140f07', bg2: '#3b240b', accent: '#f59e0b', card: 'rgba(41, 28, 14, 0.88)' },
  emerald: { bg1: '#041410', bg2: '#064e3b', accent: '#10b981', card: 'rgba(6, 55, 42, 0.85)' }
};

let currentItem = null;
let startTime = performance.now();
let isBatchRunning = false;

// Parsear JSON de preguntas
function obtenerListaPreguntas() {
  try {
    const data = JSON.parse(batchJsonInput.value);
    if (!Array.isArray(data) || data.length === 0) throw new Error();
    return data;
  } catch {
    return null;
  }
}

function actualizarContadorCola() {
  const lista = obtenerListaPreguntas();
  if (lista) {
    batchCounter.textContent = `Cola: ${lista.length} videos listos`;
    if (!currentItem) currentItem = lista[0];
  } else {
    batchCounter.textContent = 'Error en formato JSON';
  }
}

batchJsonInput.addEventListener('input', actualizarContadorCola);
actualizarContadorCola();

btnLoadSample.addEventListener('click', () => {
  const ejemplo = [
    { categoria: "HISTORIA OCULTA #1", pregunta: "¿Cuánto duró la guerra más corta de la historia?", a: "38 minutos", b: "2 días", c: "14 horas", correcta: "A" },
    { categoria: "CUERPO HUMANO #2", pregunta: "¿Cuál es el órgano más pesado del cuerpo humano?", a: "El hígado", b: "La piel", c: "El cerebro", correcta: "B" },
    { categoria: "UNIVERSO #3", pregunta: "¿De qué color es la puesta de sol en Marte?", a: "Roja intensa", b: "Verde esmeralda", c: "Azul", correcta: "C" },
    { categoria: "TECNOLOGÍA #4", pregunta: "¿En qué año se envió el primer mensaje SMS?", a: "1992", b: "1998", c: "1985", correcta: "A" },
    { categoria: "NATURALEZA #5", pregunta: "¿Cuántos corazones tiene un pulpo?", a: "Uno", b: "Tres", c: "Dos", correcta: "B" }
  ];
  batchJsonInput.value = JSON.stringify(ejemplo, null, 2);
  actualizarContadorCola();
  currentItem = ejemplo[0];
  startTime = performance.now();
});

btnPreview.addEventListener('click', () => {
  if (isBatchRunning) return;
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('Revisa que el JSON esté bien escrito.');
  currentItem = lista[0];
  startTime = performance.now();
});

function dibujarTextoMultilinea(texto, x, y, maxWidth, lineHeight) {
  const palabras = texto.split(' ');
  let linea = '';
  let posY = y;
  for (let n = 0; n < palabras.length; n++) {
    const prueba = linea + palabras[n] + ' ';
    if (ctx.measureText(prueba).width > maxWidth && n > 0) {
      ctx.fillText(linea, x, posY);
      linea = palabras[n] + ' ';
      posY += lineHeight;
    } else {
      linea = prueba;
    }
  }
  ctx.fillText(linea, x, posY);
}

// Renderizado de cada fotograma del Quiz
function renderLoop(now) {
  const duracionMs = Math.max(5, Number(secondsInput.value)) * 1000;
  const progreso = ((now - startTime) % duracionMs) / duracionMs;
  const theme = THEMES[themeSelect.value];
  const item = currentItem || { categoria: 'TRIVIA', pregunta: 'Cargando pregunta...', a: 'A', b: 'B', c: 'C', correcta: 'A' };

  // Fondo degradado animado
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(1, theme.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Partículas decorativas sutiles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let i = 0; i < 6; i++) {
    const yPart = ((now * 0.05 + i * 320) % 2000) - 50;
    ctx.beginPath();
    ctx.arc(150 + i * 160, yPart, 40 + i * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = canvas.width / 2;
  const revelado = progreso >= 0.72;

  // Etiqueta superior de categoría
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(cx - 260, 140, 520, 64, 32);
  ctx.fill();

  ctx.fillStyle = '#05080f';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.categoria.toUpperCase(), cx, 183);

  // Caja de la pregunta
  ctx.fillStyle = theme.card;
  ctx.beginPath();
  ctx.roundRect(80, 250, 920, 340, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 52px sans-serif';
  dibujarTextoMultilinea(item.pregunta, cx, 365, 830, 70);

  // Reloj cuenta regresiva
  const tiempoRestante = Math.max(0, Math.ceil((0.72 - progreso) * Number(secondsInput.value)));
  ctx.beginPath();
  ctx.arc(cx, 700, 68, 0, Math.PI * 2);
  ctx.fillStyle = revelado ? '#10b981' : theme.accent;
  ctx.fill();

  ctx.fillStyle = '#05080f';
  ctx.font = '900 58px sans-serif';
  ctx.fillText(revelado ? '✓' : tiempoRestante, cx, 720);

  // Opciones A, B y C
  const opciones = [
    { letra: 'A', texto: item.a, y: 830 },
    { letra: 'B', texto: item.b, y: 1020 },
    { letra: 'C', texto: item.c, y: 1210 }
  ];

  opciones.forEach(op => {
    const esCorrecta = item.correcta.toUpperCase() === op.letra;
    let fill = theme.card;
    let stroke = 'rgba(255,255,255,0.15)';
    let scale = 1;

    if (revelado) {
      if (esCorrecta) {
        fill = '#059669';
        stroke = '#34d399';
        scale = 1.03;
      } else {
        fill = 'rgba(15, 23, 42, 0.45)';
      }
    }

    ctx.save();
    ctx.translate(cx, op.y + 72);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -(op.y + 72));

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(90, op.y, 900, 145, 28);
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Círculo de letra
    ctx.fillStyle = revelado && esCorrecta ? '#ffffff' : theme.accent;
    ctx.beginPath();
    ctx.arc(175, op.y + 72, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#05080f';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(op.letra, 175, op.y + 87);

    // Texto de opción
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(op.texto, 245, op.y + 88);
    ctx.restore();
  });

  // Barra de tiempo visual
  const progresoTiempo = Math.min(1, progreso / 0.72);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(140, 1440, 800, 16);
  ctx.fillStyle = revelado ? '#10b981' : theme.accent;
  ctx.fillRect(140, 1440, 800 * (revelado ? 1 : 1 - progresoTiempo), 16);

  // CTA y Marca del canal para retención y branding
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Comenta tu respuesta antes de que acabe el tiempo 👇', cx, 1550);

  ctx.fillStyle = theme.accent;
  ctx.font = '800 40px sans-serif';
  ctx.fillText(channelHandleInput.value, cx, 1650);

  requestAnimationFrame(renderLoop);
}
requestAnimationFrame(renderLoop);

// Sintetizador de efectos de sonido de Quiz (Tic-Tac + Campana de acierto)
function crearAudioQuiz(duracionSeg) {
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const dest = audioCtx.createMediaStreamDestination();
  const master = audioCtx.createGain();
  master.gain.value = 0.35;
  master.connect(dest);

  const ahora = audioCtx.currentTime;
  const tiempoRevelacion = duracionSeg * 0.72;

  // Sonido Tic-Tac cada 0.5 segundos durante la cuenta regresiva
  for (let t = 0; t < tiempoRevelacion - 0.2; t += 0.5) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(t % 1 === 0 ? 880 : 660, ahora + t);
    gain.gain.setValueAtTime(0.25, ahora + t);
    gain.gain.exponentialRampToValueAtTime(0.001, ahora + t + 0.08);
    osc.connect(gain);
    gain.connect(master);
    osc.start(ahora + t);
    osc.stop(ahora + t + 0.09);
  }

  // Acorde brillante al revelar la respuesta correcta
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    const inicio = ahora + tiempoRevelacion + idx * 0.05;
    osc.frequency.setValueAtTime(freq, inicio);
    gain.gain.setValueAtTime(0.3, inicio);
    gain.gain.exponentialRampToValueAtTime(0.001, inicio + 1.2);
    osc.connect(gain);
    gain.connect(master);
    osc.start(inicio);
    osc.stop(inicio + 1.25);
  });

  return { stream: dest.stream, ctx: audioCtx };
}

// Grabar un solo video de la cola como Promesa
function grabarVideoIndividual(item, indice, duracionSeg) {
  return new Promise((resolve) => {
    currentItem = item;
    startTime = performance.now();

    const videoStream = canvas.captureStream(60);
    const audioObj = crearAudioQuiz(duracionSeg);
    const combined = new MediaStream([...videoStream.getVideoTracks(), ...audioObj.stream.getAudioTracks()]);

    const recorder = new MediaRecorder(combined, {
      mimeType: 'video/webm;codecs=vp9,opus',
      videoBitsPerSecond: 6000000
    });

    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

    recorder.onstop = () => {
      audioObj.ctx.close();
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const nombreLimpio = item.categoria.replace(/[^a-zA-Z0-9]/g, '_');
      a.download = `Quiz_${indice + 1}_${nombreLimpio}.webm`;
      a.click();
      resolve();
    };

    recorder.start();
    setTimeout(() => recorder.stop(), duracionSeg * 1000);
  });
}

// Ejecución secuencial de todo el lote
btnStartBatch.addEventListener('click', async () => {
  if (isBatchRunning) return;
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('El JSON tiene un error de sintaxis. Verifica las comas y comillas.');

  isBatchRunning = true;
  btnStartBatch.disabled = true;
  btnPreview.disabled = true;
  recBadge.classList.remove('hidden');

  const duracionSeg = Math.max(5, Number(secondsInput.value));

  for (let i = 0; i < lista.length; i++) {
    const porcentaje = Math.round((i / lista.length) * 100);
    batchCounter.textContent = `Grabando video ${i + 1} de ${lista.length}...`;
    batchPercent.textContent = `${porcentaje}%`;
    batchProgressBar.style.width = `${porcentaje}%`;

    await grabarVideoIndividual(lista[i], i, duracionSeg);
    // Pausa breve entre descargas para que el navegador no bloquee múltiples archivos
    await new Promise(r => setTimeout(r, 800));
  }

  batchCounter.textContent = `¡Lote completado! (${lista.length} videos descargados)`;
  batchPercent.textContent = '100%';
  batchProgressBar.style.width = '100%';
  isBatchRunning = false;
  btnStartBatch.disabled = false;
  btnPreview.disabled = false;
  recBadge.classList.add('hidden');
});
