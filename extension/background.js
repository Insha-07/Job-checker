chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const route = msg.type === "lookup" ? "company" : "check";
  fetch("http://127.0.0.1:5000/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(msg)
  })
    .then(r => r.ok ? r.json() : Promise.reject(new Error("Server error " + r.status)))
    .then(sendResponse)
    .catch(e => sendResponse({ error: e.message }));
  return true;
});