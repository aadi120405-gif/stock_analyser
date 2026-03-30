// Go to input page
function startApp() {
    window.location.href = "input.html";
}

// Back button
function goBack() {
    window.history.back();
}

// Home button
function goHome() {
    window.location.href = "index.html";
}

// Handle stock count
function goNext() {
    let count = document.getElementById("stockCount").value;

    if (count < 1 || count > 10) {
        alert("Enter between 1 and 10 stocks");
        return;
    }

    alert("You selected " + count + " stocks");
}

function generateInputs() {
    let count = document.getElementById("stockCount").value;

    if (count < 1 || count > 10) {
        alert("Enter between 1 and 10 stocks");
        return;
    }

    let container = document.getElementById("stockInputs");
    container.innerHTML = ""; // clear previous

    for (let i = 1; i <= count; i++) {
        let input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Enter Stock " + i + " (Example: RELIANCE)";
        input.className = "stock-box";

        container.appendChild(input);
    }

    // Show observation options
    document.getElementById("extraOptions").style.display = "block";
}

function submitData() {
    let stocks = document.querySelectorAll(".stock-box");
    let stockNames = [];

    stocks.forEach(input => {
        stockNames.push(input.value);
    });

    let obsType = document.getElementById("obsType").value;

    // Save data (important)
    localStorage.setItem("stocks", JSON.stringify(stockNames));
    localStorage.setItem("obsType", obsType);

    // Go to next page
    window.location.href = "observation.html";
}

function goToData() {
    let obsCount = document.getElementById("obsCount").value;

    if (obsCount < 1) {
        alert("Enter valid number of observations");
        return;
    }

    localStorage.setItem("obsCount", obsCount);

    generateTable();
}

function generateTable() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let obsCount = parseInt(localStorage.getItem("obsCount"));
    let obsType = localStorage.getItem("obsType");

    let container = document.getElementById("tableContainer");
    container.innerHTML = "";

    let table = document.createElement("table");
    table.className = "data-table";

    // Header row
    let header = "<tr><th>Observation</th>";

    stocks.forEach(stock => {
        header += `<th>${stock}</th>`;
    });

    header += "</tr>";
    table.innerHTML += header;

    // Rows
    for (let i = 1; i <= obsCount; i++) {
        let row = "<tr>";

        // Label based on type
        let label = (obsType === "hourly") ? `Hour ${i}` : `Day ${i}`;

        row += `<td>${label}</td>`;

        stocks.forEach((stock, j) => {
            row += `<td>
                <input type="number" class="obsInput" 
                data-stock="${j}" data-index="${i}">
            </td>`;
        });

        row += "</tr>";
        table.innerHTML += row;
    }

    container.appendChild(table);

    // Show analyze button
    document.getElementById("analyzeBtn").style.display = "block";
}

function analyzeData() {
    let inputs = document.querySelectorAll(".obsInput");
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let obsCount = parseInt(localStorage.getItem("obsCount"));

    let data = Array(stocks.length).fill().map(() => []);

    inputs.forEach(input => {
        let stockIndex = input.getAttribute("data-stock");
        data[stockIndex].push(parseFloat(input.value));
    });

    // Save data
    localStorage.setItem("priceData", JSON.stringify(data));

    // Go to returns page
    window.location.href = "returns.html";
}

function loadReturnsPage() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let prices = JSON.parse(localStorage.getItem("priceData"));
    let obsType = localStorage.getItem("obsType");

    let buttonDiv = document.getElementById("stockButtons");
    buttonDiv.innerHTML = "";

    // Create buttons
    stocks.forEach((stock, index) => {
        let btn = document.createElement("button");
        btn.innerText = stock;
        btn.onclick = () => showReturns(index);

        buttonDiv.appendChild(btn);
    });

    // Show first stock by default
    showReturns(0);
}

function showReturns(stockIndex) {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let prices = JSON.parse(localStorage.getItem("priceData"));
    let obsType = localStorage.getItem("obsType");

    let stockPrices = prices[stockIndex];
    let returns = [];

    for (let i = 1; i < stockPrices.length; i++) {
        let r = (stockPrices[i] - stockPrices[i - 1]) / stockPrices[i - 1];
        returns.push(r);
    }

    let container = document.getElementById("returnsTable");
    container.innerHTML = "";

    let table = document.createElement("table");
    table.className = "data-table";

    let header = "<tr><th>Observation</th><th>Return</th></tr>";
    table.innerHTML += header;

    for (let i = 0; i < returns.length; i++) {
        let label = (obsType === "hourly") ? `Hour ${i+1}` : `Day ${i+1}`;

        table.innerHTML += `
            <tr>
                <td>${label}</td>
                <td>${returns[i].toFixed(4)}</td>
            </tr>
        `;
    }

    container.appendChild(table);
}

if (window.location.pathname.includes("returns.html")) {
    loadReturnsPage();
}

