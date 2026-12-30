
// Load saved transactions safely
let transactions = [];

try {
    const saved = JSON.parse(localStorage.getItem("transactions"));

    if (Array.isArray(saved)) {
        transactions = saved;
    }
} catch (error) {
    console.log("Error loading saved data:", error);
}

let editingId = null;
let currentFilter = "all";

// Get HTML elements
const form = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transaction-list");
const totalIncomeElement = document.getElementById("total-income");
const totalExpensesElement = document.getElementById("total-expenses");
const balanceElement = document.getElementById("balance");

const errorMessage = document.getElementById("error-message");
const submitButton = document.getElementById("submit-btn");
const formHeading = document.getElementById("form-heading");

const searchInput = document.getElementById("search-input");
const categorySummary = document.getElementById("category-summary");
const themeButton = document.getElementById("theme-btn");
const exportButton = document.getElementById("export-btn");

// Save transactions
function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

// Reset form
function resetForm() {
    form.reset();
    editingId = null;
    submitButton.textContent = "Add Transaction";
    formHeading.textContent = "Add Transaction";
    errorMessage.textContent = "";
}

// Add or update transaction
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    errorMessage.textContent = "";

    if (
        description === "" ||
        amountInput.value.trim() === "" ||
        !type || !category || !date
    ) {
        errorMessage.textContent = "Please fill all fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent = "Enter a valid positive amount.";
        return;
    }

    const transaction = {
        id: editingId !== null ? editingId : Date.now(),
        description,
        amount,
        type,
        category,
        date
    };

    if (editingId !== null) {
        const index = transactions.findIndex(
            item => item.id === editingId
        );

        if (index !== -1) {
            transactions[index] = transaction;
        }
    } else {
        transactions.push(transaction);
    }

    saveTransactions();
    resetForm();
    updateAll();
});

// Display transactions with search and filter
function displayTransactions() {
    transactionList.innerHTML = "";

    const searchText = searchInput.value.toLowerCase().trim();

    const filteredTransactions = transactions.filter(function(item) {
        const matchesFilter =
            currentFilter === "all" || item.type === currentFilter;

        const matchesSearch =
            item.description.toLowerCase().includes(searchText) ||
            item.category.toLowerCase().includes(searchText);

        return matchesFilter && matchesSearch;
    });

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML =
            '<p class="empty-message">No transactions found.</p>';
        return;
    }

    filteredTransactions.forEach(function(item) {
        const transactionDiv = document.createElement("div");
        transactionDiv.classList.add("transaction-item", item.type);

        const detailsDiv = document.createElement("div");
        detailsDiv.classList.add("transaction-details");

        const title = document.createElement("h3");
        title.textContent = item.description;

        const category = document.createElement("p");
        category.textContent = "Category: " + item.category;

        const date = document.createElement("p");
        date.textContent = "Date: " + item.date;

        detailsDiv.append(title, category, date);

        const rightDiv = document.createElement("div");

        const amount = document.createElement("p");
        amount.classList.add("transaction-amount");

        const sign = item.type === "income" ? "+" : "-";
        amount.textContent = sign + " ₹" + item.amount.toFixed(2);

        const actionDiv = document.createElement("div");
        actionDiv.classList.add("action-buttons");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.classList.add("edit-btn");
        editButton.dataset.id = item.id;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-btn");
        deleteButton.dataset.id = item.id;

        actionDiv.append(editButton, deleteButton);
        rightDiv.append(amount, actionDiv);
        transactionDiv.append(detailsDiv, rightDiv);

        transactionList.appendChild(transactionDiv);
    });
}

// Update summary cards
function updateSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    totalIncomeElement.textContent = "₹" + income.toFixed(2);
    totalExpensesElement.textContent = "₹" + expenses.toFixed(2);
    balanceElement.textContent = "₹" + (income - expenses).toFixed(2);
}

// Category-wise expense summary
function updateCategorySummary() {
    categorySummary.innerHTML = "";

    const expenseTransactions = transactions.filter(
        item => item.type === "expense"
    );

    if (expenseTransactions.length === 0) {
        categorySummary.innerHTML =
            '<p class="empty-message">No expenses yet.</p>';
        return;
    }

    const categoryTotals = {};

    expenseTransactions.forEach(function(item) {
        if (!categoryTotals[item.category]) {
            categoryTotals[item.category] = 0;
        }

        categoryTotals[item.category] += item.amount;
    });

    const total = expenseTransactions.reduce(
        (sum, item) => sum + item.amount, 0
    );

    Object.entries(categoryTotals).forEach(function([category, amount]) {
        const percentage = (amount / total) * 100;

        const row = document.createElement("div");
        row.classList.add("category-row");

        const info = document.createElement("div");
        info.classList.add("category-info");

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("strong");
        value.textContent =
            "₹" + amount.toFixed(2) + " (" + percentage.toFixed(1) + "%)";

        info.append(name, value);

        const track = document.createElement("div");
        track.classList.add("progress-track");

        const bar = document.createElement("div");
        bar.classList.add("progress-bar");
        bar.style.width = percentage + "%";

        track.appendChild(bar);
        row.append(info, track);

        categorySummary.appendChild(row);
    });
}

// Edit and delete
transactionList.addEventListener("click", function(event) {
    const id = Number(event.target.dataset.id);

    if (event.target.classList.contains("delete-btn")) {
        transactions = transactions.filter(item => item.id !== id);

        if (editingId === id) {
            resetForm();
        }

        saveTransactions();
        updateAll();
    }

    if (event.target.classList.contains("edit-btn")) {
        const item = transactions.find(item => item.id === id);

        if (!item) return;

        descriptionInput.value = item.description;
        amountInput.value = item.amount;
        typeInput.value = item.type;
        categoryInput.value = item.category;
        dateInput.value = item.date;

        editingId = id;
        submitButton.textContent = "Update Transaction";
        formHeading.textContent = "Edit Transaction";

        form.scrollIntoView({ behavior: "smooth" });
    }
});

// Filter buttons
document.querySelectorAll(".filter-btn").forEach(function(button) {
    button.addEventListener("click", function() {
        document.querySelectorAll(".filter-btn").forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        currentFilter = button.dataset.filter;

        displayTransactions();
    });
});

// Search transactions
searchInput.addEventListener("input", function() {
    displayTransactions();
});

// Dark / Light mode
themeButton.addEventListener("click", function() {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    themeButton.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem("theme", isDark ? "dark" : "light");
});

// Restore saved theme
const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeButton.textContent = "☀️ Light Mode";
}

// Export CSV
exportButton.addEventListener("click", function() {
    if (transactions.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const rows = transactions.map(function(item) {
        return [
            item.description,
            item.amount,
            item.type,
            item.category,
            item.date
        ];
    });

    function escapeCSV(value) {
        return '"' + String(value).replace(/"/g, '""') + '"';
    }

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

// Update everything
function updateAll() {
    displayTransactions();
    updateSummary();
    updateCategorySummary();
}

// Initial page display
updateAll();
