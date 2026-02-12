// ═════════════════════════════════════════════════════════
//  My Tasks — script.js
//
//  Auth  : Google Identity Services
//  Data  : Supabase (tasks stored in the cloud per user)
//
//  IMPORTANT: Open via VS Code Live Server (http://),
//  NOT as a file:// URL.
// ═════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════
//  SECTION A — GOOGLE SIGN-IN
// ══════════════════════════════════════════════════════════

// ── A1. Grab login/app section elements ───────────────────
const loginSection = document.getElementById("login-section");
const appSection   = document.getElementById("app-section");
const userInfoDiv  = document.getElementById("user-info");

// ── A2. handleCredentialResponse ─────────────────────────
// Called automatically by Google after the user signs in.
// "async" lets us use "await" to wait for Supabase to respond.
//
// Must be a named function declaration (not const) so Google
// can find it by name in the global scope.
async function handleCredentialResponse(response) {
  // Decode Google's JWT token to get the user's profile
  const data    = parseJwt(response.credential);
  const name    = data.name;
  const email   = data.email;
  const picture = data.picture;

  // Save email globally — other functions need it to filter tasks
  currentUserEmail = email;

  // ── Build the user info bar ──
  const bar = document.createElement("div");
  bar.className = "user-bar";

  const img = document.createElement("img");
  img.className = "user-avatar";
  img.src = picture;
  img.alt = "Profile photo";

  const details = document.createElement("div");
  details.className = "user-details";

  const nameSpan = document.createElement("span");
  nameSpan.className   = "user-name";
  nameSpan.textContent = name;

  const emailSpan = document.createElement("span");
  emailSpan.className   = "user-email";
  emailSpan.textContent = email;

  details.appendChild(nameSpan);
  details.appendChild(emailSpan);

  const signOutBtn = document.createElement("button");
  signOutBtn.className   = "sign-out-btn";
  signOutBtn.textContent = "Sign out";
  signOutBtn.addEventListener("click", signOut);

  bar.appendChild(img);
  bar.appendChild(details);
  bar.appendChild(signOutBtn);

  userInfoDiv.innerHTML = "";
  userInfoDiv.appendChild(bar);

  // Swap sections: hide login, show the task app
  loginSection.style.display = "none";
  appSection.style.display   = "block";

  // Load this user's tasks from Supabase
  await loadTasks();

  console.log("Signed in as:", name, "(" + email + ")");
}

// ── A3. signOut ───────────────────────────────────────────
function signOut() {
  // Stop Google from auto-signing in on the next page load
  google.accounts.id.disableAutoSelect();

  // Clear local state
  currentUserEmail = null;
  tasks = [];
  taskList.innerHTML = "";
  updateEmptyMessage();

  // Swap sections back
  appSection.style.display   = "none";
  loginSection.style.display = "flex";
  userInfoDiv.innerHTML      = "";

  console.log("User signed out.");
}

// ── A4. parseJwt — decodes Google's JWT token ─────────────
// A JWT has three parts separated by dots: header.payload.signature
// We decode only the payload (middle part) to get user info.
function parseJwt(token) {
  const base64Url = token.split(".")[1];
  const base64    = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      })
      .join("")
  );
  return JSON.parse(jsonPayload);
}

// ── A5. Safety check — warns if GIS failed to load ────────
window.addEventListener("load", function () {
  if (typeof google === "undefined" || typeof google.accounts === "undefined") {
    console.error(
      "⚠️  Google Identity Services did not load.\n" +
      "Open via Live Server (http://), not file://"
    );
  }
});


// ══════════════════════════════════════════════════════════
//  SECTION B — TASK MANAGER (Supabase)
// ══════════════════════════════════════════════════════════

// ── B1. Grab task DOM elements ────────────────────────────
const taskInput    = document.getElementById("task-input");
const addBtn       = document.getElementById("add-btn");
const taskList     = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");

// ── B2. App state ─────────────────────────────────────────
// Email of the signed-in user — set in handleCredentialResponse
let currentUserEmail = null;

