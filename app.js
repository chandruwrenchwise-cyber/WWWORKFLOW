import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, doc, onSnapshot, setDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCy95Mu6R1PjiPA9ssiVBKf-1DOc7B50AM",
  authDomain: "ww-work-flow.firebaseapp.com",
  projectId: "ww-work-flow",
  storageBucket: "ww-work-flow.firebasestorage.app",
  messagingSenderId: "490669524874",
  appId: "1:490669524874:web:5a7a6ff16eaebbc7556a73",
  measurementId: "G-MX2LJMZC2P"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const sharedDocRef = doc(db, 'ww_workflow', 'shared_state');

const STORAGE_KEY = 'ww_workflow_state_v1';

const STAGES = [
  { id: 'today', label: 'Video Today', icon: '📥', nextLabel: 'Pull Video' },
  { id: 'editing', label: 'Pull Next (Editing)', icon: '✂️', nextLabel: 'Move to Approval →' },
  { id: 'approval', label: 'Approval', icon: '👀', nextLabel: 'Move to Finish →' },
  { id: 'finish', label: 'Finish', icon: '✅', nextLabel: 'Mark Uploaded →' },
  { id: 'uploaded', label: 'Uploaded', icon: '🚀', nextLabel: null }
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultState() {
  const today = todayISO();
  return {
    role: 'Admin',
    dashboardPeriod: 'daily',
    selectedInfluencerFilter: 'all',
    influencers: ['Suganya', 'Muskan', 'Menaka', 'Sowmya', 'Ranjithi'],
    editors: ['Karthik', 'Arun', 'Priya', 'Rahul'],
    reminderEnabled: true,
    reminderColorPreset: 'default',
    reminderHiddenIndices: [],
    reminderLines: [
      "✨ Your audience is waiting! Upload today's video.",
      "🚀 Keep your momentum going. Post your video today!",
      "📈 One video a day, one step closer to growth.",
      "⏰ Kindly plzz approve before 5 PM"
    ],
    driveLinks: [
      {
        id: 'drv-1',
        influencer: 'Suganya',
        heading: 'KRISHNA VIDEO',
        url: 'https://drive.google.com/drive/folders/1suganya-skincare',
        notes: '4K raw clips + voiceover',
        createdAt: today
      },
      {
        id: 'drv-2',
        influencer: 'Muskan',
        heading: 'Festive Saree Draping Hacks',
        url: 'https://drive.google.com/drive/folders/2muskan-saree',
        notes: '3 angles included',
        createdAt: today
      },
      {
        id: 'drv-3',
        influencer: 'Menaka',
        heading: 'Quick 5-Min Office Makeup',
        url: 'https://drive.google.com/drive/folders/3menaka-makeup',
        notes: 'Needs upbeat BGM',
        createdAt: today
      },
      {
        id: 'drv-4',
        influencer: 'Sowmya',
        heading: 'Budget Gadget Unboxing',
        url: 'https://drive.google.com/drive/folders/4sowmya-gadget',
        notes: 'B-roll in subfolder',
        createdAt: today
      },
      {
        id: 'drv-5',
        influencer: 'Ranjithi',
        heading: 'Healthy Smoothie Bowl Recipe',
        url: 'https://drive.google.com/drive/folders/5ranjithi-recipe',
        notes: 'Top-down shots',
        createdAt: today
      }
    ],
    videos: [
      {
        id: 'vid-101',
        heading: 'Morning Skincare Routine Reel',
        influencer: 'Suganya',
        editor: '',
        driveUrl: 'https://drive.google.com/drive/folders/1suganya-skincare',
        stage: 'today',
        scheduledDate: today,
        priority: 'High',
        updatedAt: today
      },
      {
        id: 'vid-102',
        heading: 'Festive Saree Draping Hacks',
        influencer: 'Muskan',
        editor: 'Karthik',
        driveUrl: 'https://drive.google.com/drive/folders/2muskan-saree',
        stage: 'editing',
        scheduledDate: today,
        priority: 'Normal',
        updatedAt: today
      },
      {
        id: 'vid-103',
        heading: 'Quick 5-Min Office Makeup',
        influencer: 'Menaka',
        editor: 'Priya',
        driveUrl: 'https://drive.google.com/drive/folders/3menaka-makeup',
        stage: 'approval',
        scheduledDate: today,
        priority: 'High',
        updatedAt: today
      },
      {
        id: 'vid-104',
        heading: 'Budget Gadget Unboxing',
        influencer: 'Sowmya',
        editor: 'Arun',
        driveUrl: 'https://drive.google.com/drive/folders/4sowmya-gadget',
        stage: 'finish',
        scheduledDate: today,
        priority: 'Normal',
        updatedAt: today
      },
      {
        id: 'vid-105',
        heading: 'Healthy Smoothie Bowl Recipe',
        influencer: 'Ranjithi',
        editor: 'Rahul',
        driveUrl: 'https://drive.google.com/drive/folders/5ranjithi-recipe',
        stage: 'uploaded',
        scheduledDate: today,
        priority: 'Normal',
        updatedAt: today
      }
    ]
  };
}

let state = loadState();
let pendingPullVideoId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    return JSON.parse(raw);
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const { role, dashboardPeriod, selectedInfluencerFilter, ...shared } = state;
  setDoc(sharedDocRef, shared, { merge: true }).catch(() => {});
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

// Navigation
document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

const ADMIN_AUTH_KEY = 'ww_admin_auth_date';

function isAdminUnlockedToday() {
  return localStorage.getItem(ADMIN_AUTH_KEY) === todayISO();
}

function promptAdminLogin(onSuccess, onCancel) {
  const modal = document.getElementById('adminLoginModal');
  const err = document.getElementById('adminLoginError');
  document.getElementById('adminUserId').value = '';
  document.getElementById('adminPassword').value = '';
  err.classList.add('hidden');
  modal.classList.remove('hidden');
  document.getElementById('adminUserId').focus();

  const cleanup = () => {
    modal.classList.add('hidden');
    document.getElementById('confirmAdminLoginBtn').onclick = null;
    document.getElementById('cancelAdminLoginBtn').onclick = null;
  };

  document.getElementById('confirmAdminLoginBtn').onclick = () => {
    const uid = document.getElementById('adminUserId').value.trim();
    const pwd = document.getElementById('adminPassword').value;
    if (uid === 'wwf@2027' && pwd === 'wwf@2027') {
      localStorage.setItem(ADMIN_AUTH_KEY, todayISO());
      cleanup();
      onSuccess();
    } else {
      err.textContent = 'Invalid User ID or Password';
      err.classList.remove('hidden');
    }
  };

  document.getElementById('cancelAdminLoginBtn').onclick = () => {
    cleanup();
    onCancel();
  };
}

// Role Switcher
const roleSelect = document.getElementById('roleSelect');
if (state.role === 'Admin' && !isAdminUnlockedToday()) {
  state.role = 'Editor';
}
roleSelect.value = state.role;
roleSelect.addEventListener('change', () => {
  const nextRole = roleSelect.value;
  if (nextRole === 'Admin' && !isAdminUnlockedToday()) {
    promptAdminLogin(
      () => {
        state.role = 'Admin';
        saveState();
        renderAdminAccess();
        renderPipeline();
        showToast('Admin unlocked for today');
      },
      () => {
        roleSelect.value = state.role;
      }
    );
    return;
  }
  state.role = nextRole;
  saveState();
  renderAdminAccess();
  renderPipeline();
  showToast(`Switched role to ${state.role}`);
});

// Reset Demo
document.getElementById('resetDemoBtn').addEventListener('click', () => {
  state = getDefaultState();
  saveState();
  roleSelect.value = state.role;
  renderAll();
  showToast('Demo data reset');
});

// Dashboard Period Toggle
document.querySelectorAll('.period-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.dashboardPeriod = btn.dataset.period;
    saveState();
    renderDashboard();
  });
});

