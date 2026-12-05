/** Agent UI shell — talks to /api/* relative to the installation UI base. */

const messagesEl = document.getElementById("messages");
const form = document.getElementById("composer");
const input = document.getElementById("input");

function bubble(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

async function refresh() {
  const session = await api("api/session");
  messagesEl.innerHTML = "";
  for (const m of session.messages || []) bubble(m.role, m.content);
  if (!session.messages?.length && session.greeting) bubble("assistant", session.greeting);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  bubble("user", text);
  try {
    const out = await api("api/message", { method: "POST", body: JSON.stringify({ text }) });
    if (out.reply) bubble("assistant", out.reply);
    else await refresh();
  } catch (err) {
    bubble("assistant", String(err.message || err));
  }
});

refresh().catch((err) => bubble("assistant", `Failed to load session: ${err.message || err}`));
