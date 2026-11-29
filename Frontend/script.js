
// ========================================
// FINTRACK - API CONFIGURATION
// ========================================

// Flask serves the frontend and backend on the same domain.
const API_URL = "/api/transactions";

const form = document.getElementById("expenseForm");
const transactionList = document.getElementById("transactionList");

const incomeDisplay = document.getElementById("income");
const expenseDisplay = document.getElementById("expense");
const balanceDisplay = document.getElementById("balance");

const transactionSearch =
    document.getElementById("transactionSearch");

const transactionTypeFilter =
    document.getElementById("transactionTypeFilter");

const transactionCategoryFilter =
    document.getElementById("transactionCategoryFilter");

let transactions = [];
let editingTransactionId = null;
let dashboardTransactions = [];
let monthlyBudget = 0;
let expenseTrendChart = null;


// ========================================
// CURRENCY FORMATTING
// ========================================

function formatCurrency(amount) {

    const currency =
        localStorage.getItem("fintrack_currency") || "INR";

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);

    } catch (error) {
        console.error("Currency formatting error:", error);

        return "₹" + (Number(amount) || 0).toFixed(2);
    }
}


// ========================================
// CHECK LOGIN SESSION
// ========================================

async function checkLogin() {

    try {

        const response = await fetch("/api/check-session", {
            method: "GET",
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return false;
        }

        const data = await response.json();

        if (!data.logged_in) {
            window.location.href = "login.html";
            return false;
        }

        const user = data.user;

        // Welcome heading

        const welcomeHeading =
            document.getElementById("welcomeHeading");

        if (welcomeHeading) {
            welcomeHeading.textContent =
                `Welcome back, ${user.name}! 👋`;
        }

        // Current date

        displayCurrentDate();

        // Topbar profile

        const topbarUserName =
            document.getElementById("topbarUserName");

        const topAvatar =
            document.getElementById("topAvatar");

        if (topbarUserName) {
            topbarUserName.textContent = user.name;
        }

        if (topAvatar) {
            topAvatar.textContent =
                user.name.charAt(0).toUpperCase();
        }

        // Profile section

        const profileName =
            document.getElementById("profileName");

        const profileEmail =
            document.getElementById("profileEmail");

        const profileAvatar =
            document.getElementById("profileAvatar");

        if (profileName) {
            profileName.textContent = user.name;
        }

        if (profileEmail) {
            profileEmail.textContent = user.email;
        }

        if (profileAvatar) {
            profileAvatar.textContent =
                user.name.charAt(0).toUpperCase();
        }

        // Settings section

        const settingsName =
            document.getElementById("settingsName");

        const settingsEmail =
            document.getElementById("settingsEmail");

        const settingsAvatar =
            document.getElementById("settingsAvatar");

        if (settingsName) {
            settingsName.textContent = user.name;
        }

        if (settingsEmail) {
            settingsEmail.textContent = user.email;
        }

        if (settingsAvatar) {
            settingsAvatar.textContent =
                user.name.charAt(0).toUpperCase();
        }

        return true;

    } catch (error) {

        console.error("Session check failed:", error);

        window.location.href = "login.html";

        return false;
    }
}


// ========================================
// DISPLAY CURRENT DATE
// ========================================

function displayCurrentDate() {

    const dateElement =
        document.getElementById("dashboardDate");

    if (dateElement) {

        const today = new Date();

        dateElement.textContent =
            today.toLocaleDateString("en-IN", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });
    }
}


// ========================================
// GET TODAY'S DATE
// ========================================

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// ========================================
// LOAD TRANSACTIONS FROM FLASK API
// ========================================

async function loadTransactions() {

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to fetch transactions");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid transaction response");
        }

        transactions = data;

        displayTransactions();

    } catch (error) {

        console.error("Database connection error:", error);

        alert(
            "Unable to load transactions. Please check your server connection."
        );
    }
}


// ========================================
// BUDGET PLANNER
// ========================================