function deepAnalysis() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let prices = JSON.parse(localStorage.getItem("priceData"));

    let results = [];

    for (let i = 0; i < stocks.length; i++) {
        let stockPrices = prices[i];
        let returns = [];

        // Calculate returns
        for (let j = 1; j < stockPrices.length; j++) {
            let r = (stockPrices[j] - stockPrices[j - 1]) / stockPrices[j - 1];
            returns.push(r);
        }

        // Mean
        let mean = returns.reduce((a, b) => a + b, 0) / returns.length;

        // Variance
        let variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;

        // Std Dev
        let std = Math.sqrt(variance);

        // Probability of loss
        let probLoss = returns.filter(r => r < 0).length / returns.length;

        // 🔥 Sharpe Ratio
        let rf = 0.05 / 252;
        let sharpe = (mean - rf) / std;

        // 🔥 VaR (95%)
        let z = 1.65;
        let var95 = mean - z * std;

        // 🔥 CVaR
        let losses = returns.filter(r => r < var95);
        let cvar = losses.length > 0 
            ? losses.reduce((a,b)=>a+b,0)/losses.length 
            : 0;

        // 🔥 Max Drawdown
        let peak = stockPrices[0];
        let maxDrawdown = 0;

        for (let price of stockPrices) {
            if (price > peak) peak = price;
            let drawdown = (peak - price) / peak;
            if (drawdown > maxDrawdown) maxDrawdown = drawdown;
        }

        results.push({
            stock: stocks[i],
            mean,
            variance,
            std,
            sharpe,
            var95,
            cvar,
            maxDrawdown,
            probLoss
        });
        showAnalysis(results);
        showBestStockExplanation(results);
    }

    showAnalysis(results);

    // 🔥 Best Stock Logic
    let best = results.reduce((a, b) => (b.sharpe > a.sharpe ? b : a));
}

function showAnalysis(results) {
    let container = document.getElementById("analysisTable");
    container.innerHTML = "";

    let table = document.createElement("table");
    table.className = "data-table";

    table.innerHTML = `
        <tr>
            <th>Stock</th>
            <th>Mean</th>
            <th>Variance</th>
            <th>Std Dev</th>
            <th>Sharpe</th>
            <th>VaR</th>
            <th>CVaR</th>
            <th>MDD</th>
            <th>Prob Loss</th>
        </tr>
    `;

    results.forEach(r => {
        table.innerHTML += `
            <tr>
                <td>${r.stock}</td>
                <td>${r.mean.toFixed(4)}</td>
                <td>${r.variance.toFixed(4)}</td>
                <td>${r.std.toFixed(4)}</td>
                <td>${r.sharpe.toFixed(4)}</td>
                <td>${r.var95.toFixed(4)}</td>
                <td>${r.cvar.toFixed(4)}</td>
                <td>${r.maxDrawdown.toFixed(4)}</td>
                <td>${(r.probLoss * 100).toFixed(2)}%</td>
            </tr>
        `;
    });

    container.appendChild(table);
}

function showBestStockExplanation(results) {
    let best = results.reduce((a, b) => (b.sharpe > a.sharpe ? b : a));

    let explanation = `<h3>Best Stock: ${best.stock}</h3><ul>`;

    results.forEach(r => {
        if (r.stock !== best.stock) {

            // Sharpe
            if (best.sharpe > r.sharpe) {
                explanation += `<li>Higher Sharpe Ratio than ${r.stock}</li>`;
            } else {
                explanation += `<li>Comparable Sharpe Ratio with ${r.stock}</li>`;
            }

            // Risk (Std Dev)
            if (best.std < r.std) {
                explanation += `<li>Lower risk (Std Dev) than ${r.stock}</li>`;
            } else if (best.std === r.std) {
                explanation += `<li>Similar risk level as ${r.stock}</li>`;
            }

            // Probability of loss
            if (best.probLoss < r.probLoss) {
                explanation += `<li>Lower probability of loss than ${r.stock}</li>`;
            }

            // Mean return
            if (best.mean > r.mean) {
                explanation += `<li>Higher average return than ${r.stock}</li>`;
            }
        }
    });

    explanation += `</ul>`;

    document.getElementById("bestStockBox").innerHTML = explanation;
}

function goToGraph() {
    window.location.href = "graph.html";
}

function loadGraphPage() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let prices = JSON.parse(localStorage.getItem("priceData"));

    let select = document.getElementById("stockSelect");

    // Fill dropdown
    stocks.forEach((stock, index) => {
        let option = document.createElement("option");
        option.value = index;
        option.text = stock;
        select.appendChild(option);
    });

    drawGraph();
}

function drawGraph() {
    let prices = JSON.parse(localStorage.getItem("priceData"));
    let index = document.getElementById("stockSelect").value;

    let price = prices[index];
let data = [];

for (let i = 1; i < price.length; i++) {
    data.push((price[i] - price[i-1]) / price[i-1]);
};

    let labels = data.map((_, i) => "Obs " + (i+1));

    let ctx = document.getElementById("myChart").getContext("2d");

    if (window.chart) {
        window.chart.destroy();
    }

   window.chart = new Chart(ctx, {
    type: "line",
    data: {
        labels: labels,
        datasets: [{
            label: "Price",
            data: data,
            fill: false,
            tension: 0.2
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false   // ✅ VERY IMPORTANT
    }
});
}

if (window.location.pathname.includes("graph.html")) {
    loadGraphPage();
}