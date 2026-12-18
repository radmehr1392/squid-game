
const SUPABASE_URL = "https://tliraqvfxmfmprovijzw.supabase.co";
const SUPABASE_KEY = "sb_publishable_ovQ426K0YoCgeOjiWI_kGg_f4Z4n6vK";
const API_URL = `${SUPABASE_URL}/functions/v1/admin-api`;

let selectedRole = null;
let allAccounts = [];

const $ = (id) => document.getElementById(id);

function show(elementId) {
    const element = $(elementId);
    if (element) element.style.display = "block";
}

function hide(elementId) {
    const element = $(elementId);
    if (element) element.style.display = "none";
}

function openAuth() {
    hide("site-content");
    show("role-screen");
    hide("login-screen");
    hide("manager-panel");
    hide("player-panel");
    hide("guard-panel");
}

function closeAuth() {
    hide("role-screen");
    hide("login-screen");
    show("site-content");
}

function selectRole(role) {
    if (!["player", "guard", "manager"].includes(role)) return;

    selectedRole = role;
    hide("role-screen");
    show("login-screen");

    const titles = {
        player: "ورود بازیکن",
        guard: "ورود گارد",
        manager: "ورود مدیر"
    };

    $("login-title").textContent = titles[role];
    $("login-message").textContent = "";
    $("role-username").value = "";
    $("role-password").value = "";
    $("login-submit").disabled = false;
    $("login-submit").textContent = "ورود";
    $("role-username").focus();
}

function backToRoles() {
    hide("login-screen");
    show("role-screen");
    $("login-message").textContent = "";
    selectedRole = null;
}

async function loginRole(event) {
    if (event) event.preventDefault();

    const username = $("role-username").value.trim();
    const password = $("role-password").value;
    const message = $("login-message");
    const submit = $("login-submit");

    if (!selectedRole) {
        message.textContent = "ابتدا نقش خود را انتخاب کن.";
        return;
    }

    if (!username || !password) {
        message.textContent = "نام کاربری و رمز عبور را وارد کن.";
        return;
    }

    submit.disabled = true;
    submit.textContent = "در حال بررسی...";
    message.textContent = "در حال بررسی اطلاعات...";

    const requestBody = selectedRole === "manager"
        ? { action: "admin_login", username, password }
        : { action: "account_login", username, password, role: selectedRole };

    try {
        const result = await publicRequest(requestBody);

        if (!result.success || !result.token) {
            throw new Error(result.error || result.message || "نام کاربری یا رمز عبور اشتباه است.");
        }

        sessionStorage.setItem(`squid_${selectedRole}_token`, result.token);
        sessionStorage.setItem("squid_logged_role", selectedRole);
        sessionStorage.setItem("squid_logged_username", username);

        hide("login-screen");
        hide("role-screen");
        hide("site-content");

        if (selectedRole === "manager") {
            show("manager-panel");
            await loadAccounts();
        } else if (selectedRole === "player") {
            $("player-welcome").textContent = username;
            show("player-panel");
        } else {
            $("guard-welcome").textContent = username;
            show("guard-panel");
        }
    } catch (error) {
        message.textContent = "❌ " + error.message;
        submit.disabled = false;
        submit.textContent = "ورود";
    }
}

async function publicRequest(requestBody) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify(requestBody)
    });

    const result = await readResponse(response);
    if (!response.ok || !result.success) {
        throw new Error(result.error || result.message || "درخواست به سرور ناموفق بود.");
    }
    return result;
}

async function readResponse(response) {
    const raw = await response.text();
    try {
        return JSON.parse(raw);
    } catch {
        throw new Error(`پاسخ سرور قابل خواندن نیست (HTTP ${response.status}).`);
    }
}

async function managerRequest(requestBody) {
    const token = sessionStorage.getItem("squid_manager_token");

    if (!token) {
        throw new Error("نشست مدیر معتبر نیست. دوباره وارد شو.");
    }

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify({ ...requestBody, token })
    });

    const result = await readResponse(response);
    if (!response.ok || !result.success) {
        throw new Error(result.error || result.message || "درخواست ناموفق بود.");
    }
    return result;
}

async function createAccount() {
    const username = $("new-username").value.trim();
    const password = $("new-password").value;
    const role = $("new-role").value;
    const message = $("create-message");
    const button = $("create-account-button");

    message.textContent = "";

    if (!username || !password) {
        message.textContent = "نام کاربری و رمز عبور را وارد کن.";
        return;
    }
    if (username.length < 3) {
        message.textContent = "نام کاربری باید حداقل ۳ کاراکتر باشد.";
        return;
    }
    if (password.length < 8) {
        message.textContent = "رمز عبور باید حداقل ۸ کاراکتر باشد.";
        return;
    }
    if (!["player", "guard"].includes(role)) {
        message.textContent = "نقش انتخاب‌شده معتبر نیست.";
        return;
    }

    button.disabled = true;
    button.textContent = "در حال ساخت...";

    try {
        await managerRequest({ action: "create_account", username, password, role });
        message.textContent = "✅ حساب با موفقیت ساخته شد.";
        $("new-username").value = "";
        $("new-password").value = "";
        await loadAccounts();
    } catch (error) {
        message.textContent = "❌ " + error.message;
    } finally {
        button.disabled = false;
        button.textContent = "ساخت حساب";
    }
}