function saveBudget() {

    const budgetInput =
        document.getElementById("monthlyBudget");

    const monthFilter =
        document.getElementById("monthFilter");

    if (!budgetInput || !monthFilter) return;

    const budgetValue = Number(budgetInput.value);

    const selectedMonth = monthFilter.value;

    if (!selectedMonth) {
        alert("Please select a month first.");
        return;
    }

    if (
        budgetInput.value.trim() === "" ||
        !Number.isFinite(budgetValue) ||
        budgetValue <= 0
    ) {
        alert("Please enter a valid budget amount.");
        return;
    }

    monthlyBudget = budgetValue;

    localStorage.setItem(
        "fintrack_budget_" + selectedMonth,
        monthlyBudget
    );

    updateBudgetPlanner();

    alert(
        "Budget saved successfully for " +
        selectedMonth +
        "!"
    );
}


// ========================================
// RESTORE MONTH FILTER AFTER REFRESH
// ========================================

function initializeMonthFilter() {

    const monthFilter =
        document.getElementById("monthFilter");

    if (!monthFilter) return;

    const today = new Date();

    const currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    const savedMonth =
        localStorage.getItem("fintrack_selected_month");

    const selectedMonth =
        savedMonth && /^\d{4}-\d{2}$/.test(savedMonth)
            ? savedMonth
            : currentMonth;

    monthFilter.value = selectedMonth;

    localStorage.setItem(
        "fintrack_selected_month",
        selectedMonth
    );
}


// ========================================
// UPDATE BUDGET PLANNER
// ========================================

function updateBudgetPlanner() {

    const budgetTotalElement =
        document.getElementById("budgetTotal");

    const budgetSpentElement =
        document.getElementById("budgetSpent");

    const budgetRemainingElement =
        document.getElementById("budgetRemaining");

    const budgetPercentageElement =
        document.getElementById("budgetPercentage");

    const budgetProgressFill =
        document.getElementById("budgetProgressFill");

    const budgetMessage =
        document.getElementById("budgetMessage");

    if (!budgetTotalElement) return;

    let totalSpent = 0;

    dashboardTransactions.forEach(transaction => {

        if (transaction.type === "expense") {

            totalSpent +=
                Number(transaction.amount) || 0;
        }
    });

    const remaining = monthlyBudget - totalSpent;

    const percentage = monthlyBudget > 0
        ? (totalSpent / monthlyBudget) * 100
        : 0;

    budgetTotalElement.textContent =
        formatCurrency(monthlyBudget);

    if (budgetSpentElement) {
        budgetSpentElement.textContent =
            formatCurrency(totalSpent);
    }

    if (budgetRemainingElement) {
        budgetRemainingElement.textContent =
            formatCurrency(remaining);
    }

    if (budgetPercentageElement) {
        budgetPercentageElement.textContent =
            percentage.toFixed(1) + "%";
    }

    if (budgetProgressFill) {
        budgetProgressFill.style.width =
            Math.min(percentage, 100) + "%";
    }

    if (!budgetMessage) return;

    if (monthlyBudget <= 0) {

        budgetMessage.textContent =
            "Set a budget to start tracking your spending.";

    } else if (percentage >= 100) {

        budgetMessage.textContent =
            "⚠️ Budget exceeded! You have spent more than your monthly limit.";

    } else if (percentage >= 80) {

        budgetMessage.textContent =
            "⚠️ Warning! You have used 80% or more of your monthly budget.";

    } else {

        budgetMessage.textContent =
            "✨ Great! Your spending is within your monthly budget.";
    }
}


// ========================================
// LOAD MONTHLY BUDGET
// ========================================

function loadMonthlyBudget() {

    const monthFilter =
        document.getElementById("monthFilter");

    const budgetInput =
        document.getElementById("monthlyBudget");

    if (!monthFilter || !budgetInput) return;

    const selectedMonth = monthFilter.value;

    if (!selectedMonth) {

        monthlyBudget = 0;

        budgetInput.value = "";

        updateBudgetPlanner();

        return;
    }

    const savedBudget = localStorage.getItem(
        "fintrack_budget_" + selectedMonth
    );

    monthlyBudget = savedBudget !== null
        ? Number(savedBudget)
        : 0;

    budgetInput.value = monthlyBudget > 0
        ? monthlyBudget
        : "";

    updateBudgetPlanner();
}


