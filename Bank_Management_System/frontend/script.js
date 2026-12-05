const API_BASE =
  window.location.port === "8080" ? "" : "http://localhost:8080";

const SECTION_TITLES = {
  dashboard: "Dashboard",
  create: "Create Account",
  deposit: "Deposit Money",
  withdraw: "Withdraw Money",
  balance: "Balance Enquiry",
  search: "Search Account",
  transfer: "Money Transfer",
  accounts: "All Accounts",
  update: "Update Account",
  delete: "Delete Account",
  history: "Transaction History"
};

function formatCurrency(amount) {
  const num = Number(amount || 0);
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

function navigateTo(sectionKey) {
  document.querySelectorAll(".view-section").forEach((el) => {
    el.classList.remove("active");
  });
  const target = document.getElementById(`section-${sectionKey}`);
  if (target) {
    target.classList.add("active");
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionKey);
  });

  document.getElementById("pageTitle").textContent =
    SECTION_TITLES[sectionKey] || "Dashboard";
  document.getElementById("sidebar").classList.remove("open");

  if (sectionKey === "dashboard") {
    loadDashboard();
  } else if (sectionKey === "create") {
    loadNextAccountNumber();
  } else if (sectionKey === "accounts") {
    loadAllAccounts();
  } else if (sectionKey === "history") {
    loadTransactionHistory();
  }
}

