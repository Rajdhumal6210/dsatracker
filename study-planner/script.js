// ============================================================
// Study Planner – script.js
// All the interactivity: task management, timer, calendar, etc.
// ============================================================


// ============================================================
// GLOBAL DATA
// ============================================================

// Load tasks from localStorage, or start with empty array
var tasks = JSON.parse(localStorage.getItem('studyTasks')) || [];

// Timer variables
var timerSeconds = 25 * 60;  // default 25 minutes = 1500 seconds
var timerRunning = false;     // is the timer currently ticking?
var timerInterval = null;     // holds the setInterval reference


// ============================================================
// SAVE TO LOCAL STORAGE
// Call this every time tasks array changes
// ============================================================
function saveTasks() {
  localStorage.setItem('studyTasks', JSON.stringify(tasks));
}


// ============================================================
// PAGE NAVIGATION
// Shows the selected page, hides all others
// ============================================================
function showPage(pageName, clickedLink) {

  // 1. Hide all pages
  var allPages = document.querySelectorAll('.page');
  allPages.forEach(function(page) {
    page.classList.remove('active');
  });

  // 2. Show the selected page
  var selectedPage = document.getElementById('page-' + pageName);
  if (selectedPage) {
    selectedPage.classList.add('active');
  }

  // 3. Update active link in sidebar
  var allLinks = document.querySelectorAll('.nav-link');
  allLinks.forEach(function(link) {
    link.classList.remove('active');
  });
  if (clickedLink) {
    clickedLink.classList.add('active');
  }

  // 4. Update page title in header
  var titles = {
    dashboard: 'Dashboard',
    tasks:     'My Tasks',
    timer:     'Study Timer',
    progress:  'Study Progress',
    settings:  'Settings'
  };
  document.getElementById('pageTitle').textContent = titles[pageName] || 'Dashboard';

  // 5. Refresh the specific page content
  if (pageName === 'dashboard') {
    renderTodayCards();
    renderTaskTable('taskTableBody');
    renderCalendar();
    renderProgressWidgets();
  }
  if (pageName === 'tasks') {
    renderTaskTable('taskTableBodyFull');
  }
  if (pageName === 'progress') {
    renderProgressPage();
  }
}


// ============================================================
// ADD TASK MODAL – Open and Close
// ============================================================

function openAddModal() {
  // Clear existing form values
  document.getElementById('inputSubject').value  = '';
  document.getElementById('inputTopic').value    = '';
  document.getElementById('inputDate').value     = '';
  document.getElementById('inputPriority').value = 'Medium';
  document.getElementById('formError').textContent = '';

  // Set today's date as default
  var today = new Date().toISOString().split('T')[0];
  document.getElementById('inputDate').value = today;

  // Show the modal
  document.getElementById('modalOverlay').classList.add('open');
}

function closeAddModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

// Close modal if user clicks on the dark overlay (outside modal box)
function closeModalOnOverlay(event) {
  if (event.target === document.getElementById('modalOverlay')) {
    closeAddModal();
  }
}


// ============================================================
// ADD TASK – reads form, creates task object, saves it
// ============================================================
function addTask() {

  // Read values from the form
  var subject  = document.getElementById('inputSubject').value.trim();
  var topic    = document.getElementById('inputTopic').value.trim();
  var date     = document.getElementById('inputDate').value;
  var priority = document.getElementById('inputPriority').value;

  // Simple validation
  if (!subject || !topic || !date) {
    document.getElementById('formError').textContent = '⚠️ Please fill in all required fields.';
    return;
  }

  // Create a new task object
  var newTask = {
    id:        Date.now(),      // unique ID using timestamp
    subject:   subject,
    topic:     topic,
    date:      date,
    priority:  priority,
    completed: false            // not done yet
  };

  // Add to our tasks array
  tasks.push(newTask);

  // Save to localStorage
  saveTasks();

  // Close modal
  closeAddModal();

  // Refresh the dashboard
  renderTodayCards();
  renderTaskTable('taskTableBody');
  renderTaskTable('taskTableBodyFull');
  renderProgressWidgets();
  renderProgressPage();
}


// ============================================================
// DELETE TASK – removes a task by its ID
// ============================================================
function deleteTask(taskId) {
  // Filter out the task with the matching ID
  tasks = tasks.filter(function(task) {
    return task.id !== taskId;
  });

  saveTasks();

  // Refresh both tables and cards
  renderTodayCards();
  renderTaskTable('taskTableBody');
  renderTaskTable('taskTableBodyFull');
  renderProgressWidgets();
  renderProgressPage();
}