function isWithinPeriod(dateStr, period) {
  if (!dateStr) return true;
  const today = todayISO();
  if (period === 'daily') return dateStr === today;
  const diffDays = (new Date(today) - new Date(dateStr)) / (1000 * 60 * 60 * 24);
  return diffDays >= -7 && diffDays <= 7;
}

function renderDashboard() {
  const period = state.dashboardPeriod;
  document.getElementById('periodLabel').textContent = period === 'daily' ? 'Today' : 'This Week';
  const filtered = state.videos.filter(v => isWithinPeriod(v.scheduledDate, period));

  const total = filtered.length;
  const completed = filtered.filter(v => v.stage === 'finish' || v.stage === 'uploaded').length;
  const inProgress = filtered.filter(v => v.stage === 'editing' || v.stage === 'approval').length;
  const queued = filtered.filter(v => v.stage === 'today').length;

  document.getElementById('dashboardStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">${period === 'daily' ? "Today's Videos" : 'Weekly Videos'}</div>
      <div class="stat-value">${total}</div>
      <div class="stat-sub">Scheduled in pipeline</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">In Editing / Approval</div>
      <div class="stat-value" style="color: var(--warning)">${inProgress}</div>
      <div class="stat-sub">Currently active</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Finished &amp; Uploaded</div>
      <div class="stat-value" style="color: var(--success)">${completed}</div>
      <div class="stat-sub">Completed output</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Waiting in Queue</div>
      <div class="stat-value" style="color: var(--info)">${queued}</div>
      <div class="stat-sub">Ready to pull</div>
    </div>
  `;

  const listEl = document.getElementById('dashboardVideoList');
  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="muted">No videos scheduled for this period.</p>`;
  } else {
    listEl.innerHTML = filtered.map(v => `
      <div class="list-item">
        <div>
          <div class="list-item-title">${escapeHtml(v.heading)}</div>
          <div class="list-item-meta">
            Influencer: <strong>${escapeHtml(v.influencer)}</strong>
            ${v.editor ? ` • Editor: <strong>${escapeHtml(v.editor)}</strong>` : ' • Unassigned'}
          </div>
        </div>
        <span class="badge badge-${v.stage}">${stageLabel(v.stage)}</span>
      </div>
    `).join('');
  }

  // Stage breakdown
  document.getElementById('stageBreakdown').innerHTML = STAGES.map(s => {
    const count = filtered.filter(v => v.stage === s.id).length;
    return `
      <div class="list-item">
        <span>${s.icon} ${s.label}</span>
        <strong>${count}</strong>
      </div>
    `;
  }).join('');

  // Editor workload
  document.getElementById('editorWorkload').innerHTML = state.editors.map(ed => {
    const count = filtered.filter(v => v.editor === ed).length;
    return `
      <div class="list-item">
        <span>✂️ ${escapeHtml(ed)}</span>
        <span class="badge">${count} video${count === 1 ? '' : 's'}</span>
      </div>
    `;
  }).join('');
}

