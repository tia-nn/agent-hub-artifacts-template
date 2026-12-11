/* サンプルメモ — agent-hub 独立 PWA スターター（厳格 CSP・/shared/auth.js・App Records API 対応） */
(function () {
  "use strict";

  const APP_SLUG = "sample-memo";
  const RECORDS_PATH = "/web/apps/" + APP_SLUG + "/records";

  let toastTimer = null;

  function showToast(message, isError) {
    const el = document.getElementById("toast-banner");
    el.textContent = message;
    el.classList.toggle("error", Boolean(isError));
    el.hidden = false;
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 4000);
  }

  function setAuthView(loggedIn) {
    document.getElementById("auth-gate").hidden = loggedIn;
    document.getElementById("app-main").hidden = !loggedIn;
    document.getElementById("btn-login").hidden = loggedIn;
    document.getElementById("btn-logout").hidden = !loggedIn;
    document.getElementById("btn-refresh").hidden = !loggedIn;
  }

  function formatDate(iso) {
    if (!iso) {
      return "-";
    }
    try {
      return new Date(iso).toLocaleString("ja-JP");
    } catch (_) {
      return iso;
    }
  }

  function generateRecordKey() {
    const now = new Date();
    const stamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
    const rand = Math.random().toString(36).slice(2, 8);
    return "memo-" + stamp + "-" + rand;
  }

  function renderMemos(items) {
    const listEl = document.getElementById("memo-list");
    const emptyEl = document.getElementById("empty-state");
    const countEl = document.getElementById("memo-count");

    const sorted = (items || []).slice().sort((a, b) => {
      return String(b.updated_at || "").localeCompare(String(a.updated_at || ""));
    });

    countEl.textContent = sorted.length + " 件";
    listEl.replaceChildren();
    emptyEl.hidden = sorted.length > 0;

    sorted.forEach((item) => {
      const li = document.createElement("li");
      li.className = "memo-item";

      const head = document.createElement("div");
      head.className = "memo-item-head";

      const title = document.createElement("h3");
      title.className = "memo-item-title";
      title.textContent = item.title || "(無題)";

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger-ghost";
      deleteBtn.textContent = "削除";
      deleteBtn.addEventListener("click", () => deleteMemo(item.key));

      head.append(title, deleteBtn);

      const body = document.createElement("p");
      body.className = "memo-item-body";
      body.textContent = item.body || "";

      const meta = document.createElement("div");
      meta.className = "memo-item-meta";
      meta.textContent = "更新: " + formatDate(item.updated_at) + " / key: " + item.key;

      li.append(head, body, meta);
      listEl.appendChild(li);
    });
  }

  async function loadMemos() {
    try {
      const data = await window.AgentHubAuth.apiFetch(RECORDS_PATH);
      renderMemos(data && data.items ? data.items : []);
    } catch (err) {
      if (err instanceof window.AgentHubAuth.AuthRequiredError) {
        setAuthView(false);
        return;
      }
      showToast(err.message || "メモの読み込みに失敗しました", true);
    }
  }

  async function saveMemo(event) {
    event.preventDefault();
    const titleInput = document.getElementById("memo-title");
    const bodyInput = document.getElementById("memo-body");
    const saveBtn = document.getElementById("btn-save");

    const title = titleInput.value.trim();
    const body = bodyInput.value.trim();
    if (!title || !body) {
      showToast("タイトルと本文を入力してください", true);
      return;
    }

    saveBtn.disabled = true;
    try {
      const key = generateRecordKey();
      await window.AgentHubAuth.apiFetch(RECORDS_PATH + "/" + encodeURIComponent(key), {
        method: "PUT",
        body: { title: title, body: body },
      });
      titleInput.value = "";
      bodyInput.value = "";
      showToast("メモを保存しました", false);
      await loadMemos();
    } catch (err) {
      if (err instanceof window.AgentHubAuth.AuthRequiredError) {
        setAuthView(false);
        return;
      }
      showToast(err.message || "メモの保存に失敗しました", true);
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function deleteMemo(key) {
    if (!window.confirm("このメモを削除しますか？")) {
      return;
    }
    try {
      await window.AgentHubAuth.apiFetch(RECORDS_PATH + "/" + encodeURIComponent(key), {
        method: "DELETE",
      });
      showToast("メモを削除しました", false);
      await loadMemos();
    } catch (err) {
      if (err instanceof window.AgentHubAuth.AuthRequiredError) {
        setAuthView(false);
        return;
      }
      showToast(err.message || "メモの削除に失敗しました", true);
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/apps/" + APP_SLUG + "/sw.js", { scope: "/apps/" + APP_SLUG + "/" })
        .catch(() => undefined);
    }
  }

  function bindEvents() {
    const startLogin = () =>
      window.AgentHubAuth.login(window.location.pathname + window.location.search);

    document.getElementById("btn-login").addEventListener("click", startLogin);
    document.getElementById("btn-gate-login").addEventListener("click", startLogin);
    document.getElementById("btn-logout").addEventListener("click", () =>
      window.AgentHubAuth.logout()
    );
    document.getElementById("btn-refresh").addEventListener("click", loadMemos);
    document.getElementById("memo-form").addEventListener("submit", saveMemo);
  }

  async function init() {
    bindEvents();
    registerServiceWorker();

    if (!window.AgentHubAuth) {
      showToast("/shared/auth.js の読み込みに失敗しました", true);
      return;
    }

    const token = await window.AgentHubAuth.getValidAccessToken().catch(() => null);
    if (!token) {
      setAuthView(false);
      return;
    }
    setAuthView(true);
    await loadMemos();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
