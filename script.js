/* ==========================================================================
   StudyDesk — Student Task Manager (Vanilla JavaScript)
   Handles task CRUD, input validation, filtering, sorting, CSV export,
   and browser localStorage persistence without any backend or database.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'studydesk_tasks_v1';

  /**
   * Application state kept in memory and synchronized with localStorage.
   */
  let tasks = [];
  let currentFilter = 'all'; // 'all' | 'pending' | 'completed'
  let currentSubject = 'all';
  let currentSearch = '';
  let currentSort = 'due-asc'; // 'due-asc' | 'priority-desc' | 'newest'
  let pendingDeleteId = null;
  let feedbackTimeoutId = null;

  /* DOM Element References */
  const taskForm = document.getElementById('task-form');
  const formHeading = document.getElementById('form-heading');
  const taskIdInput = document.getElementById('task-id');
  const titleInput = document.getElementById('task-title');
  const subjectInput = document.getElementById('task-subject');
  const dueDateInput = document.getElementById('task-due-date');
  const priorityInput = document.getElementById('task-priority');
  const notesInput = document.getElementById('task-notes');
  const notesCounter = document.getElementById('notes-counter');

  const errorTitle = document.getElementById('error-title');
  const errorSubject = document.getElementById('error-subject');
  const errorDueDate = document.getElementById('error-due-date');

  const submitBtn = document.getElementById('submit-btn');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  const resetFormBtn = document.getElementById('reset-form-btn');
  const quickAddBtn = document.getElementById('quick-add-btn');

  const statTotal = document.getElementById('stat-total');
  const statPending = document.getElementById('stat-pending');
  const statCompleted = document.getElementById('stat-completed');
  const statRate = document.getElementById('stat-rate');
  const progressFill = document.getElementById('progress-fill');

  const feedbackBanner = document.getElementById('feedback-banner');
  const feedbackIcon = document.getElementById('feedback-icon');
  const feedbackText = document.getElementById('feedback-text');
  const feedbackClose = document.getElementById('feedback-close');

  const searchInput = document.getElementById('search-input');
  const filterTabs = document.querySelectorAll('.tab-btn');
  const subjectFilter = document.getElementById('subject-filter');
  const sortSelect = document.getElementById('sort-select');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');

  const countAll = document.getElementById('count-all');
  const countPending = document.getElementById('count-pending');
  const countCompleted = document.getElementById('count-completed');
  const listSubtitle = document.getElementById('list-subtitle');

  const taskListEl = document.getElementById('task-list');
  const emptyInitialEl = document.getElementById('empty-state-initial');
  const emptyFilteredEl = document.getElementById('empty-state-filtered');

  const loadSampleBtn = document.getElementById('load-sample-btn');
  const exportCsvBtn = document.getElementById('export-csv-btn');
  const emptyCreateBtn = document.getElementById('empty-create-btn');
  const emptySampleBtn = document.getElementById('empty-sample-btn');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  const clearAllBtn = document.getElementById('clear-all-btn');
  const clearAllConfirm = document.getElementById('clear-all-confirm');
  const confirmClearAllBtn = document.getElementById('confirm-clear-all-btn');
  const cancelClearAllBtn = document.getElementById('cancel-clear-all-btn');

  /* ========================================================================
     Storage Utilities
     ======================================================================== */

  function loadTasksFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      showFeedback('Could not read saved tasks from browser storage.', 'error');
      return [];
    }
  }

  function saveTasksToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      showFeedback('Unable to save changes to localStorage. Storage may be full.', 'error');
      return false;
    }
  }

  /* ========================================================================
     Date & Formatting Helpers
     ======================================================================== */

  function getTodayIsoDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getOffsetIsoDate(daysFromToday) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return 'No date';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  }

  function isTaskOverdue(task) {
    if (task.completed || !task.dueDate) return false;
    return task.dueDate < getTodayIsoDate();
  }

  function generateTaskId() {
    return 'task_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* ========================================================================
     Feedback Banner
     ======================================================================== */

  function showFeedback(message, type) {
    if (feedbackTimeoutId) {
      clearTimeout(feedbackTimeoutId);
    }

    feedbackBanner.classList.remove('hidden', 'is-success', 'is-error');
    feedbackBanner.classList.add(type === 'error' ? 'is-error' : 'is-success');
    feedbackIcon.textContent = type === 'error' ? '[!]' : '[OK]';
    feedbackText.textContent = message;

    feedbackTimeoutId = setTimeout(hideFeedback, 4500);
  }

  function hideFeedback() {
    feedbackBanner.classList.add('hidden');
  }

  /* ========================================================================
     Form Validation & Mode Management
     ======================================================================== */

  function clearFieldErrors() {
    errorTitle.textContent = '';
    errorSubject.textContent = '';
    errorDueDate.textContent = '';
    titleInput.classList.remove('has-error');
    subjectInput.classList.remove('has-error');
    dueDateInput.classList.remove('has-error');
  }

  function validateForm() {
    clearFieldErrors();
    let isValid = true;

    const titleVal = titleInput.value.trim();
    const subjectVal = subjectInput.value.trim();
    const dueDateVal = dueDateInput.value.trim();

    if (titleVal.length < 3) {
      errorTitle.textContent = 'Please enter a task title (at least 3 characters).';
      titleInput.classList.add('has-error');
      isValid = false;
    }

    if (subjectVal.length === 0) {
      errorSubject.textContent = 'Please enter a course or subject name.';
      subjectInput.classList.add('has-error');
      isValid = false;
    }

    if (!dueDateVal) {
      errorDueDate.textContent = 'Please select a due date.';
      dueDateInput.classList.add('has-error');
      isValid = false;
    }

    if (!isValid) {
      showFeedback('Please fix the highlighted form errors before saving.', 'error');
    }

    return isValid;
  }

  function updateNotesCounter() {
    notesCounter.textContent = `${notesInput.value.length} / 250`;
  }

  function resetTaskForm() {
    taskForm.reset();
    taskIdInput.value = '';
    priorityInput.value = 'medium';
    dueDateInput.value = getTodayIsoDate();
    formHeading.textContent = 'Add New Task';
    submitBtn.textContent = 'Add Task';
    cancelEditBtn.classList.add('hidden');
    clearFieldErrors();
    updateNotesCounter();
  }

  function startEditingTask(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    taskIdInput.value = task.id;
    titleInput.value = task.title;
    subjectInput.value = task.subject;
    dueDateInput.value = task.dueDate;
    priorityInput.value = task.priority;
    notesInput.value = task.notes || '';

    formHeading.textContent = 'Edit Task';
    submitBtn.textContent = 'Save Changes';
    cancelEditBtn.classList.remove('hidden');
    clearFieldErrors();
    updateNotesCounter();

    document.getElementById('task-form-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    titleInput.focus();
  }

  /* ========================================================================
     Task CRUD Operations
     ======================================================================== */

  function handleFormSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    const existingId = taskIdInput.value.trim();
    const taskPayload = {
      title: titleInput.value.trim(),
      subject: subjectInput.value.trim(),
      dueDate: dueDateInput.value,
      priority: priorityInput.value,
      notes: notesInput.value.trim(),
    };

    if (existingId) {
      const index = tasks.findIndex((item) => item.id === existingId);
      if (index !== -1) {
        tasks[index] = {
          ...tasks[index],
          ...taskPayload,
        };
        if (saveTasksToStorage()) {
          showFeedback(`Updated "${taskPayload.title}".`, 'success');
        }
      }
    } else {
      const newTask = {
        id: generateTaskId(),
        ...taskPayload,
        completed: false,
        createdAt: Date.now(),
      };
      tasks.unshift(newTask);
      if (saveTasksToStorage()) {
        showFeedback(`Added "${taskPayload.title}" to your assignment list.`, 'success');
      }
    }

    resetTaskForm();
    renderAll();
  }

  function toggleTaskStatus(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    saveTasksToStorage();
    renderAll();

    const statusLabel = task.completed ? 'completed' : 'pending';
    showFeedback(`Marked "${task.title}" as ${statusLabel}.`, 'success');
  }

  function deleteTask(taskId) {
    const target = tasks.find((item) => item.id === taskId);
    if (!target) return;

    tasks = tasks.filter((item) => item.id !== taskId);
    if (taskIdInput.value === taskId) {
      resetTaskForm();
    }
    pendingDeleteId = null;

    saveTasksToStorage();
    renderAll();
    showFeedback(`Deleted "${target.title}".`, 'success');
  }

  function clearCompletedTasks() {
    const completedCount = tasks.filter((item) => item.completed).length;
    if (completedCount === 0) return;

    tasks = tasks.filter((item) => !item.completed);
    if (taskIdInput.value && !tasks.some((item) => item.id === taskIdInput.value)) {
      resetTaskForm();
    }

    saveTasksToStorage();
    renderAll();
    showFeedback(`Cleared ${completedCount} completed task${completedCount > 1 ? 's' : ''}.`, 'success');
  }

  function loadSampleTasks() {
    const sampleData = [
      {
        id: generateTaskId(),
        title: 'Database ER Diagram & Normalization',
        subject: 'CS302',
        dueDate: getOffsetIsoDate(2),
        priority: 'high',
        notes: 'Complete 3NF tables and export PDF before lab check-in.',
        completed: false,
        createdAt: Date.now() - 4000,
      },
      {
        id: generateTaskId(),
        title: 'Linear Algebra Problem Set 4',
        subject: 'MATH204',
        dueDate: getOffsetIsoDate(4),
        priority: 'medium',
        notes: 'Focus on eigenvalues and diagonalization exercises (Q1-Q8).',
        completed: false,
        createdAt: Date.now() - 3000,
      },
      {
        id: generateTaskId(),
        title: 'Software Engineering Literature Review',
        subject: 'SE310',
        dueDate: getOffsetIsoDate(-1),
        priority: 'high',
        notes: 'Summarize two IEEE papers on agile testing practices.',
        completed: false,
        createdAt: Date.now() - 2000,
      },
      {
        id: generateTaskId(),
        title: 'HTML5 & CSS3 Responsive Lab',
        subject: 'WEB101',
        dueDate: getOffsetIsoDate(0),
        priority: 'low',
        notes: 'Verify mobile breakpoint layout and semantic landmarks.',
        completed: true,
        createdAt: Date.now() - 1000,
      },
    ];

    // Avoid duplicating sample tasks if titles already exist
    const existingTitles = new Set(tasks.map((item) => item.title.toLowerCase()));
    const freshSamples = sampleData.filter((item) => !existingTitles.has(item.title.toLowerCase()));

    if (freshSamples.length === 0) {
      showFeedback('Sample tasks are already present in your list.', 'success');
      return;
    }

    tasks = [...freshSamples, ...tasks];
    saveTasksToStorage();
    renderAll();
    showFeedback(`Loaded ${freshSamples.length} sample academic tasks.`, 'success');
  }

  function exportTasksToCsv() {
    if (tasks.length === 0) {
      showFeedback('There are no tasks to export yet.', 'error');
      return;
    }

    const headers = ['Title', 'Subject', 'Due Date', 'Priority', 'Status', 'Notes'];
    const escapeCell = (value) => `"${String(value || '').replace(/"/g, '""')}"`;

    const rows = tasks.map((task) => [
      escapeCell(task.title),
      escapeCell(task.subject),
      escapeCell(task.dueDate),
      escapeCell(task.priority),
      escapeCell(task.completed ? 'Completed' : 'Pending'),
      escapeCell(task.notes),
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = `studydesk-tasks-${getTodayIsoDate()}.csv`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);

    showFeedback('Exported your tasks to a CSV file.', 'success');
  }

  /* ========================================================================
     Filtering, Sorting & Rendering
     ======================================================================== */

  function getFilteredAndSortedTasks() {
    const query = currentSearch.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (currentFilter === 'pending' && task.completed) return false;
      if (currentFilter === 'completed' && !task.completed) return false;
      if (currentSubject !== 'all' && task.subject !== currentSubject) return false;

      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesSubject = task.subject.toLowerCase().includes(query);
        const matchesNotes = (task.notes || '').toLowerCase().includes(query);
        if (!matchesTitle && !matchesSubject && !matchesNotes) return false;
      }

      return true;
    });

    const priorityRank = { high: 3, medium: 2, low: 1 };

    filtered.sort((a, b) => {
      if (currentSort === 'due-asc') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (currentSort === 'priority-desc') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const diff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        return diff !== 0 ? diff : a.dueDate.localeCompare(b.dueDate);
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    return filtered;
  }

  function updateSummaryStats() {
    const total = tasks.length;
    const completed = tasks.filter((item) => item.completed).length;
    const pending = total - completed;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

    statTotal.textContent = String(total);
    statPending.textContent = String(pending);
    statCompleted.textContent = String(completed);
    statRate.textContent = `${rate}%`;
    progressFill.style.width = `${rate}%`;

    countAll.textContent = String(total);
    countPending.textContent = String(pending);
    countCompleted.textContent = String(completed);

    clearCompletedBtn.disabled = completed === 0;
  }

  function populateSubjectFilter() {
    const previousValue = currentSubject;
    const uniqueSubjects = Array.from(new Set(tasks.map((item) => item.subject))).sort((a, b) =>
      a.localeCompare(b)
    );

    subjectFilter.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = 'all';
    defaultOption.textContent = 'All Subjects';
    subjectFilter.appendChild(defaultOption);

    uniqueSubjects.forEach((subject) => {
      const option = document.createElement('option');
      option.value = subject;
      option.textContent = subject;
      subjectFilter.appendChild(option);
    });

    if (uniqueSubjects.includes(previousValue)) {
      subjectFilter.value = previousValue;
    } else {
      currentSubject = 'all';
      subjectFilter.value = 'all';
    }
  }

  function createSeparator() {
    const sep = document.createElement('span');
    sep.className = 'meta-separator';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '·';
    return sep;
  }

  function renderTaskRow(task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' is-completed' : '');

    // Left Side: Checkbox + Task Content
    const mainDiv = document.createElement('div');
    mainDiv.className = 'task-main';

    const checkboxLabel = document.createElement('label');
    checkboxLabel.className = 'checkbox-hit-area';
    checkboxLabel.setAttribute(
      'aria-label',
      `Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`
    );

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTaskStatus(task.id));
    checkboxLabel.appendChild(checkbox);

    const contentDiv = document.createElement('div');
    contentDiv.className = 'task-content';

    const titleEl = document.createElement('h3');
    titleEl.className = 'task-title';
    titleEl.textContent = task.title;
    contentDiv.appendChild(titleEl);

    if (task.notes) {
      const notesEl = document.createElement('p');
      notesEl.className = 'task-notes';
      notesEl.textContent = task.notes;
      contentDiv.appendChild(notesEl);
    }

    // Zero-pill unboxed metadata row
    const metaDiv = document.createElement('div');
    metaDiv.className = 'task-meta';

    const subjectSpan = document.createElement('span');
    subjectSpan.className = 'meta-subject';
    subjectSpan.textContent = task.subject;
    metaDiv.appendChild(subjectSpan);

    metaDiv.appendChild(createSeparator());

    const dueSpan = document.createElement('span');
    dueSpan.textContent = `Due ${formatDisplayDate(task.dueDate)}`;
    metaDiv.appendChild(dueSpan);

    metaDiv.appendChild(createSeparator());

    const prioritySpan = document.createElement('span');
    const priorityLabelMap = { high: 'High', medium: 'Medium', low: 'Low' };
    prioritySpan.className = `meta-priority-${task.priority}`;
    prioritySpan.textContent = `Priority: ${priorityLabelMap[task.priority] || 'Medium'}`;
    metaDiv.appendChild(prioritySpan);

    if (task.completed) {
      metaDiv.appendChild(createSeparator());
      const statusSpan = document.createElement('span');
      statusSpan.className = 'meta-status-completed';
      statusSpan.textContent = 'Completed';
      metaDiv.appendChild(statusSpan);
    } else if (isTaskOverdue(task)) {
      metaDiv.appendChild(createSeparator());
      const overdueSpan = document.createElement('span');
      overdueSpan.className = 'meta-status-overdue';
      overdueSpan.textContent = 'Overdue';
      metaDiv.appendChild(overdueSpan);
    }

    contentDiv.appendChild(metaDiv);
    mainDiv.appendChild(checkboxLabel);
    mainDiv.appendChild(contentDiv);

    // Right Side: Edit & Delete (with inline confirmation)
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task-actions';

    if (pendingDeleteId === task.id) {
      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'btn-danger-inline';
      confirmBtn.textContent = 'Confirm Delete';
      confirmBtn.addEventListener('click', () => deleteTask(task.id));

      const cancelDelBtn = document.createElement('button');
      cancelDelBtn.type = 'button';
      cancelDelBtn.className = 'action-btn';
      cancelDelBtn.textContent = 'Cancel';
      cancelDelBtn.addEventListener('click', () => {
        pendingDeleteId = null;
        renderTaskList();
      });

      actionsDiv.appendChild(confirmBtn);
      actionsDiv.appendChild(cancelDelBtn);
    } else {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'action-btn';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit "${task.title}"`);
      editBtn.addEventListener('click', () => startEditingTask(task.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'action-btn action-btn-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', `Delete "${task.title}"`);
      deleteBtn.addEventListener('click', () => {
        pendingDeleteId = task.id;
        renderTaskList();
      });

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);
    }

    li.appendChild(mainDiv);
    li.appendChild(actionsDiv);
    return li;
  }

  function renderTaskList() {
    const visibleTasks = getFilteredAndSortedTasks();
    taskListEl.innerHTML = '';

    listSubtitle.textContent =
      visibleTasks.length === 1
        ? 'Showing 1 task'
        : `Showing ${visibleTasks.length} tasks`;

    if (tasks.length === 0) {
      emptyInitialEl.classList.remove('hidden');
      emptyFilteredEl.classList.add('hidden');
      return;
    }

    emptyInitialEl.classList.add('hidden');

    if (visibleTasks.length === 0) {
      emptyFilteredEl.classList.remove('hidden');
      return;
    }

    emptyFilteredEl.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    visibleTasks.forEach((task) => {
      fragment.appendChild(renderTaskRow(task));
    });
    taskListEl.appendChild(fragment);
  }

  function renderAll() {
    updateSummaryStats();
    populateSubjectFilter();
    renderTaskList();
  }

  function resetAllFilters() {
    currentFilter = 'all';
    currentSubject = 'all';
    currentSearch = '';
    searchInput.value = '';
    subjectFilter.value = 'all';

    filterTabs.forEach((tab) => {
      const isAll = tab.dataset.filter === 'all';
      tab.classList.toggle('active', isAll);
      tab.setAttribute('aria-selected', isAll ? 'true' : 'false');
    });

    renderTaskList();
  }

  /* ========================================================================
     Event Listeners & Initialization
     ======================================================================== */

  function bindEvents() {
    taskForm.addEventListener('submit', handleFormSubmit);
    notesInput.addEventListener('input', updateNotesCounter);

    cancelEditBtn.addEventListener('click', () => {
      resetTaskForm();
      showFeedback('Edit cancelled.', 'success');
    });

    resetFormBtn.addEventListener('click', () => {
      resetTaskForm();
      titleInput.focus();
    });

    quickAddBtn.addEventListener('click', () => {
      document.getElementById('task-form-section').scrollIntoView({ behavior: 'smooth' });
      titleInput.focus();
    });

    emptyCreateBtn.addEventListener('click', () => {
      document.getElementById('task-form-section').scrollIntoView({ behavior: 'smooth' });
      titleInput.focus();
    });

    feedbackClose.addEventListener('click', hideFeedback);

    searchInput.addEventListener('input', (event) => {
      currentSearch = event.target.value;
      renderTaskList();
    });

    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        currentFilter = tab.dataset.filter || 'all';
        filterTabs.forEach((btn) => {
          const active = btn === tab;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderTaskList();
      });
    });

    subjectFilter.addEventListener('change', (event) => {
      currentSubject = event.target.value;
      renderTaskList();
    });

    sortSelect.addEventListener('change', (event) => {
      currentSort = event.target.value;
      renderTaskList();
    });

    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    loadSampleBtn.addEventListener('click', loadSampleTasks);
    emptySampleBtn.addEventListener('click', loadSampleTasks);
    exportCsvBtn.addEventListener('click', exportTasksToCsv);
    resetFiltersBtn.addEventListener('click', resetAllFilters);

    /* Footer Clear All Data inline confirmation */
    clearAllBtn.addEventListener('click', () => {
      if (tasks.length === 0) {
        showFeedback('Your task list is already empty.', 'error');
        return;
      }
      clearAllBtn.classList.add('hidden');
      clearAllConfirm.classList.remove('hidden');
    });

    cancelClearAllBtn.addEventListener('click', () => {
      clearAllConfirm.classList.add('hidden');
      clearAllBtn.classList.remove('hidden');
    });

    confirmClearAllBtn.addEventListener('click', () => {
      tasks = [];
      pendingDeleteId = null;
      resetTaskForm();
      saveTasksToStorage();
      renderAll();
      clearAllConfirm.classList.add('hidden');
      clearAllBtn.classList.remove('hidden');
      showFeedback('All tasks have been removed from local storage.', 'success');
    });

    /* Clear individual field errors as user types */
    titleInput.addEventListener('input', () => {
      if (titleInput.value.trim().length >= 3) {
        errorTitle.textContent = '';
        titleInput.classList.remove('has-error');
      }
    });

    subjectInput.addEventListener('input', () => {
      if (subjectInput.value.trim().length > 0) {
        errorSubject.textContent = '';
        subjectInput.classList.remove('has-error');
      }
    });

    dueDateInput.addEventListener('change', () => {
      if (dueDateInput.value) {
        errorDueDate.textContent = '';
        dueDateInput.classList.remove('has-error');
      }
    });
  }

  function init() {
    dueDateInput.value = getTodayIsoDate();
    updateNotesCounter();
    tasks = loadTasksFromStorage();
    bindEvents();
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