async function loadAccounts() {
    const list = $("accounts-list");
    list.textContent = "در حال دریافت اطلاعات...";

    try {
        const result = await managerRequest({ action: "list_accounts" });
        const accounts = result.accounts || result.data || [];

        if (!Array.isArray(accounts)) {
            throw new Error("ساختار اطلاعات دریافتی معتبر نیست.");
        }

        allAccounts = accounts;
        updateStats(accounts);
        filterAccounts();
    } catch (error) {
        list.textContent = "❌ " + error.message;
    }
}

function updateStats(accounts) {
    $("total-accounts").textContent = accounts.length;
    $("player-count").textContent = accounts.filter(a => a.role === "player").length;
    $("guard-count").textContent = accounts.filter(a => a.role === "guard").length;
    $("active-count").textContent = accounts.filter(a => a.is_active === true).length;
}

function renderAccounts(accounts) {
    const list = $("accounts-list");
    list.replaceChildren();

    if (!accounts.length) {
        list.textContent = allAccounts.length ? "حسابی با این جست‌وجو پیدا نشد." : "هنوز حسابی ساخته نشده است.";
        return;
    }

    accounts.forEach(account => {
        const item = document.createElement("article");
        item.className = "account-item";

        const details = document.createElement("div");
        details.className = "account-details";

        const name = document.createElement("h3");
        name.textContent = account.username || "بدون نام کاربری";

        const meta = document.createElement("p");
        const roleName = account.role === "guard" ? "گارد" : "بازیکن";
        const statusName = account.is_active ? "فعال" : "غیرفعال";
        meta.textContent = `نقش: ${roleName} | وضعیت: ${statusName}`;

        details.append(name, meta);

        const actions = document.createElement("div");
        actions.className = "account-actions";

        const passwordButton = makeActionButton("تغییر رمز", "secondary", () => {
            changeAccountPassword(account.id);
        });

        const activeButton = makeActionButton(
            account.is_active ? "غیرفعال کردن" : "فعال کردن",
            "secondary",
            () => toggleAccount(account.id, !account.is_active)
        );

        const deleteButton = makeActionButton("حذف حساب", "danger", () => {
            deleteAccount(account.id, account.username);
        });

        actions.append(passwordButton, activeButton, deleteButton);
        item.append(details, actions);
        list.appendChild(item);
    });
}

function makeActionButton(label, className, handler) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", handler);
    return button;
}

function filterAccounts() {
    const searchInput = $("account-search");
    const query = (searchInput?.value || "").trim().toLocaleLowerCase("fa");

    const filtered = allAccounts.filter(account =>
        String(account.username || "").toLocaleLowerCase("fa").includes(query)
    );

    renderAccounts(filtered);
}

async function changeAccountPassword(id) {
    const password = prompt("رمز جدید را وارد کن (حداقل ۸ کاراکتر):");
    if (password === null) return;

    if (password.length < 8) {
        alert("رمز باید حداقل ۸ کاراکتر باشد.");
        return;
    }

    try {
        await managerRequest({ action: "change_password", id, password });
        notify("✅ رمز حساب با موفقیت تغییر کرد.");
    } catch (error) {
        alert("❌ " + error.message);
    }
}

async function toggleAccount(id, isActive) {
    try {
        await managerRequest({ action: "set_active", id, is_active: isActive });
        notify(isActive ? "✅ حساب فعال شد." : "حساب غیرفعال شد.");
        await loadAccounts();
    } catch (error) {
        alert("❌ " + error.message);
    }
}

async function deleteAccount(id, username) {
    if (!confirm(`حساب «${username || ""}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;

    try {
        await managerRequest({ action: "delete_account", id });
        notify("حساب حذف شد.");
        await loadAccounts();
    } catch (error) {
        alert("❌ " + error.message);
    }
}

function managerLogout() {
    clearSession();
    hide("manager-panel");
    show("site-content");
    openAuth();
}

function roleLogout() {
    clearSession();
    hide("player-panel");
    hide("guard-panel");
    show("site-content");
    openAuth();
}

function clearSession() {
    ["squid_manager_token", "squid_player_token", "squid_guard_token",
     "squid_logged_role", "squid_logged_username"].forEach(key => {
        sessionStorage.removeItem(key);
    });
    allAccounts = [];
}

function copyIP() {
    const ip = $("serverIP").textContent.trim();

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(ip)
            .then(() => {
                $("copyMessage").textContent = "✓ آی‌پی با موفقیت کپی شد!";
            })
            .catch(() => fallbackCopy(ip));
    } else {
        fallbackCopy(ip);
    }
}

function fallbackCopy(text) {
    const temporary = document.createElement("textarea");
    temporary.value = text;
    temporary.style.position = "fixed";
    temporary.style.opacity = "0";
    document.body.appendChild(temporary);
    temporary.select();

    try {
        document.execCommand("copy");
        $("copyMessage").textContent = "✓ آی‌پی کپی شد!";
    } catch {
        $("copyMessage").textContent = "کپی انجام نشد؛ IP را دستی کپی کن.";
    }

    temporary.remove();
}

let notificationTimer;
function notify(message) {
    const box = $("notification");
    if (!box) return;

    box.textContent = message;
    box.classList.add("show");
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => box.classList.remove("show"), 2600);
}

document.addEventListener("DOMContentLoaded", () => {
    $("login-form")?.addEventListener("submit", loginRole);

    document.querySelectorAll(".download-button").forEach(link => {
        link.addEventListener("click", () => {
            notify("درخواست دانلود ارسال شد؛ اگر دانلود شروع نشد، وجود فایل را در مخزن بررسی کن.");
        });
    });

    console.log("Squid Game site scripts loaded.");
});