// ========================================
// UPDATE DASHBOARD TOTALS
// ========================================

function updateDashboard() {

    const monthFilter =
        document.getElementById("monthFilter");

    const selectedMonth =
        monthFilter ? monthFilter.value : "";

    if (selectedMonth) {

        dashboardTransactions = transactions.filter(
            transaction => {

                if (!transaction.date) return false;

                // API dates may be ISO strings or HTTP date strings
                // such as "Sun, 29 Nov 2026 00:00:00 GMT".
                // Parse the date and compare its UTC year/month.

                const parsedDate = new Date(transaction.date);

                if (Number.isNaN(parsedDate.getTime())) {
                    return false;
                }

                const transactionMonth =
                    parsedDate.getUTCFullYear() + "-" +
                    String(parsedDate.getUTCMonth() + 1).padStart(2, "0");

                return transactionMonth === selectedMonth;
            }
        );

    } else {

        dashboardTransactions = [...transactions];
    }

    let totalIncome = 0;
    let totalExpense = 0;

    dashboardTransactions.forEach(transaction => {

        const amount =
            Number(transaction.amount) || 0;

        if (transaction.type === "income") {

            totalIncome += amount;

        } else if (transaction.type === "expense") {

            totalExpense += amount;
        }
    });

    if (incomeDisplay) {
        incomeDisplay.textContent =
            formatCurrency(totalIncome);
    }

    if (expenseDisplay) {
        expenseDisplay.textContent =
            formatCurrency(totalExpense);
    }

    if (balanceDisplay) {
        balanceDisplay.textContent =
            formatCurrency(totalIncome - totalExpense);
    }

    updateFinancialInsights();

    updateExpenseTrendChart();

    updateCategoryAnalysis();

    updateBudgetPlanner();
}


// ========================================
// SEARCH AND FILTER TRANSACTIONS
// ========================================

function getFilteredTransactions() {

    const searchText = transactionSearch
        ? transactionSearch.value.trim().toLowerCase()
        : "";

    const selectedType = transactionTypeFilter
        ? transactionTypeFilter.value
        : "all";

    const selectedCategory = transactionCategoryFilter
        ? transactionCategoryFilter.value
        : "all";

    return transactions.filter(transaction => {

        const title = String(
            transaction.title || ""
        ).toLowerCase();

        const category = String(
            transaction.category || ""
        );

        const type = String(
            transaction.type || ""
        ).toLowerCase();

        const matchesSearch =
            title.includes(searchText);

        const matchesType =
            selectedType === "all" ||
            type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory;

        return (
            matchesSearch &&
            matchesType &&
            matchesCategory
        );
    });
}


// ========================================
// DISPLAY TRANSACTIONS
// ========================================

function displayTransactions() {

    if (!transactionList) return;

    transactionList.innerHTML = "";

    const filteredTransactions =
        getFilteredTransactions();

    if (filteredTransactions.length === 0) {

        const emptyMessage =
            document.createElement("li");

        emptyMessage.className =
            "empty-transactions";

        emptyMessage.textContent =
            transactions.length === 0
                ? "No transactions available. Add your first transaction!"
                : "No matching transactions found.";

        transactionList.appendChild(emptyMessage);

        updateDashboard();

        return;
    }

    filteredTransactions.forEach(transaction => {

        const li = document.createElement("li");

        const details = document.createElement("div");

        const title = document.createElement("strong");

        title.textContent = transaction.title || "";

        const info = document.createElement("small");

        info.textContent =
            `${transaction.category} · ${transaction.type}`;

        details.appendChild(title);

        details.appendChild(
            document.createElement("br")
        );

        details.appendChild(info);

        const amount = document.createElement("strong");

        const sign =
            transaction.type === "income" ? "+" : "-";

        amount.textContent =
            `${sign} ${formatCurrency(transaction.amount)}`;

        // EDIT BUTTON

        const editButton =
            document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className = "edit-btn";

        editButton.dataset.id = transaction.id;

        editButton.type = "button";

        // DELETE BUTTON

        const deleteButton =
            document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.dataset.id = transaction.id;

        deleteButton.type = "button";

        li.appendChild(details);

        li.appendChild(amount);

        li.appendChild(editButton);

        li.appendChild(deleteButton);

        transactionList.appendChild(li);
    });

    updateDashboard();
}


