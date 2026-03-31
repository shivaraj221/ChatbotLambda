const API_URL = window.__CONFIG__?.API_URL;

if (!API_URL) {
  console.error("❌ window.__CONFIG__:", window.__CONFIG__);
  throw new Error("API_URL not defined. Check public/config.js");
}

export async function getSessions() {
  const res = await fetch(`${API_URL}/api/sessions`);
  if (!res.ok) throw new Error("Failed to load sessions");
  return await res.json();
}

export async function createSession() {
  const res = await fetch(`${API_URL}/api/sessions`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to create session");
  return await res.json();
}

export async function getSessionMessages(sessionId) {
  const res = await fetch(`${API_URL}/api/sessions/${sessionId}/messages`);
  if (!res.ok) throw new Error("Failed to load messages");
  return await res.json();
}

export async function sendMessage(message, sessionId = "default") {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        message,
        history: [], // now fetched from backend
        conversation_id: sessionId
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.detail || "API request failed");
    }

    return data;
  } catch (err) {
    console.error("FETCH ERROR:", err);
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
