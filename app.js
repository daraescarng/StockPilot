
const $ = id => document.getElementById(id);

const currency = amount =>
    new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(amount);

function getData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(window.stockpilotKey(key)) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function localDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function initializeDashboard() {
    const products = getData("stockpilot-products");
    const sales = getData("stockpilot-sales");

    const today = localDate();

    const todaysSales = sales.filter(sale =>
        sale.date === today
    );

    const revenue = todaysSales.reduce(
        (sum, sale) => sum + (Number(sale.totalCents ?? (Number(sale.total) * 100)) / 100 || 0), 0
    );

    $("revenue").textContent = currency(revenue);
    $("transactions").textContent = todaysSales.length;
    $("product-count").textContent = products.length;

    $("low-stock").textContent = products.filter(product =>
        Number(product.stock) <= Number(product.lowStock ?? 5)
    ).length;

    renderChart(sales);
    renderRecentSales(sales);
}

function renderChart(sales) {
    const chart = $("sales-chart");
    if (!chart) return;

    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const key = localDate(date);

        const total = sales
            .filter(sale => sale.date === key)
            .reduce((sum, sale) =>
                sum + (Number(sale.totalCents ?? (Number(sale.total) * 100)) / 100 || 0), 0
            );

        days.push({
            label: date.toLocaleDateString("en-PH", {
                weekday: "short"
            }),
            total
        });
    }

    const maximum = Math.max(1, ...days.map(day => day.total));

    chart.replaceChildren();

    days.forEach(day => {
        const column = document.createElement("div");
        column.className = "chart-column";

        const track = document.createElement("div");
        track.className = "bar-track";

        const bar = document.createElement("div");
        bar.className = "bar";
        bar.style.height = `${Math.max(0, day.total / maximum * 100)}%`;
        bar.title = currency(day.total);

        const label = document.createElement("small");
        label.textContent = day.label;

        const value = document.createElement("small");
        value.className = "chart-value";
        value.textContent = currency(day.total);
        track.append(bar);
        column.append(value, track, label);
        chart.append(column);
    });
}

function renderRecentSales(sales) {
    const table = $("recent-sales");
    if (!table) return;

    table.replaceChildren();

    if (!sales.length) {
        const row = table.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 5;
        cell.className = "empty-state";
        cell.textContent = "No transactions yet. Start your first sale!";
        return;
    }

    sales.slice(-5).reverse().forEach(sale => {
        const row = table.insertRow();

        [
            sale.id,
            sale.date,
            sale.method,
            currency(Number(sale.totalCents ?? (Number(sale.total) * 100)) / 100 || 0),
            "Completed"
        ].forEach(value => {
            row.insertCell().textContent = value ?? "—";
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {

    if (localStorage.getItem("stockpilot-theme") === "dark") {
        document.body.classList.add("dark");
    }

    $("theme-toggle")?.addEventListener("click", () => {
        document.body.classList.toggle("dark");

        localStorage.setItem(
            "stockpilot-theme",
            document.body.classList.contains("dark")
                ? "dark"
                : "light"
        );
    });

    $("menu-toggle")?.addEventListener("click", () => {
        $("sidebar")?.classList.toggle("open");
    });

    document.querySelector(".main")?.addEventListener("click", event => {
        if (!event.target.closest("#menu-toggle")) {
            $("sidebar")?.classList.remove("open");
        }
    });

    if ($("current-date")) {
        $("current-date").textContent =
            new Date().toLocaleDateString("en-PH", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            });
    }

    if ($("revenue")) {
        initializeDashboard();
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }
});