// ========================================
// SEARCH INPUT EVENT
// ========================================

if (transactionSearch) {

    transactionSearch.addEventListener("input", function () {

        displayTransactions();
    });
}


// ========================================
// TRANSACTION TYPE FILTER EVENT
// ========================================

if (transactionTypeFilter) {

    transactionTypeFilter.addEventListener("change", function () {

        displayTransactions();
    });
}


// ========================================
// CATEGORY FILTER EVENT
// ========================================

if (transactionCategoryFilter) {

    transactionCategoryFilter.addEventListener("change", function () {

        displayTransactions();
    });
}


// ========================================
// EDIT TRANSACTION
// ========================================

if (transactionList) {

    transactionList.addEventListener("click", function(event) {

        const button =
            event.target.closest(".edit-btn");

        if (!button) return;

        const id = Number(button.dataset.id);

        const transaction = transactions.find(
            item => Number(item.id) === id
        );

        if (!transaction) {

            alert("Transaction not found.");

            return;
        }

        editingTransactionId = id;

        document.getElementById("description").value =
            transaction.title;

        document.getElementById("amount").value =
            transaction.amount;

        document.getElementById("type").value =
            transaction.type;

        document.getElementById("category").value =
            transaction.category;

        const submitButton =
            form.querySelector('button[type="submit"]');

        submitButton.textContent =
            "Update Transaction";

        form.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    });
}


// ========================================
// ADD OR UPDATE TRANSACTION
// ========================================

if (form) {

    form.addEventListener("submit", async function(event) {

        event.preventDefault();

        const description =
            document.getElementById("description").value.trim();

        const amount =
            Number(document.getElementById("amount").value);

        const type =
            document.getElementById("type").value;

        const category =
            document.getElementById("category").value;

        // VALIDATION

        if (
            !description ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {

            alert(
                "Please enter a valid description and amount."
            );

            return;
        }

        // FIND EXISTING TRANSACTION

        const existingTransaction = transactions.find(
            item =>
                Number(item.id) ===
                Number(editingTransactionId)
        );

        // PREPARE TRANSACTION DATA

        const transactionData = {

            title: description,

            amount: amount,

            category: category,

            type: type,

            date: existingTransaction
                ? existingTransaction.date
                : getTodayDate()
        };

        try {

            let response;

            // UPDATE TRANSACTION

            if (editingTransactionId !== null) {

                response = await fetch(
                    `${API_URL}/${editingTransactionId}`,
                    {
                        method: "PUT",

                        credentials: "same-origin",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify(transactionData)
                    }
                );

            }

            // ADD NEW TRANSACTION

            else {

                response = await fetch(API_URL, {

                    method: "POST",

                    credentials: "same-origin",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(transactionData)
                });
            }

            // CHECK RESPONSE

            const result = await response.json();

            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Transaction operation failed"
                );
            }

            // SUCCESS MESSAGE

            if (editingTransactionId !== null) {

                alert("Transaction updated successfully!");

            } else {

                alert("Transaction added successfully!");
            }

            // RESET FORM

            editingTransactionId = null;

            form.reset();

            const submitButton =
                form.querySelector('button[type="submit"]');

            submitButton.textContent =
                "Add Transaction";

            // REFRESH TRANSACTIONS

            await loadTransactions();

        } catch (error) {

            console.error("Transaction error:", error);

            alert(
                "Transaction failed: " + error.message
            );
        }
    });
}


// ========================================
// DELETE TRANSACTION
// ========================================

