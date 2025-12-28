const el = (s) => document.querySelector(s);

const listEl = el("#list");
const inputEl = el("#taskInput");
const addBtn = el("#addBtn");

const deadlineBtn = el("#deadlineBtn");
const deadlineChipBtn = el("#deadlineChipBtn");
const deadlineChipText = el("#deadlineChipText");
const clearDeadlineBtn = el("#clearDeadline");
const deadlineDisplay = el("#deadlineDisplay");
const deadlineDisplayText = el("#deadlineDisplayText");

const cntAll = el("#cntAll");
const cntActive = el("#cntActive");
const cntCompleted = el("#cntCompleted");

const dp = el("#dp");
const dpTitle = el("#dpTitle");
const dpGrid = el("#dpGrid");
const dpPrev = el("#dpPrev");
const dpNext = el("#dpNext");

let tasks = [];
let filter = "all";
let pendingISO = null;

let viewYear, viewMonth;
let anchorRect = null;

init();

async function init(){
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      document.querySelectorAll(".tab").forEach(b => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      render();
    });
  });

  addBtn.addEventListener("click", addTaskFromInput);
  inputEl.addEventListener("keydown", (e) => { if(e.key === "Enter") addTaskFromInput(); });

  deadlineBtn.addEventListener("click", (e) => openDP(e.currentTarget, pendingISO));
  deadlineChipBtn.addEventListener("click", (e) => openDP(e.currentTarget, pendingISO));
  clearDeadlineBtn.addEventListener("click", clearPendingDeadline);

  syncDeadlineSlot();

  document.addEventListener("mousedown", (e) => {
    if (dp.classList.contains("hidden")) return;
    const clickedInside = dp.contains(e.target);
    const clickedAnchor = e.target === deadlineBtn || e.target === deadlineChipBtn || deadlineBtn.contains(e.target) || deadlineChipBtn.contains(e.target);
    if (!clickedInside && !clickedAnchor) closeDP();
  });

  dpPrev.addEventListener("click", () => shiftMonth(-1));
  dpNext.addEventListener("click", () => shiftMonth(+1));

  await loadTasksFromServer();
  render();
}

async function loadTasksFromServer(){
  try {
    const response = await fetch('/api/tasks');
    if (response.ok) {
      tasks = await response.json();
      tasks.forEach(t => {
        t._editing = false;
        t._editDeadlineISO = null;
      });
    }
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

async function addTaskFromInput(){
  const title = inputEl.value.trim();
  if(!title) return;

  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: title,
        completed: false,
        deadlineISO: pendingISO
      })
    });

    if (response.ok) {
      const newTask = await response.json();
      newTask._editing = false;
      newTask._editDeadlineISO = null;
      tasks.unshift(newTask);

      inputEl.value = "";
      pendingISO = null;
      syncDeadlineSlot();
      render();
    }
  } catch (error) {
    console.error('Error adding task:', error);
  }
}

function render(){
  cntAll.textContent = tasks.length;
  cntActive.textContent = tasks.filter(t => !t.completed).length;
  cntCompleted.textContent = tasks.filter(t => t.completed).length;

  const view = tasks.filter(t => {
    if(filter === "active") return !t.completed;
    if(filter === "completed") return t.completed;
    return true;
  });

  listEl.innerHTML = "";
  if(view.length === 0){
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.innerHTML = `<div style="font-size:14px;margin-bottom:6px;">No tasks to display</div>
                       <div style="font-size:13px;color:#9a9a9a;">Add a task to get started!</div>`;
    listEl.appendChild(empty);
    return;
  }

  view.forEach(t => listEl.appendChild(renderItem(t)));
}

