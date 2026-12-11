const canvas = document.getElementById('quizCanvas');
const ctx = canvas.getContext('2d');
const jsonInput = document.getElementById('jsonInput');
const channelHandleInput = document.getElementById('channelHandle');
const secondsInput = document.getElementById('secondsInput');
const btnPreview = document.getElementById('btnPreview');
const btnStartBatch = document.getElementById('btnStartBatch');
const batchCounter = document.getElementById('batchCounter');
const batchPercent = document.getElementById('batchPercent');
const batchProgressBar = document.getElementById('batchProgressBar');
const recBadge = document.getElementById('recBadge');

let isBatchRunning = false;
let sharedAudioCtx = null;
let sharedDest = null;

let currentItem = {
  categoria: "CIENCIA EXTREMA #1",
  pregunta: "¿Cuál es el único metal que es líquido a temperatura ambiente?",
  a: "Platino",
  b: "Mercurio",
  c: "Galio",
  correcta: "B"
};
let startTime = performance.now();

function obtenerListaPreguntas() {
  try {
    const data = JSON.parse(jsonInput.value.trim());
    if (!Array.isArray(data) || data.length === 0) return null;
    return data;
  } catch (e) {
    return null;
  }
}

// Partículas ambientales adaptadas a 1920x1080
const particles = Array.from({ length: 32 }, () => ({
  x: Math.random() * 1920,
  y: Math.random() * 1080,
  r: 4 + Math.random() * 9,
  speed: 0.4 + Math.random() * 1.0,
  alpha: 0.08 + Math.random() * 0.14
}));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  const lines = [];
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      lines.push(line.trim());
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line.trim());
  const totalHeight = lines.length * lineHeight;
  let startY = y - totalHeight / 2 + lineHeight / 2;
  lines.forEach((l, idx) => {
    ctx.fillText(l, x, startY + idx * lineHeight);
  });
}