if (transactionList) {

    transactionList.addEventListener("click", async function(event) {

        const button =
            event.target.closest(".delete-btn");

        if (!button) return;

        const id = Number(button.dataset.id);

        if (!confirm(
            "Are you sure you want to delete this transaction?"
        )) {
            return;
        }

        try {

            const response = await fetch(
                `${API_URL}/${id}`,
                {
                    method: "DELETE",

                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok) {

                throw new Error(
                    result.message || "Delete failed"
                );
            }

            alert("Transaction deleted successfully!");

            await loadTransactions();

        } catch (error) {

            console.error("Delete error:", error);

            alert(
                "Unable to delete transaction: " +
                error.message
            );
        }
    });
}


// ========================================
// LOGOUT FUNCTIONALITY
// ========================================

const logoutBtn =
    document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        try {

            const response = await fetch(
                "/api/logout",
                {
                    method: "POST",

                    credentials: "same-origin"
                }
            );

            if (response.ok) {

                window.location.href = "login.html";

            } else {

                alert(
                    "Logout failed. Please try again."
                );
            }

        } catch (error) {

            console.error("Logout error:", error);

            alert("Unable to connect to server.");
        }
    });
}


// ========================================
// SMART FINANCIAL INSIGHTS
// ========================================

function updateFinancialInsights() {

    const insightsElement =
        document.getElementById("financialInsights");

    if (!insightsElement) return;

    let totalIncome = 0;

    let totalExpense = 0;

    dashboardTransactions.forEach(transaction => {

        const amount =
            Number(transaction.amount) || 0;

        if (transaction.type === "income") {

            totalIncome += amount;

        } else if (transaction.type === "expense") {

            totalExpense += amount;
        }
    });

    if (totalIncome === 0 && totalExpense === 0) {

        insightsElement.innerHTML = `
            <p>Start adding transactions to receive financial insights.</p>
        `;

        return;
    }

    const spendingPercentage = totalIncome > 0
        ? (totalExpense / totalIncome) * 100
        : 100;

    let message = "";

    if (totalIncome === 0) {

        message =
            "Add income transactions to understand your spending ratio.";

    } else if (spendingPercentage <= 50) {

        message =
            "Great job! Your expenses are under control. Keep saving!";

    } else if (spendingPercentage <= 80) {

        message =
            "Your spending is moderate. Try to save more money.";

    } else {

        message =
            "Warning! Your expenses are high compared to your income. Reduce unnecessary spending.";
    }

    insightsElement.innerHTML = `
        <p><strong>Total Income:</strong> ${formatCurrency(totalIncome)}</p>

        <p><strong>Total Expenses:</strong> ${formatCurrency(totalExpense)}</p>

        <p><strong>Spending Percentage:</strong> ${spendingPercentage.toFixed(1)}%</p>

        <p>💡 ${message}</p>
    `;
}


// ========================================
// CATEGORY-WISE EXPENSE ANALYSIS
// ========================================

function updateCategoryAnalysis() {

    const categoryElement =
        document.getElementById("categoryAnalysis");

    if (!categoryElement) return;

    const expenses = dashboardTransactions.filter(
        transaction => transaction.type === "expense"
    );

    if (expenses.length === 0) {

        categoryElement.innerHTML = `
            <p class="category-empty">
                No expenses available. Add an expense to see your analysis.
            </p>
        `;

        return;
    }

    const categoryTotals = {};

    expenses.forEach(transaction => {

        const category =
            transaction.category || "Other";

        const amount =
            Number(transaction.amount) || 0;

        categoryTotals[category] =
            (categoryTotals[category] || 0) + amount;
    });

    const totalExpense =
        Object.values(categoryTotals).reduce(
            (sum, amount) => sum + amount,
            0
        );

    const sortedCategories =
        Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1]);

    const highestCategory =
        sortedCategories[0];

    categoryElement.innerHTML = "";

    const summary =
        document.createElement("p");

    summary.className = "category-empty";

    summary.textContent =
        `Highest spending: ${highestCategory[0]} (${formatCurrency(highestCategory[1])})`;

    categoryElement.appendChild(summary);

    sortedCategories.forEach(([category, amount]) => {

        const percentage = totalExpense > 0
            ? (amount / totalExpense) * 100
            : 0;

        const item =
            document.createElement("div");

        item.className = "category-item";

        item.innerHTML = `
            <div class="category-info">
                <span class="category-name"></span>
                <span class="category-amount"></span>
            </div>

            <div class="category-progress">
                <div class="category-progress-fill"></div>
            </div>

            <span class="category-percentage"></span>
        `;

        item.querySelector(".category-name").textContent =
            category;

        item.querySelector(".category-amount").textContent =
            formatCurrency(amount);

        item.querySelector(".category-progress-fill").style.width =
            percentage + "%";

        item.querySelector(".category-percentage").textContent =
            percentage.toFixed(1) + "% of total expenses";

        categoryElement.appendChild(item);
    });
}