function renderItem(task){
  const item = document.createElement("div");
  item.className = "item";

  const chk = document.createElement("div");
  chk.className = "chk";
  chk.dataset.on = task.completed ? "true" : "false";
  chk.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
  `;
  chk.addEventListener("click", () => toggleComplete(task.id));

  item.appendChild(chk);

  if(task._editing){
    const wrap = document.createElement("div");
    wrap.className = "content edit-wrap";

    const row = document.createElement("div");
    row.className = "edit-row";

    const inp = document.createElement("input");
    inp.className = "edit-input";
    inp.value = task.title;

    const saveBtn = actionBtn("check", () => saveEdit(task.id, inp.value), { gold:true });
    const cancelBtn = actionBtn("x", () => cancelEdit(task.id), { });

    row.appendChild(inp);
    row.appendChild(saveBtn);
    row.appendChild(cancelBtn);

    const tools = document.createElement("div");
    tools.className = "edit-tools";

    const chip = document.createElement("button");
    chip.className = "edit-chip";
    chip.type = "button";
    chip.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <path d="M8 2v4M16 2v4M3 10h18"/>
      </svg>
      <span>${task._editDeadlineISO ? fmtDate(task._editDeadlineISO) : "Deadline"}</span>
    `;
    chip.addEventListener("click", (e) => openDP(chip, task._editDeadlineISO, { taskId: task.id }));

    const x = document.createElement("button");
    x.className = "edit-x";
    x.type = "button";
    x.textContent = "×";
    x.title = "Clear deadline";
    x.addEventListener("click", () => {
      task._editDeadlineISO = null;
      render();
    });

    tools.appendChild(chip);
    tools.appendChild(x);

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `Created: ${fmtDateTime(task.createdAt)}`;

    wrap.appendChild(row);
    wrap.appendChild(tools);
    wrap.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.appendChild(actionBtn("trash", () => removeTask(task.id), { red:true }));

    item.appendChild(wrap);
    item.appendChild(actions);

    setTimeout(() => inp.focus(), 0);
    inp.addEventListener("keydown", (e) => {
      if(e.key === "Enter") saveEdit(task.id, inp.value);
      if(e.key === "Escape") cancelEdit(task.id);
    });

    return item;
  }

  const content = document.createElement("div");
  content.className = "content";

  const title = document.createElement("div");
  title.className = "title" + (task.completed ? " completed" : "");
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "meta";

  const created = document.createElement("span");
  created.textContent = `Created: ${fmtDateTime(task.createdAt)}`;
  meta.appendChild(created);

  if(task.deadlineISO){
    const cal = document.createElement("span");
    cal.className = "cal-ico";
    cal.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <path d="M8 2v4M16 2v4M3 10h18"/>
      </svg>
      <span>${fmtDate(task.deadlineISO)}</span>
    `;
    meta.appendChild(cal);
  }

  if(task.completed){
    const b = document.createElement("span");
    b.className = "badge completed";
    b.textContent = "Completed";
    meta.appendChild(b);
  }

  content.appendChild(title);
  content.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(actionBtn("edit", () => enterEditMode(task.id)));
  actions.appendChild(actionBtn("trash", () => removeTask(task.id), { red:true }));

  item.appendChild(content);
  item.appendChild(actions);
  return item;
}

function enterEditMode(id){
  tasks.forEach(t => t._editing = false);
  const t = tasks.find(x => x.id === id);
  if(!t) return;
  t._editing = true;
  t._editDeadlineISO = t.deadlineISO;
  render();
}

function cancelEdit(id){
  const t = tasks.find(x => x.id === id);
  if(!t) return;
  t._editing = false;
  t._editDeadlineISO = null;
  render();
}

async function saveEdit(id, newTitle){
  const t = tasks.find(x => x.id === id);
  if(!t) return;
  const title = String(newTitle || "").trim();
  if(!title) return;

  try {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: title,
        completed: t.completed,
        deadlineISO: t._editDeadlineISO || null
      })
    });

    if (response.ok) {
      const updatedTask = await response.json();
      Object.assign(t, updatedTask);
      t._editing = false;
      t._editDeadlineISO = null;
      render();
    }
  } catch (error) {
    console.error('Error updating task:', error);
  }
}

async function toggleComplete(id){
  const t = tasks.find(x => x.id === id);
  if(!t) return;

  try {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: t.title,
        completed: !t.completed,
        deadlineISO: t.deadlineISO
      })
    });

    if (response.ok) {
      const updatedTask = await response.json();
      Object.assign(t, updatedTask);
      render();
    }
  } catch (error) {
    console.error('Error toggling task:', error);
  }
}

async function removeTask(id){
  try {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      tasks = tasks.filter(x => x.id !== id);
      render();
    }
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

function syncDeadlineSlot(){
  if(!pendingISO){
    deadlineBtn.classList.remove("hidden");
    deadlineChipBtn.classList.add("hidden");
    clearDeadlineBtn.classList.add("hidden");
    deadlineDisplay.classList.add("hidden");
    return;
  }
  deadlineBtn.classList.add("hidden");
  deadlineChipBtn.classList.remove("hidden");
  clearDeadlineBtn.classList.remove("hidden");
  deadlineDisplay.classList.remove("hidden");
  
  deadlineChipText.textContent = shortDate(pendingISO);
  deadlineDisplayText.textContent = `Deadline: ${fullDate(pendingISO)}`;
}

function clearPendingDeadline(){
  pendingISO = null;
  syncDeadlineSlot();
}

function openDP(anchorEl, selectedISO, ctx = null){
  anchorRect = anchorEl.getBoundingClientRect();

  const base = selectedISO ? new Date(selectedISO + "T00:00:00") : new Date();
  viewYear = base.getFullYear();
  viewMonth = base.getMonth();

  dp.dataset.ctx = ctx?.taskId ? `task:${ctx.taskId}` : "new";
  dp.dataset.selected = selectedISO || "";

  renderDP();
  positionDP();
  dp.classList.remove("hidden");
}

function closeDP(){
  dp.classList.add("hidden");
}

function positionDP(){
  const pad = 10;
  const w = 260;
  const left = Math.min(window.innerWidth - w - pad, Math.max(pad, anchorRect.left));
  const top = Math.min(window.innerHeight - 280 - pad, anchorRect.bottom + 10);
  dp.style.left = `${left}px`;
  dp.style.top = `${top}px`;
}

function shiftMonth(dir){
  viewMonth += dir;
  if(viewMonth < 0){ viewMonth = 11; viewYear--; }
  if(viewMonth > 11){ viewMonth = 0; viewYear++; }
  renderDP();
}

function renderDP(){
  dpTitle.textContent = `${monthName(viewMonth)} ${viewYear}`;
  dpGrid.innerHTML = "";

  const first = new Date(viewYear, viewMonth, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for(let i=0;i<startDow;i++){
    const b = document.createElement("button");
    b.className = "dp-day muted";
    b.type = "button";
    b.textContent = "";
    b.disabled = true;
    dpGrid.appendChild(b);
  }

  const selected = dp.dataset.selected || "";
  
  for(let day=1; day<=daysInMonth; day++){
    const iso = toISO(viewYear, viewMonth, day);
    const btn = document.createElement("button");
    btn.className = "dp-day" + (iso === selected ? " sel" : "");
    btn.type = "button";
    btn.textContent = String(day);

    btn.addEventListener("click", () => {
      const ctx = dp.dataset.ctx;

      if(ctx.startsWith("task:")){
        const id = ctx.split(":")[1];
        const t = tasks.find(x => x.id == id);
        if(t){
          t._editDeadlineISO = iso;
          render();
        }
      }else{
        pendingISO = iso;
        syncDeadlineSlot();
      }

      closeDP();
    });

    dpGrid.appendChild(btn);
  }
}

function actionBtn(type, onClick, opt={}){
  const b = document.createElement("button");
  b.className = "action" + (opt.red ? " red" : "") + (opt.gold ? " gold" : "");
  b.type = "button";
  b.innerHTML = iconSvg(type);
  b.addEventListener("click", onClick);
  return b;
}

function iconSvg(type){
  if(type === "trash") return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>`;
  if(type === "edit") return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  if(type === "check") return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
  if(type === "x") return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  return "";
}

function fmtDate(iso){
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
}
function shortDate(iso){
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month:"short", day:"numeric" });
}
function fullDate(iso){
  const d = new Date(iso + "T00:00:00");
  const day = d.getDate();
  const suffix = day === 1 || day === 21 || day === 31 ? "st" : day === 2 || day === 22 ? "nd" : day === 3 || day === 23 ? "rd" : "th";
  return d.toLocaleDateString("en-US", { month:"long", day:"numeric", year:"numeric" }).replace(/\d+/, day + suffix);
}
function fmtDateTime(ms){
  const d = new Date(ms);
  return d.toLocaleString("en-US", { month:"short", day:"numeric", year:"numeric", hour:"2-digit", minute:"2-digit" });
}
function monthName(m){
  return new Date(2020, m, 1).toLocaleDateString("en-US", { month:"long" });
}
function toISO(y, m, d){
  const mm = String(m+1).padStart(2,"0");
  const dd = String(d).padStart(2,"0");
  return `${y}-${mm}-${dd}`;
}

window.addEventListener("resize", () => {
  if (!dp.classList.contains("hidden") && anchorRect) positionDP();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dp.classList.contains("hidden")) closeDP();
});