// Local copy of the task list (kept in sync with Supabase)
let tasks = [];

// ── B3. loadTasks — fetch this user's tasks from Supabase ─
// "async/await" lets us wait for the network request to finish
// before rendering. Without it the task list would render empty.
async function loadTasks() {
  // Show a temporary loading message
  taskList.innerHTML =
    '<li class="loading-msg">Loading tasks…</li>';

  // Ask Supabase: SELECT * FROM tasks WHERE user_email = ? ORDER BY created_at
  const { data, error } = await db
    .from("tasks")
    .select("*")
    .eq("user_email", currentUserEmail)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error loading tasks:", error.message);
    taskList.innerHTML = "";
    return;
  }

  // Store locally and render each task
  tasks = data;
  taskList.innerHTML = "";
  tasks.forEach(renderTask);
  updateEmptyMessage();
}

// ── B4. addTask — insert a new task into Supabase ─────────
async function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }

  // Disable the button while the request is in-flight
  // so the user can't accidentally submit twice
  addBtn.disabled = true;

  // INSERT INTO tasks (user_email, text, completed) VALUES (...)
  // .select().single() returns the newly created row (with its ID)
  const { data, error } = await db
    .from("tasks")
    .insert({ user_email: currentUserEmail, text: text, completed: false })
    .select()
    .single();

  addBtn.disabled = false;

  if (error) {
    console.error("Error adding task:", error.message);
    return;
  }

  // Add to local array and render the new row
  tasks.push(data);
  renderTask(data);
  updateEmptyMessage();

  taskInput.value = "";
  taskInput.focus();
}

// ── B5. renderTask — builds one <li> and adds it to the list
// The task object comes from Supabase and has these fields:
//   id, user_email, text, completed, created_at
function renderTask(task) {
  const li = document.createElement("li");
  li.classList.add("task-item");
  li.dataset.id = task.id;

  if (task.completed) li.classList.add("completed");

  // Checkbox: marks task done/undone
  const checkbox = document.createElement("input");
  checkbox.type    = "checkbox";
  checkbox.checked = task.completed;
  // Pass the checkbox element so we can revert it if the save fails
  checkbox.addEventListener("change", () => toggleComplete(task.id, li, checkbox));

  // Task text
  const span = document.createElement("span");
  span.classList.add("task-text");
  span.textContent = task.text;

  // Delete button
  const deleteBtn = document.createElement("button");
  deleteBtn.classList.add("delete-btn");
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteTask(task.id, li));

  li.appendChild(checkbox);
  li.appendChild(span);
  li.appendChild(deleteBtn);
  taskList.appendChild(li);
}

// ── B6. toggleComplete — UPDATE completed in Supabase ─────
async function toggleComplete(id, li, checkbox) {
  const task        = tasks.find((t) => t.id === id);
  const newCompleted = !task.completed;

  // UPDATE tasks SET completed = ? WHERE id = ?
  const { error } = await db
    .from("tasks")
    .update({ completed: newCompleted })
    .eq("id", id);

  if (error) {
    console.error("Error updating task:", error.message);
    // Revert the checkbox — the database update failed
    checkbox.checked = task.completed;
    return;
  }

  // Update local copy and toggle the CSS style
  task.completed = newCompleted;
  li.classList.toggle("completed", newCompleted);
}

// ── B7. deleteTask — DELETE a row from Supabase ───────────
async function deleteTask(id, li) {
  // DELETE FROM tasks WHERE id = ?
  const { error } = await db
    .from("tasks")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting task:", error.message);
    return;
  }

  // Remove from local array and from the page
  tasks = tasks.filter((t) => t.id !== id);
  li.remove();
  updateEmptyMessage();
}

// ── B8. updateEmptyMessage — shows/hides "No tasks yet" ───
function updateEmptyMessage() {
  emptyMessage.style.display = tasks.length === 0 ? "block" : "none";
}

// ── B9. Event listeners ───────────────────────────────────
addBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});
