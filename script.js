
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
