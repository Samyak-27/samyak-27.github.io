import { rankRequestMatches } from "./lib/request-matching.js";
import { completionDateLabel, formatDate } from "./lib/ticket-dates.js";
import {
  createRequest,
  REQUEST_CATEGORIES,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  summarizeRequests,
  updateRequest,
} from "./lib/requests.js";

const STORAGE_KEY = "samyak-portfolio.service-requests.v1";
const search = document.querySelector("#search");
const statusFilter = document.querySelector("#status-filter");
const requestList = document.querySelector("#request-list");
const rowTemplate = document.querySelector("#request-row");
const emptyState = document.querySelector("#empty-state");
const notification = document.querySelector("#notification");
const dialog = document.querySelector("#request-dialog");
const form = document.querySelector("#request-form");
const formError = document.querySelector("#form-error");
let editing = null;
let requests = [];

function exampleRequests() {
  const inspectionBay = "Example lab, Bay A";
  const openedAt = new Date("2026-11-18T17:00:00Z");
  const checkedAt = new Date("2026-11-19T17:00:00Z");
  const loadFrame = createRequest({
    title: "Load frame stops mid-run",
    description: "The example test frame stopped during a bench check. Review the operator notes before the next run.",
    equipmentName: "Benchtop test frame",
    location: inspectionBay,
    category: "Breakdown",
    priority: "High",
  }, checkedAt);
  const sensor = createRequest({
    title: "Replace loose sensor clip",
    description: "The sensor clip shifts when the cable moves.",
    equipmentName: "Displacement station",
    location: "Example lab, Bay B",
    category: "Maintenance",
    priority: "Medium",
  }, openedAt);
  const gauge = createRequest({
    title: "Check calibration label",
    description: "Check the label date against the example calibration record.",
    equipmentName: "Digital force gauge",
    location: inspectionBay,
    category: "Maintenance",
    priority: "Low",
  }, openedAt);

  return [
    loadFrame,
    updateRequest(sensor, { status: "In progress", assignedTo: "Demo technician" }, checkedAt),
    updateRequest(gauge, { status: "Resolved", resolutionNotes: "Checked the date and replaced the label." }, checkedAt),
  ];
}

function loadRequests() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    const examples = exampleRequests();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(examples));
    return examples;
  }

  const saved = JSON.parse(stored);
  if (!Array.isArray(saved)) throw new Error("Invalid request list");
  return saved;
}

function refreshRequests() {
  try {
    requests = loadRequests();
    renderRequests();
  } catch {
    notification.textContent = "Saved requests could not be loaded. Check this browser’s storage settings.";
  }
}

function addOptions(select, choices) {
  for (const choice of choices) {
    select.add(new Option(choice, choice));
  }
}

addOptions(form.elements.namedItem("category"), REQUEST_CATEGORIES);
addOptions(form.elements.namedItem("priority"), REQUEST_PRIORITIES);
addOptions(form.elements.namedItem("status"), REQUEST_STATUSES);
addOptions(statusFilter, REQUEST_STATUSES);

function renderRequests() {
  for (const [key, count] of Object.entries(summarizeRequests(requests))) {
    document.querySelector(`#count-${key}`).textContent = count;
  }

  const filtered = requests
    .filter((request) => !statusFilter.value || request.status === statusFilter.value)
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));
  const query = search.value.trim();
  const visible = query ? rankRequestMatches(filtered, query).map(({ ticket }) => ticket) : filtered;

  emptyState.hidden = visible.length > 0;
  emptyState.textContent = requests.length
    ? "No requests match these filters."
    : "No service requests yet. Create a request to get started.";

  const rows = visible.map((request) => {
    const row = rowTemplate.content.cloneNode(true);
    row.querySelector(".request-id").textContent = request.id;
    row.querySelector(".request-title").textContent = request.title;
    row.querySelector(".request-meta").textContent =
      [request.equipmentName, request.location, request.assignedTo].filter(Boolean).join(" · ");
    const status = row.querySelector(".status-chip");
    status.textContent = request.status;
    status.dataset.status = request.status;
    const priority = row.querySelector(".priority-chip");
    priority.textContent = request.priority;
    priority.dataset.priority = request.priority;
    const button = row.querySelector("button");
    button.dataset.requestId = request.id;
    button.addEventListener("click", () => openRequest(request));
    return row;
  });
  requestList.replaceChildren(...rows);
}