// Motor de renderizado Horizontal 16:9 (1920x1080)
function renderLoop(now) {
  const duracionSeg = Math.max(5, Number(secondsInput.value) || 9);
  const tiempoReveal = 2.2;
  const tiempoPregunta = duracionSeg - tiempoReveal;
  const elapsed = ((now - startTime) / 1000) % duracionSeg;
  const isRevealed = elapsed >= tiempoPregunta;

  // Fondo degradado oscuro
  const grad = ctx.createLinearGradient(0, 0, 1920, 1080);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1920, 1080);

  // Partículas
  particles.forEach(p => {
    p.y -= p.speed;
    if (p.y < -20) p.y = 1100;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha})`;
    ctx.fill();
  });

  // Marco exterior panorámico
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 4;
  roundRect(ctx, 45, 45, 1830, 990, 36);
  ctx.stroke();

  // --- COLUMNA IZQUIERDA (Pregunta + Reloj + Barra) ---
  // Etiqueta de categoría
  ctx.fillStyle = '#38bdf8';
  roundRect(ctx, 105, 95, 520, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#080b12';
  ctx.font = '800 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((currentItem.categoria || 'TRIVIA').toUpperCase(), 365, 125);

  // Marca arriba a la derecha
  ctx.textAlign = 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 32px sans-serif';
  ctx.fillText(channelHandleInput.value || '@MenteCuriosaTV', 1815, 125);

  // Caja de la pregunta (Izquierda)
  ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
  roundRect(ctx, 105, 195, 860, 490, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 48px sans-serif';
  ctx.textAlign = 'center';
  wrapText(ctx, currentItem.pregunta || '', 535, 440, 770, 66);

  // Temporizador circular y barra debajo de la pregunta
  const restante = isRevealed ? 0 : Math.ceil(tiempoPregunta - elapsed);
  ctx.beginPath();
  ctx.arc(175, 790, 62, 0, Math.PI * 2);
  ctx.fillStyle = isRevealed ? '#22c55e' : '#38bdf8';
  ctx.fill();
  ctx.fillStyle = '#080b12';
  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isRevealed ? '✓' : String(restante), 175, 793);

  // Barra de progreso horizontal junto al reloj
  const progreso = isRevealed ? 1 : Math.min(1, elapsed / tiempoPregunta);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 265, 775, 700, 30, 15);
  ctx.fill();

  ctx.fillStyle = isRevealed ? '#22c55e' : '#38bdf8';
  roundRect(ctx, 265, 775, Math.max(30, 700 * (1 - progreso)), 30, 15);
  ctx.fill();

  // --- COLUMNA DERECHA (Opciones A, B, C) ---
  const opciones = [
    { letra: 'A', texto: currentItem.a },
    { letra: 'B', texto: currentItem.b },
    { letra: 'C', texto: currentItem.c }
  ];
  const correcta = (currentItem.correcta || '').toUpperCase().trim();

  opciones.forEach((op, idx) => {
    const boxX = 1025;
    const boxY = 195 + idx * 225;
    const boxW = 790;
    const boxH = 185;
    const esCorrecta = op.letra === correcta;

    if (isRevealed && esCorrecta) {
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#4ade80';
    } else if (isRevealed && !esCorrecta) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.3)';
    } else {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    }

    roundRect(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();

    // Círculo letra
    ctx.beginPath();
    ctx.arc(boxX + 80, boxY + 92, 44, 0, Math.PI * 2);
    ctx.fillStyle = isRevealed && esCorrecta ? '#ffffff' : '#38bdf8';
    ctx.fill();

    ctx.fillStyle = '#080b12';
    ctx.font = '900 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(op.letra, boxX + 80, boxY + 95);

    // Texto opción
    ctx.fillStyle = isRevealed && !esCorrecta ? '#64748b' : '#f8fafc';
    ctx.font = '700 40px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(op.texto || '', boxX + 150, boxY + 95);
  });

  // Pie de página centrado
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 32px sans-serif';
  ctx.fillText('Comenta tu respuesta (A, B o C) antes de que acabe el tiempo 👇', 960, 965);

  requestAnimationFrame(renderLoop);
}
requestAnimationFrame(renderLoop);

// Inicializar un ÚNICO AudioContext compatible con iOS
function asegurarAudioContext() {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
    sharedDest = sharedAudioCtx.createMediaStreamDestination();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume();
  }
}

// Programar sonidos sobre el AudioContext compartido
function programarSonidosQuiz(duracionSeg) {
  asegurarAudioContext();
  const now = sharedAudioCtx.currentTime;
  const tiempoPregunta = duracionSeg - 2.2;

  const totalTicks = Math.floor(tiempoPregunta);
  for (let s = 0; s < totalTicks; s++) {
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(s % 2 === 0 ? 880 : 660, now + s);
    gain.gain.setValueAtTime(0.001, now + s);
    gain.gain.exponentialRampToValueAtTime(0.18, now + s + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + s + 0.12);
    osc.connect(gain);
    gain.connect(sharedDest);
    osc.start(now + s);
    osc.stop(now + s + 0.14);
  }

  const notas = [523.25, 659.25, 783.99, 1046.5];
  notas.forEach((freq, idx) => {
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    const t = now + tiempoPregunta + idx * 0.06;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    osc.connect(gain);
    gain.connect(sharedDest);
    osc.start(t);
    osc.stop(t + 1.15);
  });
}

// Vista previa
btnPreview.addEventListener('click', () => {
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('Revisa el formato JSON de tus preguntas.');
  currentItem = lista[0];
  startTime = performance.now();
});

// Grabación individual blindada contra bloqueos en iOS
function grabarVideoIndividual(item, duracionSeg) {
  return new Promise((resolve) => {
    currentItem = item;
    startTime = performance.now();
    programarSonidosQuiz(duracionSeg);

    const videoStream = canvas.captureStream(30);
    const combined = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...sharedDest.stream.getAudioTracks()
    ]);

    const mimeType = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : 'video/webm';
    const extension = mimeType === 'video/mp4' ? 'mp4' : 'webm';

    const recorder = new MediaRecorder(combined, {
      mimeType: mimeType,
      videoBitsPerSecond: 5000000
    });

    const chunks = [];
    let finalizado = false;

    const terminarGrabacion = () => {
      if (finalizado) return;
      finalizado = true;
      const blob = new Blob(chunks, { type: mimeType });
      resolve({ blob, extension });
    };

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = terminarGrabacion;
    recorder.onerror = terminarGrabacion;

    recorder.start(1000);

    setTimeout(() => {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (e) {
          terminarGrabacion();
        }
      }
    }, duracionSeg * 1000);

    setTimeout(terminarGrabacion, (duracionSeg + 1.5) * 1000);
  });
}

// Generación y descarga masiva en un único ZIP
btnStartBatch.addEventListener('click', async () => {
  if (isBatchRunning) return;
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('El JSON tiene un error de sintaxis. Verifica las comas y comillas.');

  asegurarAudioContext();

  isBatchRunning = true;
  btnStartBatch.disabled = true;
  btnPreview.disabled = true;
  recBadge.classList.remove('hidden');

  const duracionSeg = Math.max(5, Number(secondsInput.value) || 9);
  const zip = new JSZip();

  for (let i = 0; i < lista.length; i++) {
    const porcentaje = Math.round((i / lista.length) * 100);
    batchCounter.textContent = `Grabando ${i + 1} de ${lista.length}...`;
    batchPercent.textContent = `${porcentaje}%`;
    batchProgressBar.style.width = `${porcentaje}%`;

    const { blob, extension } = await grabarVideoIndividual(lista[i], duracionSeg);
    const nombreLimpio = (lista[i].categoria || `Pregunta_${i + 1}`).replace(/[^a-zA-Z0-9]/g, '_');
    zip.file(`Quiz_${i + 1}_${nombreLimpio}.${extension}`, blob);

    await new Promise(r => setTimeout(r, 250));
  }

  batchCounter.textContent = 'Empaquetando archivo ZIP...';
  batchPercent.textContent = '99%';
  batchProgressBar.style.width = '99%';

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lote_Quiz_Horizontal_${lista.length}_Videos.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  batchCounter.textContent = `¡Listo! Guarda el ZIP con tus ${lista.length} videos`;
  batchPercent.textContent = '100%';
  batchProgressBar.style.width = '100%';
  isBatchRunning = false;
  btnStartBatch.disabled = false;
  btnPreview.disabled = false;
  recBadge.classList.add('hidden');
});
