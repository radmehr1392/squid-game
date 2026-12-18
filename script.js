
const SUPABASE_URL = "https://tliraqvfxmfmprovijzw.supabase.co";
const SUPABASE_KEY = "sb_publishable_ovQ426K0YoCgeOjiWI_kGg_f4Z4n6vK";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const API_URL = `${SUPABASE_URL}/functions/v1/admin-api`;

let selectedRole = null;

// انتخاب نقش
function selectRole(role) {
    selectedRole = role;

    document.getElementById("role-screen").style.display = "none";
    document.getElementById("login-screen").style.display = "block";

    const titles = {
        player: "ورود بازیکن",
        guard: "ورود گارد",
        manager: "ورود مدیر"
    };

    document.getElementById("login-title").textContent = titles[role];
    document.getElementById("login-message").textContent = "";

    document.getElementById("role-username").value = "";
    document.getElementById("role-password").value = "";
}

// بازگشت به انتخاب نقش
function backToRoles() {
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("role-screen").style.display = "block";

    document.getElementById("login-message").textContent = "";
    selectedRole = null;
}

// ارسال درخواست ورود به سرور
async function loginRole() {
    const username = document.getElementById("role-username").value.trim();
    const password = document.getElementById("role-password").value;
    const message = document.getElementById("login-message");

    if (!selectedRole) {
        message.textContent = "لطفاً ابتدا نقش خود را انتخاب کنید.";
        return;
    }

    if (!username || !password) {
        message.textContent = "نام کاربری و رمز عبور را وارد کنید.";
        return;
    }

    message.textContent = "در حال بررسی اطلاعات...";

    let requestBody;

    if (selectedRole === "manager") {
        requestBody = {
            action: "admin_login",
            username: username,
            password: password
        };
    } else {
        requestBody = {
            action: "account_login",
            username: username,
            password: password,
            role: selectedRole
        };
    }

    try {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify(requestBody)
    });

        const result = await response.json();

        if (!response.ok || !result.success || !result.token) {
            message.textContent =
                result.error || result.message || "نام کاربری یا رمز عبور اشتباه است.";
            return;
        }

        // نگهداری توکن فقط تا پایان نشست مرورگر
        const storageKey = `squid_${selectedRole}_token`;
        sessionStorage.setItem(storageKey, result.token);
        if (selectedRole === "manager") {
    document.getElementById("role-screen").style.display = "none";
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("manager-panel").style.display = "block";

    loadAccounts();
    return;
}

        sessionStorage.setItem("squid_logged_role", selectedRole);
        sessionStorage.setItem("squid_logged_username", username);

        message.textContent = `ورود موفقیت‌آمیز بود! خوش آمدی ${username}`;

        console.log("Login successful:", selectedRole);

        // فعلاً پنل اختصاصی را در مرحله بعد می‌سازیم.

    } catch (error) {
        console.error("Login error:", error);
        message.textContent = "ارتباط با سرور برقرار نشد. اینترنت را بررسی کن.";
    }
}

// کپی IP سرور
function copyIP() {
    const ip = "squid-game1234gb-gb.aternos.me:18726";

    navigator.clipboard.writeText(ip)
        .then(() => {
            const message = document.getElementById("copyMessage");
            message.textContent = "✓ آی‌پی با موفقیت کپی شد!";

            setTimeout(() => {
                message.textContent = "";
            }, 2500);
        })
        .catch(() => {
            const message = document.getElementById("copyMessage");
            message.textContent = "کپی انجام نشد؛ IP را دستی کپی کن.";
        });
}

// پیام دانلود مود
document.querySelectorAll(".download-button").forEach(button => {
    button.addEventListener("click", function () {
        const alertBox = document.createElement("div");
        alertBox.className = "download-alert";
        alertBox.innerHTML = `<span>✓</span> مود دانلود شد!`;

        document.body.appendChild(alertBox);

        setTimeout(() => {
            alertBox.classList.add("show");
        }, 10);

        setTimeout(() => {
            alertBox.classList.remove("show");

            setTimeout(() => {
                alertBox.remove();
            }, 400);
        }, 2500);
    });
});

console.log("Supabase library:", !!window.supabase);
console.log("Supabase client:", !!supabaseClient);



// ارتباط با پنل مدیریت