function renderActivity(request) {
  document.querySelector("#activity").hidden = !request;
  document.querySelector("#resolution-date").textContent = request?.status === "Resolved"
    ? `Resolved ${completionDateLabel(request.resolvedAt)}`
    : "";
  const rows = (request?.activity || []).map((entry) => {
    const row = document.createElement("li");
    const message = document.createElement("span");
    const timestamp = document.createElement("time");
    message.textContent = entry.message;
    timestamp.dateTime = entry.createdAt;
    timestamp.textContent = formatDate(entry.createdAt);
    row.append(message, timestamp);
    return row;
  });
  document.querySelector("#activity-list").replaceChildren(...rows);
}

function openRequest(request = null) {
  editing = request;
  form.reset();
  formError.textContent = "";
  document.querySelector("#request-id").textContent = request?.id || "";
  document.querySelector("#dialog-title").textContent = request ? "Request details" : "New request";
  document.querySelector("#save-request").textContent = request ? "Save changes" : "Create request";
  document.querySelector("#status-field").hidden = !request;
  document.querySelector("#resolution-field").hidden = !request;
  form.elements.namedItem("priority").value = "Medium";

  if (request) {
    for (const field of form.elements) {
      if (field.name && Object.hasOwn(request, field.name)) {
        field.value = request[field.name];
      }
    }
  }

  renderActivity(request);
  dialog.showModal();
  form.elements.namedItem("title").focus();
}

function saveRequest(input, originalRequest) {
  let current;
  try {
    current = loadRequests();
  } catch {
    throw new Error("Saved requests could not be loaded. Check this browser’s storage settings.");
  }

  const latest = originalRequest && current.find((request) => request.id === originalRequest.id);
  if (originalRequest && (!latest || latest.activity[0].id !== originalRequest.activity[0].id)) {
    throw new Error("This request changed in another tab. Close it and reopen it to edit the latest version.");
  }

  const next = latest ? updateRequest(latest, input) : createRequest(input);
  if (next === latest) return { next, changed: false };

  const updated = latest
    ? current.map((request) => request.id === latest.id ? next : request)
    : [next, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    throw new Error("This browser could not save the request. Check its storage settings.");
  }

  return { next, changed: true };
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";
  if (!form.reportValidity()) return;

  const input = Object.fromEntries(new FormData(form));
  const saveButton = document.querySelector("#save-request");
  const originalRequest = editing;
  saveButton.disabled = true;

  try {
    const persist = () => saveRequest(input, originalRequest);
    const { next, changed } = navigator.locks
      ? await navigator.locks.request(STORAGE_KEY, persist)
      : persist();

    notification.textContent = changed
      ? originalRequest ? "Request updated." : `Request ${next.id} created.`
      : "No changes to save.";
    dialog.close();
    refreshRequests();
    const updatedRow = [...requestList.querySelectorAll("button")].find(
      (button) => button.dataset.requestId === next.id,
    );
    (updatedRow || document.querySelector("#new-request")).focus();
  } catch (error) {
    formError.textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
});

document.querySelector("#new-request").addEventListener("click", () => openRequest());
for (const selector of ["#close-dialog", "#cancel-dialog"]) {
  document.querySelector(selector).addEventListener("click", () => dialog.close());
}
search.addEventListener("input", renderRequests);
statusFilter.addEventListener("change", renderRequests);
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) refreshRequests();
});
renderRequests();
refreshRequests();