// ========================================
// EXPENSE CATEGORY CHART
// ========================================

function updateExpenseTrendChart() {

    const canvas =
        document.getElementById("expenseTrendChart");

    if (!canvas || typeof Chart === "undefined") return;

    const expenses = dashboardTransactions.filter(
        transaction => transaction.type === "expense"
    );

    const categoryTotals = {};

    expenses.forEach(transaction => {

        const category =
            transaction.category || "Other";

        const amount =
            Number(transaction.amount) || 0;

        categoryTotals[category] =
            (categoryTotals[category] || 0) + amount;
    });

    const labels =
        Object.keys(categoryTotals);

    const values =
        Object.values(categoryTotals);

    const totalExpense =
        values.reduce((sum, amount) => sum + amount, 0);

    // Destroy the previous chart before creating a new one.

    if (expenseTrendChart) {

        expenseTrendChart.destroy();

        expenseTrendChart = null;
    }

    const ctx = canvas.getContext("2d");

    expenseTrendChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: labels,

            datasets: [{

                data: values,

                backgroundColor: [
                    "#D6B76C",
                    "#17243A",
                    "#E9D9B5",
                    "#B9A47A",
                    "#C5CBD3",
                    "#E8CD8B",
                    "#A7A18F"
                ],

                borderWidth: 3,

                borderColor: "#FFFDF8",

                hoverOffset: 8
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            rotation: -90,

            circumference: 180,

            cutout: "70%",

            plugins: {

                legend: {
                    display: true,
                    position: "bottom"
                }
            }
        },

        plugins: [{

            id: "centerTotal",

            afterDraw(chart) {

                const { ctx, chartArea } = chart;

                if (!chartArea) return;

                const centerX =
                    (chartArea.left + chartArea.right) / 2;

                const centerY =
                    chartArea.bottom - 10;

                ctx.save();

                ctx.textAlign = "center";

                ctx.fillStyle = "#17243A";

                ctx.font = "bold 20px DM Sans";

                ctx.fillText(
                    formatCurrency(totalExpense),
                    centerX,
                    centerY
                );

                ctx.restore();
            }
        }]
    });
}


// ========================================
// MONTHLY FILTER EVENT
// ========================================

const monthFilter =
    document.getElementById("monthFilter");

if (monthFilter) {

    monthFilter.addEventListener("change", function() {

        localStorage.setItem(
            "fintrack_selected_month",
            monthFilter.value
        );

        updateDashboard();

        loadMonthlyBudget();
    });
}


// ========================================
// BUDGET SAVE BUTTON EVENT
// ========================================

const saveBudgetBtn =
    document.getElementById("saveBudgetBtn");

if (saveBudgetBtn) {

    saveBudgetBtn.addEventListener(
        "click",
        saveBudget
    );
}


// ========================================
// SAVINGS GOALS
// ========================================

let savingsGoals = [];

try {

    savingsGoals = JSON.parse(
        localStorage.getItem("fintrack_savings_goals")
    ) || [];

} catch (error) {

    console.error(
        "Unable to load savings goals:",
        error
    );

    savingsGoals = [];
}


// ========================================
// SAVE SAVINGS GOALS
// ========================================

function saveSavingsGoals() {

    localStorage.setItem(
        "fintrack_savings_goals",
        JSON.stringify(savingsGoals)
    );
}


// ========================================
// CREATE A NEW SAVINGS GOAL
// ========================================

const savingsGoalForm =
    document.getElementById("savingsGoalForm");

const savingsGoalsContainer =
    document.getElementById("savingsGoalsContainer");

