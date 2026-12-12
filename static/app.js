let tasks = [];
let activeFilter = "all";

const taskGrid = document.getElementById("taskGrid");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const modalTitle = document.getElementById("modalTitle");

const badgeStyle = {
  low: "bg-emerald-100 text-emerald-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-rose-100 text-rose-700",
};

function openModal(task = null) {
  modalTitle.textContent = task ? "Edit Task" : "New Task";
  document.getElementById("taskId").value = task ? task.id : "";
  document.getElementById("taskTitle").value = task ? task.title : "";
  document.getElementById("taskDesc").value = task ? task.description : "";
  document.getElementById("taskStatus").value = task ? task.status : "todo";
  document.getElementById("taskPriority").value = task
    ? task.priority
    : "medium";
  document.getElementById("taskDue").value = task ? task.due_date : "";
  taskModal.classList.remove("hidden");
  taskModal.classList.add("flex");
}

function closeModal() {
  taskModal.classList.add("hidden");
  taskModal.classList.remove("flex");
}

document
  .getElementById("openModalBtn")
  .addEventListener("click", () => openModal());
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
document.getElementById("cancelBtn").addEventListener("click", closeModal);

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.className =
        "filter-btn px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700";
    });
    btn.className =
      "filter-btn px-3 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white";
    renderTasks();
  });
});

function renderTasks() {
  const visible =
    activeFilter === "all"
      ? tasks
      : tasks.filter((t) => t.status === activeFilter);
  if (!visible.length) {
    taskGrid.innerHTML = `<div class="col-span-full bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-slate-500 text-sm">No tasks found.</div>`;
    return;
  }

  taskGrid.innerHTML = visible
    .map(
      (t) => `
      <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-slate-800 ${t.status === "completed" ? "line-through text-slate-400" : ""}">${escapeHtml(t.title)}</h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full capitalize ${badgeStyle[t.priority] || badgeStyle.medium}">${t.priority}</span>
          </div>
          ${t.description ? `<p class="text-sm text-slate-600 mt-1.5">${escapeHtml(t.description)}</p>` : ""}
          ${t.due_date ? `<p class="text-xs text-slate-400 mt-2">Due: ${escapeHtml(t.due_date)}</p>` : ""}
        </div>
        <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <select onchange="quickStatus(${t.id}, this.value)" class="text-xs border border-slate-300 rounded-lg px-2 py-1">
            <option value="todo" ${t.status === "todo" ? "selected" : ""}>To Do</option>
            <option value="in-progress" ${t.status === "in-progress" ? "selected" : ""}>In Progress</option>
            <option value="completed" ${t.status === "completed" ? "selected" : ""}>Completed</option>
          </select>
          <div class="flex gap-2">
            <button onclick='openModal(${JSON.stringify(t)})' class="text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200">Edit</button>
            <button onclick="removeTask(${t.id})" class="text-xs px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600">Delete</button>
          </div>
        </div>
      </div>`,
    )
    .join("");
}

function escapeHtml(str) {
  return String(str).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}

async function loadTasks() {
  const res = await fetch("/api/tasks");
  if (res.ok) {
    tasks = await res.json();
    renderTasks();
  }
}

taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("taskId").value;
  const payload = {
    title: document.getElementById("taskTitle").value,
    description: document.getElementById("taskDesc").value,
    status: document.getElementById("taskStatus").value,
    priority: document.getElementById("taskPriority").value,
    due_date: document.getElementById("taskDue").value,
  };

  const url = id ? `/api/tasks/${id}` : "/api/tasks";
  const method = id ? "PUT" : "POST";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    closeModal();
    await loadTasks();
  }
});

async function quickStatus(id, status) {
  await fetch(`/api/tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  await loadTasks();
}

async function removeTask(id) {
  await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  await loadTasks();
}

const socket = io();
socket.on("connect", () => socket.emit("join", {}));
socket.on("task_created", loadTasks);
socket.on("task_updated", loadTasks);
socket.on("task_deleted", loadTasks);

loadTasks();