async function managerRequest(requestBody) {
    const token = sessionStorage.getItem("squid_manager_token");

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify({
            ...requestBody,
            token: token
        })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.error || result.message || "درخواست ناموفق بود");
    }

    return result;
}


// ساخت حساب جدید
async function createAccount() {
    const username = document.getElementById("new-username").value.trim();
    const password = document.getElementById("new-password").value;
    const role = document.getElementById("new-role").value;
    const message = document.getElementById("create-message");

    if (!username || !password) {
        message.textContent = "نام کاربری و رمز را وارد کن.";
        return;
    }

    try {
        await managerRequest({
            action: "create_account",
            username,
            password,
            role
        });

        message.textContent = "✅ حساب با موفقیت ساخته شد.";

        document.getElementById("new-username").value = "";
        document.getElementById("new-password").value = "";

        await loadAccounts();

    } catch (error) {
        message.textContent = "❌ " + error.message;
    }
}


// دریافت فهرست حساب‌ها
async function loadAccounts() {
    const list = document.getElementById("accounts-list");
    list.textContent = "در حال دریافت اطلاعات...";

    try {
        const result = await managerRequest({
            action: "list_accounts"
        });

        const accounts = result.accounts || result.data || [];

        // محاسبه آمار حساب‌ها
const total = accounts.length;
const players = accounts.filter(a => a.role === "player").length;
const guards = accounts.filter(a => a.role === "guard").length;
const active = accounts.filter(a => a.is_active).length;

// نمایش آمار
document.getElementById("total-accounts").textContent = total;
document.getElementById("player-count").textContent = players;
document.getElementById("guard-count").textContent = guards;
document.getElementById("active-count").textContent = active;

        list.replaceChildren();

        if (!accounts.length) {
            list.textContent = "هنوز حسابی ساخته نشده است.";
            return;
        }

        accounts.forEach(account => {
            const item = document.createElement("div");
            item.style.border = "1px solid #888";
            item.style.padding = "12px";
            item.style.margin = "10px 0";
            item.style.borderRadius = "8px";

            const info = document.createElement("p");
            info.textContent =
                `نام: ${account.username} | نقش: ${
                    account.role === "guard" ? "گارد" : "بازیکن"
                } | وضعیت: ${account.is_active ? "فعال" : "غیرفعال"}`;

            const passwordButton = document.createElement("button");
            passwordButton.textContent = "تغییر رمز";
            passwordButton.addEventListener("click", () => {
                changeAccountPassword(account.id);
            });

            const activeButton = document.createElement("button");
            activeButton.textContent = account.is_active
                ? "غیرفعال کردن"
                : "فعال کردن";

            activeButton.addEventListener("click", () => {
                toggleAccount(account.id, !account.is_active);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "حذف حساب";
            deleteButton.addEventListener("click", () => {
                deleteAccount(account.id);
            });

            item.append(info, passwordButton, activeButton, deleteButton);
            list.appendChild(item);
        });

    } catch (error) {
        list.textContent = "❌ " + error.message;
    }
}


// تغییر رمز حساب
async function changeAccountPassword(id) {
    const password = prompt("رمز جدید را وارد کن:");

    if (password === null) return;

    if (password.length < 8) {
        alert("رمز باید حداقل ۸ کاراکتر باشد.");
        return;
    }

    try {
        await managerRequest({
            action: "change_password",
            id,
            password
        });

        alert("✅ رمز با موفقیت تغییر کرد.");

    } catch (error) {
        alert("❌ " + error.message);
    }
}


// فعال یا غیرفعال کردن حساب
async function toggleAccount(id, isActive) {
    try {
        await managerRequest({
            action: "set_active",
            id,
            is_active: isActive
        });

        await loadAccounts();

    } catch (error) {
        alert("❌ " + error.message);
    }
}


// حذف حساب
async function deleteAccount(id) {
    if (!confirm("آیا از حذف این حساب مطمئنی؟")) return;

    try {
        await managerRequest({
            action: "delete_account",
            id
        });

        alert("حساب حذف شد.");
        await loadAccounts();

    } catch (error) {
        alert("❌ " + error.message);
    }
}


// خروج مدیر
function managerLogout() {
    sessionStorage.removeItem("squid_manager_token");
    sessionStorage.removeItem("squid_manager_username");

    document.getElementById("manager-panel").style.display = "none";
    document.getElementById("role-screen").style.display = "block";
}