const TICKER_THEMES = {
  default: { bg: 'rgba(99, 102, 241, 0.14)', border: 'rgba(99, 102, 241, 0.45)', text: '#f1f5f9', main: '#f59e0b' },
  red:     { bg: '#dc2626', border: '#ef4444', text: '#ffffff', main: '#fef08a' },
  yellow:  { bg: '#facc15', border: '#eab308', text: '#0f172a', main: '#991b1b' },
  green:   { bg: '#16a34a', border: '#22c55e', text: '#ffffff', main: '#fef08a' }
};

function renderReminderTicker() {
  const ticker = document.getElementById('reminderTicker');
  const track = document.getElementById('reminderTrack');
  const enabled = state.reminderEnabled !== false;
  const allLines = Array.isArray(state.reminderLines) && state.reminderLines.length
    ? state.reminderLines
    : getDefaultState().reminderLines;
  const hiddenSet = new Set(Array.isArray(state.reminderHiddenIndices) ? state.reminderHiddenIndices : []);
  const visibleLines = allLines.filter((_, idx) => !hiddenSet.has(idx));

  ticker.classList.toggle('hidden', !enabled || visibleLines.length === 0);
  if (!enabled || visibleLines.length === 0) return;

  const theme = TICKER_THEMES[state.reminderColorPreset] || TICKER_THEMES.default;
  ticker.style.background = theme.bg;
  ticker.style.borderColor = theme.border;
  track.style.color = theme.text;

  const itemsHtml = visibleLines.map(line => {
    const isMain = line.toLowerCase().includes('5 pm') || line.toLowerCase().includes('approve');
    return `<span style="${isMain ? `color:${theme.main};font-weight:700;` : ''}">${escapeHtml(line)}</span>`;
  }).join('');
  // Repeat enough times to fill full width, then duplicate for seamless loop at constant speed
  const repeats = Math.max(2, Math.ceil(8 / visibleLines.length));
  const halfTrack = itemsHtml.repeat(repeats);
  track.innerHTML = halfTrack + halfTrack;
  const totalChars = visibleLines.join('').length * repeats;
  track.style.animationDuration = `${Math.max(18, Math.round(totalChars * 0.14))}s`;
}

