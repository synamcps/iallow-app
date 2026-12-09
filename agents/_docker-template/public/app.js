async function loadSession() {
  const el = document.getElementById("session");
  try {
    const res = await fetch("/api/session");
    const data = await res.json();
    el.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    el.textContent = String(err);
  }
}

loadSession();
