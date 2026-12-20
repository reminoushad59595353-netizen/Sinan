
const STORAGE_KEY = "lifeos-data-v1";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const todayKey = () => new Date().toISOString().slice(0, 10);

const defaultData = () => ({
  tasks: [
    {
      id: crypto.randomUUID(),
      title: "Plan the week ahead",
      priority: "high",
      done: false
    },
    {
      id: crypto.randomUUID(),
      title: "Read for 20 minutes",
      priority: "normal",
      done: false
    }
  ],
  habits: [
    {
      id: crypto.randomUUID(),
      name: "Drink enough water",
      checks: {}
    },
    {
      id: crypto.randomUUID(),
      name: "Read something",
      checks: {}
    }
  ],
  notes: "",
  theme: "dark"
});

function loadData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    if (
      saved &&
      Array.isArray(saved.tasks) &&
      Array.isArray(saved.habits)
    ) {
      return { ...defaultData(), ...saved };
    }
  } catch (error) {
    console.warn("Could not load saved data", error);
  }

  return defaultData();
}

let data = loadData();
let activeFilter = "all";
let toastTimer;

function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );

  render();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function notify(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(date);
}

function taskMarkup(task) {
  return `
    <div class="task-item">
      <input
        class="task-check"
        type="checkbox"
        data-task-toggle="${task.id}"
        ${task.done ? "checked" : ""}
      >

      <span class="task-name ${task.done ? "done" : ""}">
        ${escapeHTML(task.title)}
      </span>

      <span class="priority ${task.priority}">
        ${task.priority}
      </span>

      <button
        class="delete-task"
        data-task-delete="${task.id}"
      >×</button>
    </div>
  `;
}

function habitMarkup(habit, compact = false) {
  const checked = Boolean(
    habit.checks?.[todayKey()]
  );

  if (compact) {
    return `
      <button
        class="habit-chip ${checked ? "checked" : ""}"
        data-habit-toggle="${habit.id}"
      >
        ${escapeHTML(habit.name)}
      </button>
    `;
  }

  return `
    <div class="habit-line">
      <div>
        <strong>${escapeHTML(habit.name)}</strong>
      </div>

      <button
        class="habit-toggle ${checked ? "checked" : ""}"
        data-habit-toggle="${habit.id}"
      >
        ${checked ? "✓ Done" : "Mark done"}
      </button>

      <button
        class="habit-remove"
        data-habit-delete="${habit.id}"
      >×</button>
    </div>
  `;
}

function render() {
  const completed = data.tasks.filter(
    task => task.done
  ).length;

  const pending = data.tasks.length - completed;

  const habitsDone = data.habits.filter(
    habit => habit.checks?.[todayKey()]
  ).length;

  $("#completedStat").textContent = completed;
  $("#pendingStat").textContent = pending;
  $("#habitsStat").textContent = habitsDone;

  $("#overviewTasks").innerHTML =
    data.tasks.slice(0, 4).map(taskMarkup).join("") ||
    `<div class="empty-state">No tasks yet.</div>`;

  $("#allTasks").innerHTML =
    data.tasks
      .filter(task =>
        activeFilter === "all" ||
        (activeFilter === "active" && !task.done) ||
        (activeFilter === "done" && task.done)
      )
      .map(taskMarkup)
      .join("") ||
    `<div class="empty-state">No tasks here.</div>`;

  $("#taskSummary").textContent =
    `${pending} remaining · ${completed} completed`;

  $("#overviewHabits").innerHTML =
    data.habits
      .slice(0, 5)
      .map(habit => habitMarkup(habit, true))
      .join("");

  $("#allHabits").innerHTML =
    data.habits.map(habitMarkup).join("") ||
    `<div class="empty-state">No habits yet.</div>`;

  $("#notesArea").value = data.notes || "";

  $("#charCount").textContent =
    `${(data.notes || "").length} characters`;

  $("#habitDate").textContent =
    formatDate(new Date());

  $$(".filter-tab").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.filter === activeFilter
    );
  });
}