function renderInfluencerPage() {
  renderReminderTicker();
  const chipsEl = document.getElementById('influencerChips');
  const allChip = `<button class="chip ${state.selectedInfluencerFilter === 'all' ? 'active' : ''}" data-inf="all">All (${state.driveLinks.length})</button>`;
  const infChips = state.influencers.map(name => {
    const cnt = state.driveLinks.filter(d => d.influencer === name).length;
    const active = state.selectedInfluencerFilter === name ? 'active' : '';
    return `<button class="chip ${active}" data-inf="${escapeHtml(name)}">${escapeHtml(name)} (${cnt})</button>`;
  }).join('');
  chipsEl.innerHTML = allChip + infChips;

  chipsEl.querySelectorAll('.chip').forEach(c => {
    c.addEventListener('click', () => {
      state.selectedInfluencerFilter = c.dataset.inf;
      renderInfluencerPage();
    });
  });

  // Populate influencer select
  const driveInfSelect = document.getElementById('driveInfluencer');
  driveInfSelect.innerHTML = state.influencers.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');

  // Drive links list
  const links = state.selectedInfluencerFilter === 'all'
    ? state.driveLinks
    : state.driveLinks.filter(d => d.influencer === state.selectedInfluencerFilter);

  document.getElementById('driveCountBadge').textContent = links.length;
  const listEl = document.getElementById('driveLinksList');
  if (links.length === 0) {
    listEl.innerHTML = `<p class="muted">No Drive links submitted yet.</p>`;
  } else {
    listEl.innerHTML = links.map(d => `
      <div class="list-item">
        <div>
          <div class="list-item-title">${escapeHtml(d.heading)}</div>
          <div class="list-item-meta">
            By <strong>${escapeHtml(d.influencer)}</strong> • ${d.createdAt}
            ${d.notes ? ` • ${escapeHtml(d.notes)}` : ''}
          </div>
        </div>
        <a class="btn btn-secondary btn-sm" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">Open Drive ↗</a>
      </div>
    `).join('');
  }
}

document.getElementById('driveForm').addEventListener('submit', e => {
  e.preventDefault();
  const influencer = document.getElementById('driveInfluencer').value;
  const heading = document.getElementById('driveHeading').value.trim();
  const url = document.getElementById('driveUrl').value.trim();
  const notes = document.getElementById('driveNotes').value.trim();
  if (!heading || !url) return;

  state.driveLinks.unshift({
    id: 'drv-' + Date.now(),
    influencer,
    heading,
    url,
    notes,
    createdAt: todayISO()
  });
  saveState();
  e.target.reset();
  renderAll();
  showToast(`Drive link added for ${influencer}`);
});

// Quick Add Influencer Modal removed (managed in Admin Schedule)