if (savingsGoalForm) {

    savingsGoalForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();

            const name =
                document.getElementById("goalName").value.trim();

            const target =
                Number(document.getElementById("goalTarget").value);

            const saved =
                Number(document.getElementById("goalSaved").value);

            if (
                !name ||
                !Number.isFinite(target) ||
                !Number.isFinite(saved) ||
                target <= 0 ||
                saved < 0 ||
                saved > target
            ) {

                alert(
                    "Please enter valid goal details. Saved amount cannot exceed the target."
                );

                return;
            }

            const goal = {

                id: Date.now(),

                name: name,

                target: target,

                saved: saved
            };

            savingsGoals.push(goal);

            saveSavingsGoals();

            displaySavingsGoals();

            savingsGoalForm.reset();

            document.getElementById("goalSaved").value = 0;

            alert("Savings goal created successfully!");
        }
    );
}


// ========================================
// DISPLAY SAVINGS GOALS
// ========================================

function displaySavingsGoals() {

    if (!savingsGoalsContainer) return;

    savingsGoalsContainer.innerHTML = "";

    const totalGoals = savingsGoals.length;

    const totalTarget =
        savingsGoals.reduce(
            (sum, goal) => sum + Number(goal.target),
            0
        );

    const totalSaved =
        savingsGoals.reduce(
            (sum, goal) => sum + Number(goal.saved),
            0
        );

    const totalGoalsElement =
        document.getElementById("totalSavingsGoals");

    const totalTargetElement =
        document.getElementById("totalSavingsTarget");

    const totalSavedElement =
        document.getElementById("totalSavingsAmount");

    if (totalGoalsElement) {
        totalGoalsElement.textContent = totalGoals;
    }

    if (totalTargetElement) {
        totalTargetElement.textContent =
            formatCurrency(totalTarget);
    }

    if (totalSavedElement) {
        totalSavedElement.textContent =
            formatCurrency(totalSaved);
    }

    if (savingsGoals.length === 0) {

        savingsGoalsContainer.innerHTML = `
            <p class="savings-empty">
                Create your first savings goal to get started.
            </p>
        `;

        return;
    }

    savingsGoals.forEach(function(goal) {

        const percentage = Math.min(
            (goal.saved / goal.target) * 100,
            100
        );

        const remaining = Math.max(
            goal.target - goal.saved,
            0
        );

        const isCompleted =
            goal.saved >= goal.target;

        const goalCard =
            document.createElement("div");

        goalCard.className = "savings-goal-card";

        goalCard.innerHTML = `
            <h3 class="goal-name"></h3>

            <p class="goal-target"></p>

            <p class="goal-saved"></p>

            <p class="goal-remaining"></p>

            <div class="savings-progress-track">
                <div class="savings-progress-fill"></div>
            </div>

            <p class="goal-percentage"></p>

            <div class="goal-status"></div>

            <div class="savings-goal-actions">

                <button
                    type="button"
                    class="add-saving-btn">
                    + Add Savings
                </button>

                <button
                    type="button"
                    class="delete-goal-btn">
                    Delete
                </button>

            </div>
        `;

        goalCard.querySelector(".goal-name").textContent =
            goal.name;

        goalCard.querySelector(".goal-target").textContent =
            "Target: " + formatCurrency(goal.target);

        goalCard.querySelector(".goal-saved").textContent =
            "Saved: " + formatCurrency(goal.saved);

        goalCard.querySelector(".goal-remaining").textContent =
            "Remaining: " + formatCurrency(remaining);

        goalCard.querySelector(".savings-progress-fill").style.width =
            percentage + "%";

        goalCard.querySelector(".goal-percentage").textContent =
            percentage.toFixed(1) + "% completed";

        const status =
            goalCard.querySelector(".goal-status");

        const addButton =
            goalCard.querySelector(".add-saving-btn");

        const deleteButton =
            goalCard.querySelector(".delete-goal-btn");

        if (isCompleted) {

            status.textContent =
                "🎉 Congratulations! Goal Achieved!";

            addButton.disabled = true;

            addButton.textContent =
                "Goal Completed";

        } else {

            status.textContent =
                `Keep saving! ${formatCurrency(remaining)} remaining.`;

            addButton.addEventListener(
                "click",
                function() {
                    addSavings(goal.id);
                }
            );
        }

        deleteButton.addEventListener(
            "click",
            function() {
                deleteSavingsGoal(goal.id);
            }
        );

        savingsGoalsContainer.appendChild(goalCard);
    });
}


