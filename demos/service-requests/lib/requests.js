export const REQUEST_STATUSES = ["Open", "In progress", "Waiting for parts", "Resolved"];
export const REQUEST_PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const REQUEST_CATEGORIES = ["Breakdown", "Maintenance", "Safety concern", "Other"];

const editableTextFields = {
  title: [120, "Issue summary"],
  description: [2000, "Issue details"],
  equipmentName: [100, "Equipment"],
  assetTag: [80, "Asset tag"],
  location: [100, "Location"],
  assignedTo: [100, "Assignee"],
  resolutionNotes: [2000, "Work summary"],
};

const requiredFields = new Set(["title", "description", "equipmentName", "location"]);
const optionFields = {
  category: REQUEST_CATEGORIES,
  priority: REQUEST_PRIORITIES,
  status: REQUEST_STATUSES,
};

function validateRequest(input) {
  const request = {};

  for (const [key, [maximum, label]] of Object.entries(editableTextFields)) {
    const value = typeof input[key] === "string" ? input[key].trim() : "";
    if (!value && requiredFields.has(key)) {
      throw new Error(`${label} is required.`);
    }
    if (value.length > maximum) {
      throw new Error(`${label} must be ${maximum} characters or fewer.`);
    }
    request[key] = value;
  }
  for (const [key, values] of Object.entries(optionFields)) {
    if (!values.includes(input[key])) {
      throw new Error(`Choose a valid ${key}.`);
    }
    request[key] = input[key];
  }
  return request;
}

function activity(message, createdAt) {
  return { id: crypto.randomUUID(), message, createdAt };
}

export function createRequest(input, now = new Date()) {
  const createdAt = now.toISOString();
  return {
    ...validateRequest({ ...input, status: "Open" }),
    id: `REQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt,
    updatedAt: createdAt,
    resolvedAt: null,
    activity: [activity("Request created.", createdAt)],
  };
}

export function updateRequest(current, input, now = new Date()) {
  const next = validateRequest({ ...current, ...input });
  const changed = Object.keys(next).filter((key) => current[key] !== next[key]);
  if (!changed.length) return current;

  const messages = [];
  if (changed.includes("status")) {
    messages.push(`Status changed from ${current.status} to ${next.status}.`);
  }
  if (changed.includes("assignedTo")) {
    messages.push(next.assignedTo ? `Assigned to ${next.assignedTo}.` : "Assignee cleared.");
  }
  if (changed.includes("resolutionNotes")) {
    messages.push(next.resolutionNotes ? "Work summary updated." : "Work summary cleared.");
  }

  const editedFields = changed
    .filter((key) => !["status", "assignedTo", "resolutionNotes"].includes(key))
    .map((key) => editableTextFields[key]?.[1] || (key === "category" ? "Issue type" : "Priority"));
  if (editedFields.length) {
    messages.push(`${editedFields.join(", ")} updated.`);
  }

  const updatedAt = now.toISOString();
  return {
    ...current,
    ...next,
    updatedAt,
    resolvedAt: next.status === "Resolved" ? current.resolvedAt || updatedAt : null,
    activity: [activity(messages.join(" "), updatedAt), ...current.activity],
  };
}

export function summarizeRequests(requests) {
  return {
    all: requests.length,
    open: requests.filter((request) => request.status === "Open").length,
    active: requests.filter((request) => ["In progress", "Waiting for parts"].includes(request.status)).length,
    resolved: requests.filter((request) => request.status === "Resolved").length,
  };
}