// Editing Pipeline
function renderPipeline() {
  const isInfluencer = state.role === 'Influencer';
  document.getElementById('pipelineLockedNotice').classList.toggle('hidden', !isInfluencer);
  document.getElementById('pipelineBoard').classList.toggle('hidden', isInfluencer);
  document.querySelector('.pipeline-filters').classList.toggle('hidden', isInfluencer);
  if (isInfluencer) return;

  const infFilter = document.getElementById('filterInfluencer');
  const edFilter = document.getElementById('filterEditor');
  const prevInf = infFilter.value;
  const prevEd = edFilter.value;

  infFilter.innerHTML = `<option value="all">All Influencers</option>` +
    state.influencers.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  edFilter.innerHTML = `<option value="all">All Editors</option>` +
    state.editors.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');

  if ([...infFilter.options].some(o => o.value === prevInf)) infFilter.value = prevInf;
  if ([...edFilter.options].some(o => o.value === prevEd)) edFilter.value = prevEd;

  const board = document.getElementById('pipelineBoard');
  board.innerHTML = STAGES.map(stage => {
    const cards = state.videos.filter(v => {
      if (v.stage !== stage.id) return false;
      if (infFilter.value !== 'all' && v.influencer !== infFilter.value) return false;
      if (edFilter.value !== 'all' && v.editor !== edFilter.value) return false;
      return true;
    });

    return `
      <div class="pipeline-col">
        <div class="pipeline-col-header">
          <div class="pipeline-col-title">${stage.icon} ${stage.label}</div>
          <span class="badge">${cards.length}</span>
        </div>
        <div class="pipeline-cards">
          ${cards.length === 0 ? `<p class="muted" style="font-size:0.8rem;">Empty</p>` : cards.map(v => `
            <div class="pipe-card">
              <div class="pipe-card-title">${escapeHtml(v.heading)}</div>
              <div class="pipe-card-tags">
                <span class="tag">Influencer: <strong>${escapeHtml(v.influencer)}</strong></span>
                ${v.editor ? `<span class="tag">Editor: <strong>${escapeHtml(v.editor)}</strong></span>` : ''}
                ${v.priority === 'High' ? `<span class="tag" style="color:var(--danger)">🔥 High</span>` : ''}
              </div>
              <div class="pipe-card-actions">
                <a class="drive-link-btn" href="${escapeHtml(v.driveUrl)}" target="_blank" rel="noopener">Drive ↗</a>
                ${stage.nextLabel ? `<button class="btn btn-primary btn-sm" onclick="advanceVideo('${v.id}')">${stage.nextLabel}</button>` : `<span class="badge badge-uploaded">Done</span>`}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

document.getElementById('filterInfluencer').addEventListener('change', renderPipeline);
document.getElementById('filterEditor').addEventListener('change', renderPipeline);

window.advanceVideo = function (videoId) {
  const video = state.videos.find(v => v.id === videoId);
  if (!video) return;

  if (video.stage === 'today') {
    pendingPullVideoId = videoId;
    document.getElementById('pullModalDesc').textContent = `Video: "${video.heading}" (${video.influencer})`;
    document.getElementById('pullEditorSelect').innerHTML = state.editors
      .map(ed => `<option value="${escapeHtml(ed)}">${escapeHtml(ed)}</option>`).join('');
    document.getElementById('pullModal').classList.remove('hidden');
    return;
  }

  const idx = STAGES.findIndex(s => s.id === video.stage);
  if (idx >= 0 && idx < STAGES.length - 1) {
    video.stage = STAGES[idx + 1].id;
    video.updatedAt = todayISO();
    saveState();
    renderAll();
    showToast(`Moved "${video.heading}" to ${stageLabel(video.stage)}`);
  }
};

document.getElementById('cancelPullBtn').addEventListener('click', () => {
  pendingPullVideoId = null;
  document.getElementById('pullModal').classList.add('hidden');
});

document.getElementById('confirmPullBtn').addEventListener('click', () => {
  if (!pendingPullVideoId) return;
  const video = state.videos.find(v => v.id === pendingPullVideoId);
  const editor = document.getElementById('pullEditorSelect').value;
  if (video && editor) {
    video.editor = editor;
    video.stage = 'editing';
    video.updatedAt = todayISO();
    saveState();
    renderAll();
    showToast(`${editor} pulled "${video.heading}"`);
  }
  pendingPullVideoId = null;
  document.getElementById('pullModal').classList.add('hidden');
});

// Admin Page
function renderAdminAccess() {
  const isAdmin = state.role === 'Admin';
  document.getElementById('adminLockedNotice').classList.toggle('hidden', isAdmin);
  document.getElementById('adminWorkspace').classList.toggle('hidden', !isAdmin);
  const pill = document.getElementById('adminStatusPill');
  pill.textContent = isAdmin ? 'Admin Access Active' : 'Read-Only (Switch to Admin)';
  pill.style.opacity = isAdmin ? '1' : '0.6';
}

function renderAdminPage() {
  renderAdminAccess();
  document.getElementById('schedDate').value = todayISO();

  const enabled = state.reminderEnabled !== false;
  const toggleEl = document.getElementById('reminderToggle');
  toggleEl.checked = enabled;
  document.getElementById('reminderToggleLabel').textContent = enabled ? 'ON' : 'OFF';
  document.getElementById('reminderColorPreset').value = state.reminderColorPreset || 'default';

  const hiddenSet = new Set(Array.isArray(state.reminderHiddenIndices) ? state.reminderHiddenIndices : []);
  const lines = Array.isArray(state.reminderLines) ? state.reminderLines : getDefaultState().reminderLines;
  document.getElementById('adminReminderList').innerHTML = lines
    .map((line, idx) => {
      const isHidden = hiddenSet.has(idx);
      return `
        <li style="${isHidden ? 'opacity:0.5;' : ''}">
          <span>${escapeHtml(line)}</span>
          <span class="member-actions">
            <button type="button" class="btn btn-ghost btn-sm" onclick="toggleHideReminderLine(${idx})">${isHidden ? 'Show' : 'Hide'}</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="editReminderLine(${idx})">Edit</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="removeReminderLine(${idx})">Remove</button>
          </span>
        </li>
      `;
    }).join('');

  const driveSource = document.getElementById('schedDriveSource');
  const unscheduledDrives = state.driveLinks.filter(d =>
    !state.videos.some(v => v.influencer === d.influencer && v.heading === d.heading && v.driveUrl === d.url)
  );
  driveSource.innerHTML = `<option value="">-- Or enter manually below --</option>` +
    unscheduledDrives.map(d => `<option value="${d.id}">${escapeHtml(d.influencer)} — ${escapeHtml(d.heading)}</option>`).join('');

  document.getElementById('schedInfluencer').innerHTML = state.editors
    .map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');

  document.getElementById('adminInfluencerList').innerHTML = state.influencers
    .map((n, idx) => `
      <li>
        <span>${escapeHtml(n)}</span>
        <span class="member-actions">
          <button type="button" class="btn btn-ghost btn-sm" onclick="editMember('influencers', ${idx})">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="removeMember('influencers', ${idx})">Remove</button>
        </span>
      </li>
    `).join('');

  document.getElementById('adminEditorList').innerHTML = state.editors
    .map((n, idx) => `
      <li>
        <span>${escapeHtml(n)}</span>
        <span class="member-actions">
          <button type="button" class="btn btn-ghost btn-sm" onclick="editMember('editors', ${idx})">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="removeMember('editors', ${idx})">Remove</button>
        </span>
      </li>
    `).join('');
}

window.editMember = function(type, index) {
  const current = state[type][index];
  if (!current) return;
  const next = prompt(`Edit ${type === 'influencers' ? 'Influencer' : 'Editor'} name:`, current);
  if (!next) return;
  const trimmed = next.trim();
  if (!trimmed || trimmed === current) return;
  state[type][index] = trimmed;
  if (type === 'influencers') {
    state.driveLinks.forEach(d => { if (d.influencer === current) d.influencer = trimmed; });
    state.videos.forEach(v => { if (v.influencer === current) v.influencer = trimmed; });
  } else {
    state.videos.forEach(v => { if (v.editor === current) v.editor = trimmed; });
  }
  saveState();
  renderAll();
  showToast(`Renamed ${current} to ${trimmed}`);
};

window.removeMember = function(type, index) {
  const current = state[type][index];
  if (!current) return;
  state[type].splice(index, 1);
  saveState();
  renderAll();
  showToast(`Removed ${current}`);
};

document.getElementById('schedDriveSource').addEventListener('change', e => {
  const drv = state.driveLinks.find(d => d.id === e.target.value);
  if (!drv) return;
  document.getElementById('schedHeading').value = drv.heading;
  document.getElementById('schedDriveUrl').value = drv.url;
});

document.getElementById('adminScheduleForm').addEventListener('submit', e => {
  e.preventDefault();
  if (state.role !== 'Admin') return;

  const editor = document.getElementById('schedInfluencer').value;
  const drv = state.driveLinks.find(d => d.id === document.getElementById('schedDriveSource').value);
  const influencer = drv ? drv.influencer : 'Admin';
  const heading = document.getElementById('schedHeading').value.trim();
  const driveUrl = document.getElementById('schedDriveUrl').value.trim();
  const scheduledDate = document.getElementById('schedDate').value || todayISO();
  const priority = document.getElementById('schedPriority').value;

  state.videos.unshift({
    id: 'vid-' + Date.now(),
    heading,
    influencer,
    editor,
    driveUrl,
    stage: 'today',
    scheduledDate,
    priority,
    updatedAt: todayISO()
  });

  saveState();
  e.target.reset();
  document.getElementById('schedDate').value = todayISO();
  renderAll();
  showToast(`Scheduled "${heading}" to Video Today`);
});

window.editReminderLine = function(index) {
  if (!Array.isArray(state.reminderLines)) return;
  const current = state.reminderLines[index];
  if (current === undefined) return;
  const next = prompt('Edit reminder line:', current);
  if (next === null) return;
  const trimmed = next.trim();
  if (!trimmed) return;
  state.reminderLines[index] = trimmed;
  saveState();
  renderAll();
  showToast('Reminder line updated');
};

window.removeReminderLine = function(index) {
  if (!Array.isArray(state.reminderLines)) return;
  state.reminderLines.splice(index, 1);
  saveState();
  renderAll();
  showToast('Reminder line removed');
};

window.toggleHideReminderLine = function(index) {
  if (!Array.isArray(state.reminderHiddenIndices)) state.reminderHiddenIndices = [];
  const pos = state.reminderHiddenIndices.indexOf(index);
  if (pos >= 0) {
    state.reminderHiddenIndices.splice(pos, 1);
  } else {
    state.reminderHiddenIndices.push(index);
  }
  saveState();
  renderAll();
};

document.getElementById('reminderColorPreset').addEventListener('change', e => {
  state.reminderColorPreset = e.target.value;
  saveState();
  renderReminderTicker();
  showToast(`Ticker color: ${e.target.options[e.target.selectedIndex].text}`);
});

document.getElementById('reminderToggle').addEventListener('change', e => {
  state.reminderEnabled = e.target.checked;
  saveState();
  renderAll();
  showToast(`Reminder ticker ${state.reminderEnabled ? 'ON' : 'OFF'}`);
});

document.getElementById('addReminderBtn').addEventListener('click', () => {
  const input = document.getElementById('newReminderInput');
  const text = input.value.trim();
  if (!text) return;
  if (!Array.isArray(state.reminderLines)) state.reminderLines = [];
  state.reminderLines.push(text);
  input.value = '';
  saveState();
  renderAll();
  showToast('Reminder line added');
});

document.getElementById('addInfluencerBtn').addEventListener('click', () => {
  const input = document.getElementById('newInfluencerInput');
  const name = input.value.trim();
  if (!name || state.influencers.includes(name)) return;
  state.influencers.push(name);
  input.value = '';
  saveState();
  renderAll();
  showToast(`Added influencer: ${name}`);
});

document.getElementById('addEditorBtn').addEventListener('click', () => {
  const input = document.getElementById('newEditorInput');
  const name = input.value.trim();
  if (!name || state.editors.includes(name)) return;
  state.editors.push(name);
  input.value = '';
  saveState();
  renderAll();
  showToast(`Added editor: ${name}`);
});

function stageLabel(id) {
  return (STAGES.find(s => s.id === id) || {}).label || id;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderAll() {
  renderDashboard();
  renderInfluencerPage();
  renderPipeline();
  renderAdminPage();
}

renderAll();

onSnapshot(sharedDocRef, (snap) => {
  if (snap.exists()) {
    const data = snap.data();
    state = { ...state, ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
  } else {
    saveState();
  }
}, () => {});
