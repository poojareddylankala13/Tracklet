import { demoRequest } from "./demo.js";
export async function request(method = "GET", id = "", data) {
  if (location.protocol === "file:") return demoRequest(method, id, data);
  let response;
  try {
    response = await fetch("/api/applications" + (id ? "/" + id : ""), {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch {
    throw Error("Server unreachable. Check your connection and retry.");
  }
  if (response.status === 204) return;
  const result = await response.json().catch(() => {
    throw Error("Unexpected server response.");
  });
  if (!response.ok) throw Error(result.error || "Request failed.");
  return result;
}
