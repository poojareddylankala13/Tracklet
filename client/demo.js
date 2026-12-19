// Only used by the standalone file opened directly in a browser.
const key = "tracklet-offline-demo-v1";
const day = (offset) => {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  return new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
function examples() {
  return [
    ["Orbit Labs", "Full Stack Developer", "Bengaluru", "Interview", 0],
    ["Forma", "Frontend Engineer", "Remote", "Applied", 3],
    ["Northstar", "Software Engineer", "Hyderabad", "Offer", 2],
    ["Atlas Cloud", "Backend Developer", "Pune", "Applied", -1],
    ["Lumen", "React Developer", "Remote", "Interview", 5],
    ["Vertex", "Software Intern", "Mumbai", "Rejected", null],
    ["Kite Studio", "Web Developer", "Chennai", "Applied", null],
  ].map(([company, role, location, stage, due], index) => ({
    _id: String(index),
    company,
    role,
    location,
    stage,
    notes: "",
    applied: day(-1 - 2 * index),
    followUp: due === null ? "" : day(due),
  }));
}
let rows = examples();
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(stored)) rows = stored;
} catch {
  /* Storage may be disabled for file URLs. */
}
export function demoRequest(method, id, data) {
  if (method === "GET") return rows;
  const item =
    method === "DELETE" ? null : { ...data, _id: id || crypto.randomUUID() };
  rows = rows.filter((row) => row._id !== id);
  if (item) rows.unshift(item);
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    /* The demo remains usable in memory. */
  }
  return item;
}
