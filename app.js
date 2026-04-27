const clockEl   = document.getElementById('clock');
const alarmList  = document.getElementById('alarm-list');
const addBtn     = document.getElementById('add-btn');
const timeInput  = document.getElementById('alarm-time');
const labelInput = document.getElementById('alarm-label');
const modal      = document.getElementById('modal');
const modalTime  = document.getElementById('modal-time');
const modalLabel = document.getElementById('modal-label');
const dismissBtn = document.getElementById('dismiss-btn');

let alarms = loadAlarms();
let audioCtx = null;
let ringingId = null;

renderAlarms();

// Clock
function tick() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  clockEl.textContent = `${h}:${m}:${s}`;

  const hhmm = `${h}:${m}`;
  if (s === '00') checkAlarms(hhmm);
}

setInterval(tick, 1000);
tick();

function checkAlarms(hhmm) {
  alarms.forEach(alarm => {
    if (alarm.enabled && alarm.time === hhmm) {
      triggerAlarm(alarm);
    }
  });
}

// Add alarm
addBtn.addEventListener('click', () => {
  const time = timeInput.value;
  if (!time) return;

  alarms.push({ id: Date.now(), time, label: labelInput.value.trim(), enabled: true });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  saveAlarms();
  renderAlarms();
  labelInput.value = '';
});

timeInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });
labelInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });

// Render
function renderAlarms() {
  alarmList.innerHTML = '';
  alarms.forEach(alarm => {
    const li = document.createElement('li');
    li.className = `alarm-item${alarm.enabled ? '' : ' off'}`;
    li.dataset.id = alarm.id;

    li.innerHTML = `
      <span class="alarm-time">${alarm.time}</span>
      <span class="alarm-label-text">${escHtml(alarm.label)}</span>
      <label class="toggle">
        <input type="checkbox" ${alarm.enabled ? 'checked' : ''} />
        <span class="slider"></span>
      </label>
      <button class="delete-btn" title="削除">✕</button>
    `;

    li.querySelector('input[type="checkbox"]').addEventListener('change', e => {
      alarm.enabled = e.target.checked;
      li.classList.toggle('off', !alarm.enabled);
      saveAlarms();
    });

    li.querySelector('.delete-btn').addEventListener('click', () => {
      alarms = alarms.filter(a => a.id !== alarm.id);
      saveAlarms();
      renderAlarms();
    });

    alarmList.appendChild(li);
  });
}

// Alarm trigger
function triggerAlarm(alarm) {
  ringingId = alarm.id;
  modalTime.textContent  = alarm.time;
  modalLabel.textContent = alarm.label || '';
  modal.classList.remove('hidden');
  playBeep();
}

dismissBtn.addEventListener('click', () => {
  modal.classList.add('hidden');
  stopBeep();
  ringingId = null;
});

// Beep using Web Audio API
function playBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  beepLoop();
}

function beepLoop() {
  if (!audioCtx) return;
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.6);
  osc.onended = () => {
    if (audioCtx) setTimeout(beepLoop, 800);
  };
}

function stopBeep() {
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
}

// Persistence
function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function loadAlarms() {
  try {
    return JSON.parse(localStorage.getItem('alarms')) || [];
  } catch {
    return [];
  }
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
