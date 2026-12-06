"use strict";
// Settings: the Remote access switch (ask.py remote --enable/--disable plus the shared server's Tailscale Serve entry).
const token = document.querySelector('meta[name="ask-token"]').content;
const box = document.querySelector("#remote-on");
const facts = document.querySelector("#remote-facts");
const status = document.querySelector("#remote-status");
const error = document.querySelector("#error");
let here = false;  // this page came through the remote address, so switching off cuts this device off

async function api(body) {
  const response = await fetch("/api/remote", {
    method: body ? "POST" : "GET",
    headers: {"X-Ask-Token": token, ...(body ? {"Content-Type": "application/json"} : {})},
    ...(body ? {body: JSON.stringify(body)} : {})
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function report(message) {
  error.textContent = message;
  error.hidden = !message;
}

function show(d) {
  here = d.here;
  box.checked = d.on;
  box.disabled = false;
  facts.replaceChildren(...[["This computer", d.host], ["Owner's login", d.owner], ["Address", d.remote_url],
    ["Other people", (d.people || []).join(", ")]]
    .filter(([, value]) => value).map(([label, value]) => {
      const pair = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = value;
      pair.append(dt, dd);
      return pair;
    }));
  status.textContent = d.on ? "On: open the address on a device signed in to Tailscale as the owner."
    : "Off: this inbox answers on this computer only.";
}

box.addEventListener("change", async () => {
  const on = box.checked;
  if (!on && here && !confirm("Turn remote access off? This device reaches the inbox through it, so it loses the " +
      "inbox at once. Only the computer can turn it back on.")) {
    box.checked = true;
    return;
  }
  box.disabled = true;
  status.textContent = on ? "Turning remote access on…" : "Turning remote access off…";
  try {
    show(await api({enabled: on}));
    report("");
  } catch (e) {
    if (!on && here) {  // the switch took this device's way in with it, so the answer may never arrive
      status.textContent = "Remote access is off. This device can no longer reach the inbox.";
      return;
    }
    box.checked = !on;
    box.disabled = false;
    status.textContent = "";
    report(`Could not turn remote access ${on ? "on" : "off"}: ${e.message}`);
  }
});

api().then(show).catch(e => { status.textContent = ""; report(`Cannot read the remote setting: ${e.message}`); });
