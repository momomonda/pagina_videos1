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

// Partículas ambientales de fondo
const particles = Array.from({ length: 28 }, () => ({
  x: Math.random() * 1080,
  y: Math.random() * 1920,
  r: 4 + Math.random() * 10,
  speed: 0.4 + Math.random() * 1.1,
  alpha: 0.08 + Math.random() * 0.15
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

// Motor de renderizado a 60 FPS
function renderLoop(now) {
  const duracionSeg = Math.max(5, Number(secondsInput.value) || 9);
  const tiempoReveal = 2.2;
  const tiempoPregunta = duracionSeg - tiempoReveal;
  const elapsed = ((now - startTime) / 1000) % duracionSeg;
  const isRevealed = elapsed >= tiempoPregunta;

  // Fondo degradado oscuro
  const grad = ctx.createLinearGradient(0, 0, 0, 1920);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Partículas
  particles.forEach(p => {
    p.y -= p.speed;
    if (p.y < -20) p.y = 1940;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha})`;
    ctx.fill();
  });

  // Marco interior
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 60, 984, 1800, 44);
  ctx.stroke();

  // Etiqueta de categoría
  ctx.fillStyle = '#38bdf8';
  roundRect(ctx, 250, 150, 580, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#080b12';
  ctx.font = '800 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((currentItem.categoria || 'TRIVIA').toUpperCase(), 540, 185);

  // Caja de la pregunta
  ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
  roundRect(ctx, 95, 270, 890, 420, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 54px sans-serif';
  wrapText(ctx, currentItem.pregunta || '', 540, 480, 800, 72);

  // Temporizador circular central
  const restante = isRevealed ? 0 : Math.ceil(tiempoPregunta - elapsed);
  ctx.beginPath();
  ctx.arc(540, 815, 72, 0, Math.PI * 2);
  ctx.fillStyle = isRevealed ? '#22c55e' : '#38bdf8';
  ctx.fill();
  ctx.fillStyle = '#080b12';
  ctx.font = '900 62px sans-serif';
  ctx.fillText(isRevealed ? '✓' : String(restante), 540, 818);

  // Opciones A, B, C
  const opciones = [
    { letra: 'A', texto: currentItem.a },
    { letra: 'B', texto: currentItem.b },
    { letra: 'C', texto: currentItem.c }
  ];
  const correcta = (currentItem.correcta || '').toUpperCase().trim();

  opciones.forEach((op, idx) => {
    const boxY = 950 + idx * 195;
    const esCorrecta = op.letra === correcta;

    if (isRevealed && esCorrecta) {
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#4ade80';
    } else if (isRevealed && !esCorrecta) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.3)';
    } else {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    }

    roundRect(ctx, 110, boxY, 860, 155, 30);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();

    // Círculo letra
    ctx.beginPath();
    ctx.arc(195, boxY + 77, 44, 0, Math.PI * 2);
    ctx.fillStyle = isRevealed && esCorrecta ? '#ffffff' : '#38bdf8';
    ctx.fill();

    ctx.fillStyle = '#080b12';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(op.letra, 195, boxY + 80);

    // Texto opción
    ctx.fillStyle = isRevealed && !esCorrecta ? '#64748b' : '#f8fafc';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(op.texto || '', 270, boxY + 80);
  });

  // Barra de tiempo inferior
  const progreso = isRevealed ? 1 : Math.min(1, elapsed / tiempoPregunta);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 110, 1575, 860, 26, 13);
  ctx.fill();

  ctx.fillStyle = isRevealed ? '#22c55e' : '#38bdf8';
  roundRect(ctx, 110, 1575, Math.max(26, 860 * (1 - progreso)), 26, 13);
  ctx.fill();

  // Llamado a la acción y marca
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 34px sans-serif';
  ctx.fillText('Comenta tu respuesta antes de que acabe el tiempo 👇', 540, 1665);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 40px sans-serif';
  ctx.fillText(channelHandleInput.value || '@MenteCuriosaTV', 540, 1745);

  requestAnimationFrame(renderLoop);
}
requestAnimationFrame(renderLoop);

// Sintetizador de audio (tic-tac y campana de respuesta correcta)
function crearAudioQuiz(duracionSeg) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctxAudio = new AudioCtx();
  const dest = ctxAudio.createMediaStreamDestination();
  const tiempoPregunta = duracionSeg - 2.2;

  const totalTicks = Math.floor(tiempoPregunta);
  for (let s = 0; s < totalTicks; s++) {
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(s % 2 === 0 ? 880 : 660, ctxAudio.currentTime + s);
    gain.gain.setValueAtTime(0.001, ctxAudio.currentTime + s);
    gain.gain.exponentialRampToValueAtTime(0.18, ctxAudio.currentTime + s + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + s + 0.12);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(ctxAudio.currentTime + s);
    osc.stop(ctxAudio.currentTime + s + 0.14);
  }

  const notas = [523.25, 659.25, 783.99, 1046.5];
  notas.forEach((freq, idx) => {
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    const t = ctxAudio.currentTime + tiempoPregunta + idx * 0.06;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 1.15);
  });

  return { ctx: ctxAudio, stream: dest.stream };
}

// Vista previa
btnPreview.addEventListener('click', () => {
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('Revisa el formato JSON de tus preguntas.');
  currentItem = lista[0];
  startTime = performance.now();
});

// Grabación individual sin descarga suelta
function grabarVideoIndividual(item, duracionSeg) {
  return new Promise((resolve) => {
    currentItem = item;
    startTime = performance.now();

    const videoStream = canvas.captureStream(60);
    const audioObj = crearAudioQuiz(duracionSeg);
    const combined = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioObj.stream.getAudioTracks()
    ]);

    const mimeType = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : 'video/webm';
    const extension = mimeType === 'video/mp4' ? 'mp4' : 'webm';

    const recorder = new MediaRecorder(combined, {
      mimeType: mimeType,
      videoBitsPerSecond: 6000000
    });

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      audioObj.ctx.close();
      const blob = new Blob(chunks, { type: mimeType });
      resolve({ blob, extension });
    };

    recorder.start();
    setTimeout(() => recorder.stop(), duracionSeg * 1000);
  });
}

// Generación y descarga masiva en un único ZIP
btnStartBatch.addEventListener('click', async () => {
  if (isBatchRunning) return;
  const lista = obtenerListaPreguntas();
  if (!lista) return alert('El JSON tiene un error de sintaxis. Verifica las comas y comillas.');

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
  }

  batchCounter.textContent = 'Empaquetando archivo ZIP...';
  batchPercent.textContent = '99%';
  batchProgressBar.style.width = '99%';

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lote_Quiz_${lista.length}_Videos.zip`;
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