async function loadNextAccountNumber() {
  try {
    const data = await apiRequest("/api/accounts/next-number");
    document.getElementById("createAccNumber").value = data.accountNumber;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadDashboard() {
  try {
    const [stats, txns] = await Promise.all([
      apiRequest("/api/stats"),
      apiRequest("/api/transactions")
    ]);

    document.getElementById("statTotalAccounts").textContent = stats.totalAccounts;
    document.getElementById("statAccountMix").textContent =
      `${stats.savingsCount} Savings · ${stats.currentCount} Current`;
    document.getElementById("statTotalBalance").textContent = formatCurrency(stats.totalBalance);
    document.getElementById("statTotalDeposits").textContent = formatCurrency(stats.totalDeposits);
    document.getElementById("statTotalTransactions").textContent = stats.totalTransactions;
    document.getElementById("statOutflowMix").textContent =
      `Withdrawals ${formatCurrency(stats.totalWithdrawals)} · Transfers ${formatCurrency(stats.totalTransfers)}`;

    const tbody = document.getElementById("recentTransactionsBody");
    const items = (txns.transactions || []).slice(0, 6);
    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No transactions recorded yet.</td></tr>';
      return;
    }

    tbody.innerHTML = items
      .map((t) => {
        const typeClass =
          t.type === "DEPOSIT"
            ? "type-credit"
            : t.type === "WITHDRAW"
              ? "type-debit"
              : "type-transfer";
        return `
          <tr>
            <td class="mono">${escapeHtml(t.transactionId)}</td>
            <td class="mono">${escapeHtml(t.accountNumber)}</td>
            <td class="${typeClass}">${escapeHtml(t.type)}</td>
            <td class="num tabular">${formatCurrency(t.amount)}</td>
            <td class="num tabular">${formatCurrency(t.balanceAfter)}</td>
            <td class="mono">${escapeHtml(t.timestamp)}</td>
            <td>${escapeHtml(t.note)}</td>
          </tr>
        `;
      })
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadAllAccounts() {
  const search = document.getElementById("accountsSearchInput").value.trim();
  const type = document.getElementById("accountsTypeFilter").value;
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (type) params.set("type", type);

  try {
    const data = await apiRequest(`/api/accounts?${params.toString()}`);
    const tbody = document.getElementById("allAccountsBody");
    const accounts = data.accounts || [];

    if (accounts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No matching customer accounts found.</td></tr>';
      return;
    }

    tbody.innerHTML = accounts
      .map(
        (acc) => `
      <tr>
        <td class="mono">${escapeHtml(acc.accountNumber)}</td>
        <td>${escapeHtml(acc.name)}</td>
        <td class="num tabular">${escapeHtml(acc.age)}</td>
        <td class="mono">${escapeHtml(acc.phone)}</td>
        <td>${escapeHtml(acc.accountType)}</td>
        <td class="num tabular">${formatCurrency(acc.balance)}</td>
        <td class="mono">${escapeHtml(acc.createdAt)}</td>
        <td>
          <div class="action-links">
            <button class="btn btn-secondary btn-sm" onclick="prefillUpdate(${acc.accountNumber})">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="prefillDelete(${acc.accountNumber})">Delete</button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadTransactionHistory() {
  const accNo = document.getElementById("historyAccFilter").value.trim();
  const type = document.getElementById("historyTypeFilter").value;
  const params = new URLSearchParams();
  if (accNo) params.set("accountNumber", accNo);
  if (type) params.set("type", type);

  try {
    const data = await apiRequest(`/api/transactions?${params.toString()}`);
    const tbody = document.getElementById("historyBody");
    const txns = data.transactions || [];

    if (txns.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No transactions match the current filter.</td></tr>';
      return;
    }

    tbody.innerHTML = txns
      .map((t) => {
        const typeClass =
          t.type === "DEPOSIT"
            ? "type-credit"
            : t.type === "WITHDRAW"
              ? "type-debit"
              : "type-transfer";
        return `
          <tr>
            <td class="mono">${escapeHtml(t.transactionId)}</td>
            <td class="mono">${escapeHtml(t.accountNumber)}</td>
            <td class="mono">${t.targetAccountNumber > 0 ? escapeHtml(t.targetAccountNumber) : "-"}</td>
            <td class="${typeClass}">${escapeHtml(t.type)}</td>
            <td class="num tabular">${formatCurrency(t.amount)}</td>
            <td class="num tabular">${formatCurrency(t.balanceAfter)}</td>
            <td class="mono">${escapeHtml(t.timestamp)}</td>
            <td>${escapeHtml(t.note)}</td>
          </tr>
        `;
      })
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

window.prefillUpdate = async function (accountNumber) {
  navigateTo("update");
  document.getElementById("updateLookupAccNo").value = accountNumber;
  await fetchAndPopulateUpdate(accountNumber);
};

window.prefillDelete = async function (accountNumber) {
  navigateTo("delete");
  document.getElementById("deleteLookupAccNo").value = accountNumber;
  await fetchAndVerifyDelete(accountNumber);
};

async function fetchAndPopulateUpdate(accountNumber) {
  try {
    const data = await apiRequest(`/api/accounts/${accountNumber}`);
    const acc = data.account;
    document.getElementById("updateAccNumber").value = acc.accountNumber;
    document.getElementById("updateName").value = acc.name;
    document.getElementById("updateAge").value = acc.age;
    document.getElementById("updatePhone").value = acc.phone;
    document.getElementById("updateType").value = acc.accountType;
    document.getElementById("updateAddress").value = acc.address;
    document.getElementById("updateAccountForm").classList.remove("hidden");
  } catch (err) {
    document.getElementById("updateAccountForm").classList.add("hidden");
    showToast(err.message, "error");
  }
}

async function fetchAndVerifyDelete(accountNumber) {
  const card = document.getElementById("deleteVerifyCard");
  try {
    const data = await apiRequest(`/api/accounts/${accountNumber}`);
    const acc = data.account;
    card.innerHTML = `
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Account Number</div><div class="detail-val mono">${escapeHtml(acc.accountNumber)}</div></div>
        <div class="detail-item"><div class="detail-label">Customer Name</div><div class="detail-val">${escapeHtml(acc.name)}</div></div>
        <div class="detail-item"><div class="detail-label">Account Type</div><div class="detail-val">${escapeHtml(acc.accountType)}</div></div>
        <div class="detail-item"><div class="detail-label">Current Balance</div><div class="detail-val tabular">${formatCurrency(acc.balance)}</div></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-danger" id="confirmDeleteBtn">Confirm Account Deletion</button>
      </div>
    `;
    card.classList.remove("hidden");
    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
      try {
        const res = await apiRequest(`/api/accounts/${acc.accountNumber}`, { method: "DELETE" });
        showToast(res.message, "success");
        card.classList.add("hidden");
        document.getElementById("deleteLookupAccNo").value = "";
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  } catch (err) {
    card.classList.add("hidden");
    showToast(err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.section));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.goto));
  });

  document.getElementById("headerCreateBtn").addEventListener("click", () => navigateTo("create"));
  document.getElementById("openSidebarBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
  });
  document.getElementById("closeSidebarBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("open");
  });

  document.getElementById("regenerateAccNoBtn").addEventListener("click", loadNextAccountNumber);

  /* 1. Create Account */
  document.getElementById("createAccountForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        accountNumber: Number(document.getElementById("createAccNumber").value),
        name: document.getElementById("createName").value.trim(),
        age: Number(document.getElementById("createAge").value),
        phone: document.getElementById("createPhone").value.trim(),
        address: document.getElementById("createAddress").value.trim(),
        accountType: document.getElementById("createType").value,
        initialDeposit: Number(document.getElementById("createDeposit").value)
      };
      const data = await apiRequest("/api/accounts", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast(`Account ${data.account.accountNumber} created for ${data.account.name}.`, "success");
      e.target.reset();
      loadNextAccountNumber();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  /* 2. Deposit */
  document.getElementById("depositForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        accountNumber: Number(document.getElementById("depositAccNo").value),
        amount: Number(document.getElementById("depositAmount").value),
        note: document.getElementById("depositNote").value.trim()
      };
      const data = await apiRequest("/api/deposit", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast(`Deposited successfully. New balance: ${formatCurrency(data.account.balance)}`, "success");
      e.target.reset();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  /* 3. Withdraw */
  document.getElementById("withdrawForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        accountNumber: Number(document.getElementById("withdrawAccNo").value),
        amount: Number(document.getElementById("withdrawAmount").value),
        note: document.getElementById("withdrawNote").value.trim()
      };
      const data = await apiRequest("/api/withdraw", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast(`Withdrawal complete. Remaining balance: ${formatCurrency(data.account.balance)}`, "success");
      e.target.reset();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  /* 4. Balance Enquiry */
  document.getElementById("balanceForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const accNo = document.getElementById("balanceAccNo").value.trim();
    const card = document.getElementById("balanceResult");
    try {
      const data = await apiRequest(`/api/accounts/${accNo}/balance`);
      const acc = data.account;
      card.innerHTML = `
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Account Number</div><div class="detail-val mono">${escapeHtml(acc.accountNumber)}</div></div>
          <div class="detail-item"><div class="detail-label">Account Holder</div><div class="detail-val">${escapeHtml(acc.name)}</div></div>
          <div class="detail-item"><div class="detail-label">Account Type</div><div class="detail-val">${escapeHtml(acc.accountType)}</div></div>
          <div class="detail-item"><div class="detail-label">Available Balance</div><div class="detail-val tabular">${formatCurrency(acc.balance)}</div></div>
        </div>
      `;
      card.classList.remove("hidden");
    } catch (err) {
      card.classList.add("hidden");
      showToast(err.message, "error");
    }
  });

  /* 5. Search Account */
  document.getElementById("searchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const accNo = document.getElementById("searchAccNo").value.trim();
    const card = document.getElementById("searchResult");
    try {
      const data = await apiRequest(`/api/accounts/${accNo}`);
      const acc = data.account;
      card.innerHTML = `
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Account Number</div><div class="detail-val mono">${escapeHtml(acc.accountNumber)}</div></div>
          <div class="detail-item"><div class="detail-label">Customer Name</div><div class="detail-val">${escapeHtml(acc.name)}</div></div>
          <div class="detail-item"><div class="detail-label">Age</div><div class="detail-val tabular">${escapeHtml(acc.age)}</div></div>
          <div class="detail-item"><div class="detail-label">Phone Number</div><div class="detail-val mono">${escapeHtml(acc.phone)}</div></div>
          <div class="detail-item"><div class="detail-label">Account Type</div><div class="detail-val">${escapeHtml(acc.accountType)}</div></div>
          <div class="detail-item"><div class="detail-label">Available Balance</div><div class="detail-val tabular">${formatCurrency(acc.balance)}</div></div>
          <div class="detail-item"><div class="detail-label">Address</div><div class="detail-val">${escapeHtml(acc.address)}</div></div>
          <div class="detail-item"><div class="detail-label">Created At</div><div class="detail-val mono">${escapeHtml(acc.createdAt)}</div></div>
        </div>
      `;
      card.classList.remove("hidden");
    } catch (err) {
      card.classList.add("hidden");
      showToast(err.message, "error");
    }
  });

  /* 6. Transfer */
  document.getElementById("transferForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        senderAccountNumber: Number(document.getElementById("transferSender").value),
        receiverAccountNumber: Number(document.getElementById("transferReceiver").value),
        amount: Number(document.getElementById("transferAmount").value),
        note: document.getElementById("transferNote").value.trim()
      };
      const data = await apiRequest("/api/transfer", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast(`Transferred successfully. Sender balance: ${formatCurrency(data.sender.balance)}`, "success");
      e.target.reset();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  /* 7. Accounts List Filters */
  document.getElementById("accountsSearchInput").addEventListener("input", loadAllAccounts);
  document.getElementById("accountsTypeFilter").addEventListener("change", loadAllAccounts);
  document.getElementById("refreshAccountsBtn").addEventListener("click", loadAllAccounts);

  /* 8. Update Account */
  document.getElementById("updateLookupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const accNo = document.getElementById("updateLookupAccNo").value.trim();
    await fetchAndPopulateUpdate(accNo);
  });

  document.getElementById("updateAccountForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const accNo = document.getElementById("updateAccNumber").value;
    try {
      const payload = {
        name: document.getElementById("updateName").value.trim(),
        age: Number(document.getElementById("updateAge").value),
        phone: document.getElementById("updatePhone").value.trim(),
        accountType: document.getElementById("updateType").value,
        address: document.getElementById("updateAddress").value.trim()
      };
      const data = await apiRequest(`/api/accounts/${accNo}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showToast(data.message, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  /* 9. Delete Account */
  document.getElementById("deleteLookupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const accNo = document.getElementById("deleteLookupAccNo").value.trim();
    await fetchAndVerifyDelete(accNo);
  });

  /* 10. History Filter */
  document.getElementById("historyFilterBtn").addEventListener("click", loadTransactionHistory);

  loadDashboard();
});