function showView(view) {
  const names = [
    "overview",
    "tasks",
    "habits",
    "notes"
  ];

  names.forEach(name => {
    $(`#${name}View`).classList.toggle(
      "hidden",
      name !== view
    );
  });

  $$(".nav-link").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.view === view
    );
  });

  $("#breadcrumbCurrent").textContent =
    view[0].toUpperCase() + view.slice(1);

  $("#sidebar").classList.remove("open");
}

function openTaskDialog() {
  $("#taskDialog").showModal();
  $("#taskInput").focus();
}

function openHabitDialog() {
  $("#habitDialog").showModal();
  $("#habitInput").focus();
}

// Initialize application

$("#todayChip").textContent =
  formatDate(new Date());

const hour = new Date().getHours();

$("#greeting").innerHTML =
  `${hour < 12 ? "Good morning." :
    hour < 18 ? "Good afternoon." :
    "Good evening."}
    <span>Make it count.</span>`;

document.body.classList.toggle(
  "light",
  data.theme === "light"
);

render();

// Navigation

$$(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    showView(link.dataset.view);
  });
});

$$("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    showView(button.dataset.goto);
  });
});

// Dialog controls

$("#quickAddButton").addEventListener(
  "click",
  openTaskDialog
);

$("#inlineAdd").addEventListener(
  "click",
  openTaskDialog
);

$("#tasksAddButton").addEventListener(
  "click",
  openTaskDialog
);

$("#addHabitButton").addEventListener(
  "click",
  openHabitDialog
);

$("#closeTaskDialog").addEventListener(
  "click",
  () => $("#taskDialog").close()
);

$("#closeHabitDialog").addEventListener(
  "click",
  () => $("#habitDialog").close()
);

// Mobile menu

$("#mobileMenu").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});

// Theme switch

$("#themeToggle").addEventListener("click", () => {
  data.theme =
    data.theme === "dark" ? "light" : "dark";

  document.body.classList.toggle(
    "light",
    data.theme === "light"
  );

  saveData();
});

// Add task

$("#taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("#taskInput").value.trim();

  if (!title) return;

  data.tasks.unshift({
    id: crypto.randomUUID(),
    title,
    priority: $("#taskPriority").value,
    done: false
  });

  $("#taskForm").reset();
  $("#taskDialog").close();

  saveData();
  notify("Task added!");
});

// Add habit

$("#habitForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("#habitInput").value.trim();

  if (!name) return;

  data.habits.push({
    id: crypto.randomUUID(),
    name,
    checks: {}
  });

  $("#habitForm").reset();
  $("#habitDialog").close();

  saveData();
  notify("Habit added!");
});

// Notes autosave

$("#notesArea").addEventListener("input", event => {
  data.notes = event.target.value;

  $("#charCount").textContent =
    `${data.notes.length} characters`;

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
});

// Task and habit actions

document.addEventListener("click", event => {
  const toggleTask =
    event.target.closest("[data-task-toggle]");

  const deleteTask =
    event.target.closest("[data-task-delete]");

  const toggleHabit =
    event.target.closest("[data-habit-toggle]");

  const deleteHabit =
    event.target.closest("[data-habit-delete]");

  if (toggleTask) {
    const task = data.tasks.find(
      item => item.id === toggleTask.dataset.taskToggle
    );

    if (task) {
      task.done = toggleTask.checked;
      saveData();
    }
  }

  if (deleteTask) {
    data.tasks = data.tasks.filter(
      item => item.id !== deleteTask.dataset.taskDelete
    );

    saveData();
    notify("Task removed.");
  }

  if (toggleHabit) {
    const habit = data.habits.find(
      item => item.id === toggleHabit.dataset.habitToggle
    );

    if (habit) {
      habit.checks ||= {};

      if (habit.checks[todayKey()]) {
        delete habit.checks[todayKey()];
      } else {
        habit.checks[todayKey()] = true;
      }

      saveData();
    }
  }

  if (deleteHabit) {
    data.habits = data.habits.filter(
      item => item.id !== deleteHabit.dataset.habitDelete
    );

    saveData();
    notify("Habit removed.");
  }
});

// Task filters

$$(".filter-tab").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    render();
  });
});