// ============================================================
// TOGGLE TASK COMPLETE – checkbox click
// ============================================================
function toggleComplete(taskId) {
  // Find the task and flip its completed value
  tasks = tasks.map(function(task) {
    if (task.id === taskId) {
      task.completed = !task.completed;
    }
    return task;
  });

  saveTasks();

  // Refresh
  renderTodayCards();
  renderTaskTable('taskTableBody');
  renderTaskTable('taskTableBodyFull');
  renderProgressWidgets();
  renderProgressPage();
}


// ============================================================
// RENDER: TODAY'S TASK CARDS
// Shows tasks scheduled for today as cards
// ============================================================
function renderTodayCards() {
  var container = document.getElementById('todayCards');
  if (!container) return;

  // Get today's date in YYYY-MM-DD format
  var today = new Date().toISOString().split('T')[0];

  // Filter tasks that are for today
  var todayTasks = tasks.filter(function(task) {
    return task.date === today;
  });

  // If no tasks today, show a friendly message
  if (todayTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span>📝</span>
        No tasks for today. Click <strong>+ Add Task</strong> to get started!
      </div>
    `;
    return;
  }

  // Build the cards HTML
  var html = '';
  todayTasks.forEach(function(task) {
    html += `
      <div class="task-card">
        <div class="task-card-subject">${escapeHtml(task.subject)}</div>
        <div class="task-card-topic">${escapeHtml(task.topic)}</div>
        <div class="task-card-date">📅 ${formatDate(task.date)}</div>
        <span class="priority-tag priority-${task.priority}">${task.priority}</span>
      </div>
    `;
  });

  container.innerHTML = html;
}


// ============================================================
// RENDER: TASK TABLE (used in dashboard and tasks page)
// tbodyId = the id of the <tbody> to fill
// ============================================================
function renderTaskTable(tbodyId) {
  var tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  if (tasks.length === 0) {
    tbody.innerHTML = `
      <tr class="no-tasks-row">
        <td colspan="7">No tasks yet. Add your first task!</td>
      </tr>
    `;
    return;
  }

  // Sort: pending first, completed last
  var sorted = tasks.slice().sort(function(a, b) {
    return a.completed - b.completed;
  });

  var html = '';
  sorted.forEach(function(task) {
    var doneClass   = task.completed ? 'task-done' : '';
    var statusLabel = task.completed ? 'Completed' : 'Pending';
    var statusClass = task.completed ? 'status-completed' : 'status-pending';

    html += `
      <tr class="${doneClass}">
        <td>
          <input type="checkbox"
            class="task-checkbox"
            ${task.completed ? 'checked' : ''}
            onchange="toggleComplete(${task.id})"
            title="Mark as complete"
          />
        </td>
        <td class="subject-cell">${escapeHtml(task.subject)}</td>
        <td class="topic-cell">${escapeHtml(task.topic)}</td>
        <td>${formatDate(task.date)}</td>
        <td>
          <span class="priority-tag priority-${task.priority}">${task.priority}</span>
        </td>
        <td>
          <span class="status-badge ${statusClass}">${statusLabel}</span>
        </td>
        <td>
          <button class="btn-delete" onclick="deleteTask(${task.id})">🗑 Delete</button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}


// ============================================================
// RENDER: MINI CALENDAR (right panel)
// Shows a simple calendar for the current month
// ============================================================
function renderCalendar() {
  var container = document.getElementById('miniCalendar');
  if (!container) return;

  var now   = new Date();
  var year  = now.getFullYear();
  var month = now.getMonth();         // 0-indexed
  var today = now.getDate();

  // Month name
  var monthNames = ['January','February','March','April','May','June',
                    'July','August','September','October','November','December'];

  // First day of the month (0=Sunday, 1=Monday, ...)
  var firstDay = new Date(year, month, 1).getDay();

  // Total days in this month
  var daysInMonth = new Date(year, month + 1, 0).getDate();

  // Build the calendar grid HTML
  var html = `
    <div class="cal-header">
      <span>${monthNames[month]} ${year}</span>
    </div>
    <div class="cal-grid">
  `;

  // Day name headers
  var dayNames = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  dayNames.forEach(function(d) {
    html += `<div class="cal-day-name">${d}</div>`;
  });

  // Empty cells before first day
  for (var i = 0; i < firstDay; i++) {
    html += `<div class="cal-day empty"></div>`;
  }

  // Day cells
  for (var d = 1; d <= daysInMonth; d++) {
    var isToday = (d === today) ? 'today' : '';
    html += `<div class="cal-day ${isToday}">${d}</div>`;
  }

  html += '</div>';  // end .cal-grid

  container.innerHTML = html;
}


// ============================================================
// RENDER: PROGRESS WIDGETS (right panel, dashboard)
// Shows small subject progress cards
// ============================================================
function renderProgressWidgets() {
  var container = document.getElementById('progressWidgets');
  if (!container) return;

  var total     = tasks.length;
  var completed = tasks.filter(function(t) { return t.completed; }).length;
  var percent   = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Subject breakdown
  var subjects = getSubjectBreakdown();
  var subjectKeys = Object.keys(subjects);

  var html = '';

  // Overall progress item
  html += `
    <div class="progress-item">
      <div class="progress-circle">${percent}%</div>
      <div>
        <div class="progress-label">Overall</div>
        <div class="progress-sub">${completed}/${total} tasks done</div>
      </div>
    </div>
  `;

  // Per-subject items (max 4 to keep it neat)
  subjectKeys.slice(0, 4).forEach(function(subj) {
    var data = subjects[subj];
    var p = data.total === 0 ? 0 : Math.round((data.done / data.total) * 100);
    html += `
      <div class="progress-item">
        <div class="progress-circle">${p}%</div>
        <div>
          <div class="progress-label">${escapeHtml(subj)}</div>
          <div class="progress-sub">${data.done}/${data.total} tasks</div>
        </div>
      </div>
    `;
  });

  if (total === 0) {
    html = '<p style="color:var(--text-light);font-size:13px;text-align:center;padding:10px 0;">Add tasks to see progress</p>';
  }

  container.innerHTML = html;
}


// ============================================================
// RENDER: PROGRESS PAGE
// Shows stats cards, big progress bar, subject breakdown
// ============================================================
function renderProgressPage() {
  var total     = tasks.length;
  var completed = tasks.filter(function(t) { return t.completed; }).length;
  var pending   = total - completed;
  var percent   = total === 0 ? 0 : Math.round((completed / total) * 100);

  // --- Stats Row ---
  var statsRow = document.getElementById('statsRow');
  if (statsRow) {
    statsRow.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon">📋</div>
        <div class="stat-value">${total}</div>
        <div class="stat-label">Total Tasks</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">✅</div>
        <div class="stat-value">${completed}</div>
        <div class="stat-label">Completed</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">⏳</div>
        <div class="stat-value">${pending}</div>
        <div class="stat-label">Pending</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🎯</div>
        <div class="stat-value">${percent}%</div>
        <div class="stat-label">Completion Rate</div>
      </div>
    `;
  }

  // --- Big progress bar ---
  var fill  = document.getElementById('bigProgressFill');
  var label = document.getElementById('bigProgressLabel');
  if (fill)  { fill.style.width  = percent + '%'; }
  if (label) { label.textContent = percent + '% completed'; }

  // --- Subject Breakdown ---
  var breakdown = document.getElementById('subjectBreakdown');
  if (!breakdown) return;

  var subjects = getSubjectBreakdown();
  var keys = Object.keys(subjects);

  if (keys.length === 0) {
    breakdown.innerHTML = '<p style="color:var(--text-light);font-size:13px;">No subjects yet.</p>';
    return;
  }

  var html = '';
  keys.forEach(function(subj) {
    var data = subjects[subj];
    var p = data.total === 0 ? 0 : Math.round((data.done / data.total) * 100);
    html += `
      <div class="subject-row">
        <div class="subject-row-header">
          <span>${escapeHtml(subj)}</span>
          <span>${p}% (${data.done}/${data.total})</span>
        </div>
        <div class="subject-bar">
          <div class="subject-bar-fill" style="width:${p}%"></div>
        </div>
      </div>
    `;
  });

  breakdown.innerHTML = html;
}


// ============================================================
// HELPER: Get subject breakdown object
// Returns { SubjectName: { total: N, done: N } }
// ============================================================
function getSubjectBreakdown() {
  var result = {};

  tasks.forEach(function(task) {
    var s = task.subject;
    if (!result[s]) {
      result[s] = { total: 0, done: 0 };
    }
    result[s].total++;
    if (task.completed) {
      result[s].done++;
    }
  });

  return result;
}


// ============================================================
// POMODORO TIMER
// ============================================================

// Start the countdown
function startTimer() {
  if (timerRunning) return;   // prevent double-start

  timerRunning = true;

  // Disable Start, enable Pause
  document.getElementById('startBtn').disabled = true;
  document.getElementById('pauseBtn').disabled = false;

  // Run every 1 second
  timerInterval = setInterval(function() {

    if (timerSeconds <= 0) {
      // Timer finished!
      clearInterval(timerInterval);
      timerRunning = false;
      document.getElementById('timerDisplay').textContent = '00:00';
      document.getElementById('startBtn').disabled = false;
      document.getElementById('pauseBtn').disabled = true;
      alert('🎉 Session complete! Time for a break.');
      return;
    }

    timerSeconds--;
    updateTimerDisplay();

  }, 1000);
}

// Pause the countdown
function pauseTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  document.getElementById('startBtn').disabled = false;
  document.getElementById('pauseBtn').disabled = true;
}

// Reset to 25 minutes (or custom value from settings)
function resetTimer() {
  clearInterval(timerInterval);
  timerRunning = false;

  // Check if user has set a custom time in settings
  var customMin = parseInt(localStorage.getItem('timerMinutes')) || 25;
  timerSeconds = customMin * 60;

  updateTimerDisplay();

  document.getElementById('startBtn').disabled = false;
  document.getElementById('pauseBtn').disabled = true;
}

// Update the big timer clock display
function updateTimerDisplay() {
  var minutes = Math.floor(timerSeconds / 60);
  var seconds = timerSeconds % 60;

  // Pad with leading zero: 5 → "05"
  var minStr = String(minutes).padStart(2, '0');
  var secStr = String(seconds).padStart(2, '0');

  document.getElementById('timerDisplay').textContent = minStr + ':' + secStr;
}


// ============================================================
// SETTINGS
// ============================================================

// Save settings to localStorage
function saveSettings() {
  var name    = document.getElementById('settingsName').value.trim();
  var minutes = parseInt(document.getElementById('settingsTimer').value) || 25;

  // Save values
  if (name) {
    localStorage.setItem('profileName', name);
    document.querySelector('.profile-name').textContent = name;
  }

  localStorage.setItem('timerMinutes', minutes);

  // Reset timer to new duration
  if (!timerRunning) {
    timerSeconds = minutes * 60;
    updateTimerDisplay();
  }

  // Show success message
  var msg = document.getElementById('saveMsg');
  msg.textContent = '✔ Settings saved!';
  setTimeout(function() { msg.textContent = ''; }, 3000);
}

// Change theme colours (CSS variables)
function setTheme(clickedSwatch, primary, light) {
  document.documentElement.style.setProperty('--primary', primary);
  document.documentElement.style.setProperty('--primary-light', light);
  document.documentElement.style.setProperty('--accent', primary);

  // Update active class on swatches
  document.querySelectorAll('.theme-swatch').forEach(function(sw) {
    sw.classList.remove('active');
  });
  clickedSwatch.classList.add('active');

  // Save theme to localStorage
  localStorage.setItem('themeColor', primary);
  localStorage.setItem('themeLight', light);
}

// Load saved theme on startup
function loadTheme() {
  var primary = localStorage.getItem('themeColor');
  var light   = localStorage.getItem('themeLight');
  if (primary) {
    document.documentElement.style.setProperty('--primary', primary);
    document.documentElement.style.setProperty('--accent',  primary);
  }
  if (light) {
    document.documentElement.style.setProperty('--primary-light', light);
  }
}

// Load saved profile name
function loadSettings() {
  var name = localStorage.getItem('profileName');
  if (name) {
    document.querySelector('.profile-name').textContent = name;
    document.getElementById('settingsName').value = name;
  }

  var minutes = localStorage.getItem('timerMinutes');
  if (minutes) {
    document.getElementById('settingsTimer').value = minutes;
    timerSeconds = parseInt(minutes) * 60;
    updateTimerDisplay();
  }
}


// ============================================================
// HELPER: Format a date string nicely
// "2025-06-14" → "14 Jun 2025"
// ============================================================
function formatDate(dateStr) {
  if (!dateStr) return '';

  var parts = dateStr.split('-');
  var year  = parts[0];
  var month = parseInt(parts[1]) - 1;  // months are 0-indexed
  var day   = parts[2];

  var monthNames = ['Jan','Feb','Mar','Apr','May','Jun',
                    'Jul','Aug','Sep','Oct','Nov','Dec'];

  return day + ' ' + monthNames[month] + ' ' + year;
}

// ============================================================
// HELPER: escapeHtml – prevents XSS when displaying user input
// ============================================================
function escapeHtml(text) {
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}


// ============================================================
// KEYBOARD SHORTCUT: Press Escape to close modal
// ============================================================
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    closeAddModal();
  }
});


// ============================================================
// INITIALISE – runs when the page first loads
// ============================================================
(function init() {
  // Load saved theme and profile
  loadTheme();
  loadSettings();

  // Render dashboard content
  renderTodayCards();
  renderTaskTable('taskTableBody');
  renderCalendar();
  renderProgressWidgets();

  // Set timer display
  updateTimerDisplay();
})();