// ========================================
// ADD MONEY TO A SAVINGS GOAL
// ========================================

function addSavings(goalId) {

    const goal = savingsGoals.find(
        item => item.id === goalId
    );

    if (!goal) return;

    const input = prompt(
        `Goal: ${goal.name}\n` +
        `Remaining: ${formatCurrency(goal.target - goal.saved)}\n\n` +
        "Enter the amount you want to save:"
    );

    if (input === null) return;

    const amount = Number(input);

    if (
        input.trim() === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert("Please enter a valid amount.");

        return;
    }

    if (goal.saved + amount > goal.target) {

        alert(
            "This amount exceeds your remaining goal amount."
        );

        return;
    }

    goal.saved += amount;

    saveSavingsGoals();

    displaySavingsGoals();

    alert("Savings added successfully!");
}


// ========================================
// DELETE A SAVINGS GOAL
// ========================================

function deleteSavingsGoal(goalId) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this savings goal?"
    );

    if (!confirmDelete) return;

    savingsGoals = savingsGoals.filter(
        goal => goal.id !== goalId
    );

    saveSavingsGoals();

    displaySavingsGoals();

    alert("Savings goal deleted successfully!");
}


// ========================================
// CURRENCY PREFERENCE
// ========================================

const currencySelect =
    document.getElementById("currencySelect");

function loadCurrencyPreference() {

    const savedCurrency =
        localStorage.getItem("fintrack_currency") || "INR";

    if (currencySelect) {
        currencySelect.value = savedCurrency;
    }
}

if (currencySelect) {

    currencySelect.addEventListener(
        "change",
        function() {

            localStorage.setItem(
                "fintrack_currency",
                currencySelect.value
            );

            updateDashboard();

            displayTransactions();

            displaySavingsGoals();

            alert(
                "Currency preference updated successfully!"
            );
        }
    );
}


// ========================================
// STANDARD LIGHT THEME
// ========================================

document.body.classList.remove("dark-mode");


// ========================================
// EXPORT TRANSACTIONS TO CSV
// ========================================

const exportTransactionsBtn =
    document.getElementById("exportTransactionsBtn");

if (exportTransactionsBtn) {

    exportTransactionsBtn.addEventListener(
        "click",
        function() {

            if (transactions.length === 0) {

                alert(
                    "No transactions available to export!"
                );

                return;
            }

            const headers = [
                "Description",
                "Amount",
                "Type",
                "Category",
                "Date"
            ];

            const rows = transactions.map(
                transaction => [
                    transaction.title,
                    transaction.amount,
                    transaction.type,
                    transaction.category,
                    transaction.date
                ]
            );

            const csvContent = [
                headers,
                ...rows
            ].map(row =>

                row.map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
                ).join(",")

            ).join("\n");

            const blob = new Blob(
                ["\uFEFF" + csvContent],
                {
                    type: "text/csv;charset=utf-8;"
                }
            );

            const url =
                URL.createObjectURL(blob);

            const link =
                document.createElement("a");

            link.href = url;

            link.download =
                "FinTrack_Transactions.csv";

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

            URL.revokeObjectURL(url);

            alert(
                "Transactions exported successfully!"
            );
        }
    );
}


// ========================================
// START FINTRACK APPLICATION
// ========================================

async function startApp() {

    loadCurrencyPreference();

    const isLoggedIn = await checkLogin();

    if (isLoggedIn) {

        initializeMonthFilter();

        await loadTransactions();

        loadMonthlyBudget();
    }
}


// ========================================
// DISPLAY SAVED SAVINGS GOALS
// ========================================

displaySavingsGoals();


// ========================================
// START APPLICATION
// ========================================

startApp();
