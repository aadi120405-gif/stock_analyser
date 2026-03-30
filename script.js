// Go to input page
function startApp() {
    window.location.href = "input.html";
}

// Navigation
function goBack() {
    window.history.back();
}

function goHome() {
    window.location.href = "index.html";
}

// ---------------- STOCK INPUT ----------------

function generateInputs() {
    let count = document.getElementById("stockCount").value;

    if (count < 1 || count > 10) {
        alert("Enter between 1 and 10 stocks");
        return;
    }

    let container = document.getElementById("stockInputs");
    container.innerHTML = "";

    for (let i = 1; i <= count; i++) {
        let input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Enter Stock " + i;
        input.className = "stock-box";
        container.appendChild(input);
    }

    document.getElementById("extraOptions").style.display = "block";
}

function submitData() {
    let stocks = document.querySelectorAll(".stock-box");
    let stockNames = [];

    stocks.forEach(input => stockNames.push(input.value));

    let obsType = document.getElementById("obsType").value;

    localStorage.setItem("stocks", JSON.stringify(stockNames));
    localStorage.setItem("obsType", obsType);

    window.location.href = "observation.html";
}

// ---------------- OBSERVATION ----------------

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

    let header = "<tr><th>Observation</th>";
    stocks.forEach(stock => header += `<th>${stock}</th>`);
    header += "</tr>";

    table.innerHTML += header;

    for (let i = 1; i <= obsCount; i++) {
        let label = (obsType === "hourly") ? `Hour ${i}` : `Day ${i}`;
        let row = `<tr><td>${label}</td>`;

        stocks.forEach((stock, j) => {
            row += `<td>
                <input type="number" class="obsInput" 
                data-stock="${j}">
            </td>`;
        });

        row += "</tr>";
        table.innerHTML += row;
    }

    container.appendChild(table);
    document.getElementById("analyzeBtn").style.display = "block";
}

function analyzeData() {
    let inputs = document.querySelectorAll(".obsInput");
    let stocks = JSON.parse(localStorage.getItem("stocks"));

    let data = Array(stocks.length).fill().map(() => []);

    inputs.forEach(input => {
        let stockIndex = input.getAttribute("data-stock");
        data[stockIndex].push(parseFloat(input.value));
    });

    localStorage.setItem("priceData", JSON.stringify(data));
    window.location.href = "returns.html";
}

// ---------------- RETURNS ----------------

function loadReturnsPage() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));

    let buttonDiv = document.getElementById("stockButtons");
    buttonDiv.innerHTML = "";

    stocks.forEach((stock, index) => {
        let btn = document.createElement("button");
        btn.innerText = stock;
        btn.onclick = () => showReturns(index);
        buttonDiv.appendChild(btn);
    });

    showReturns(0);
}

function showReturns(stockIndex) {
    let prices = JSON.parse(localStorage.getItem("priceData"));
    let obsType = localStorage.getItem("obsType");

    let stockPrices = prices[stockIndex];
    let returns = [];

    for (let i = 1; i < stockPrices.length; i++) {
        returns.push((stockPrices[i] - stockPrices[i - 1]) / stockPrices[i - 1]);
    }

    let container = document.getElementById("returnsTable");
    container.innerHTML = "";

    let table = document.createElement("table");
    table.className = "data-table";

    table.innerHTML = "<tr><th>Observation</th><th>Return</th></tr>";

    returns.forEach((r, i) => {
        let label = (obsType === "hourly") ? `Hour ${i+1}` : `Day ${i+1}`;
        table.innerHTML += `<tr><td>${label}</td><td>${r.toFixed(4)}</td></tr>`;
    });

    container.appendChild(table);
}

if (window.location.pathname.includes("returns.html")) {
    loadReturnsPage();
}

// ---------------- STATISTICS ----------------

// Skewness
function calculateSkewness(data, mean, std) {
    let n = data.length;
    let sum = 0;
    for (let i = 0; i < n; i++) {
        sum += Math.pow((data[i] - mean) / std, 3);
    }
    return sum / n;
}

// Kurtosis
function calculateKurtosis(data, mean, std) {
    let n = data.length;
    let sum = 0;
    for (let i = 0; i < n; i++) {
        sum += Math.pow((data[i] - mean) / std, 4);
    }
    return (sum / n) - 3;
}

// ---------------- DEEP ANALYSIS ----------------

function deepAnalysis() {
    let stocks = JSON.parse(localStorage.getItem("stocks"));
    let prices = JSON.parse(localStorage.getItem("priceData"));

    let results = [];

    for (let i = 0; i < stocks.length; i++) {
        let stockPrices = prices[i];
        let returns = [];

        for (let j = 1; j < stockPrices.length; j++) {
            returns.push((stockPrices[j] - stockPrices[j - 1]) / stockPrices[j - 1]);
        }

        let mean = returns.reduce((a,b)=>a+b,0) / returns.length;
        let variance = returns.reduce((a,b)=>a+Math.pow(b-mean,2),0)/returns.length;
        let std = Math.sqrt(variance);

        let probLoss = returns.filter(r => r < 0).length / returns.length;

        let rf = 0.05 / 252;
        let sharpe = std === 0 ? 0 : (mean - rf) / std;

        let z = 1.65;
        let var95 = mean - z * std;

        let losses = returns.filter(r => r < var95);
        let cvar = losses.length > 0 ? losses.reduce((a,b)=>a+b,0)/losses.length : 0;

        let peak = stockPrices[0];
        let mdd = 0;

        stockPrices.forEach(p => {
            if (p > peak) peak = p;
            let dd = (peak - p) / peak;
            if (dd > mdd) mdd = dd;
        });

        let skew = std === 0 ? 0 : calculateSkewness(returns, mean, std);
        let kurt = std === 0 ? 0 : calculateKurtosis(returns, mean, std);

        results.push({
            stock: stocks[i],
            mean, variance, std, sharpe,
            var95, cvar, mdd,
            probLoss, skew, kurt
        });
    }

    showAnalysis(results);
    showBestStockExplanation(results);
}

// ---------------- TABLE ----------------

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
        <th>Skew</th>
        <th>Kurt</th>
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
            <td>${r.mdd.toFixed(4)}</td>
            <td>${(r.probLoss*100).toFixed(2)}%</td>
            <td>${r.skew.toFixed(4)}</td>
            <td>${r.kurt.toFixed(4)}</td>
        </tr>
        `;
    });

    container.appendChild(table);
}

function showBestStockExplanation(results) {
    let container = document.getElementById("bestStockBox");

    let best = results.reduce((a, b) => (b.sharpe > a.sharpe ? b : a));

    let html = `<h3>Best Stock: ${best.stock}</h3><ul>`;
    let hasReason = false;

    results.forEach(r => {
        if (r.stock !== best.stock) {

            if (best.sharpe > r.sharpe) {
                html += `<li>Higher Sharpe Ratio than ${r.stock}</li>`;
                hasReason = true;
            } else {
                html += `<li>Comparable Sharpe Ratio with ${r.stock}</li>`;
                hasReason = true;
            }

            if (best.std < r.std) {
                html += `<li>Lower risk (Std Dev) than ${r.stock}</li>`;
                hasReason = true;
            } else {
                html += `<li>Similar risk level as ${r.stock}</li>`;
                hasReason = true;
            }

            if (best.probLoss < r.probLoss) {
                html += `<li>Lower probability of loss than ${r.stock}</li>`;
                hasReason = true;
            }

            if (best.mean > r.mean) {
                html += `<li>Higher average return than ${r.stock}</li>`;
                hasReason = true;
            }
        }
    });

    // ✅ fallback (VERY IMPORTANT)
    if (!hasReason) {
        html += `<li>Overall better performance based on combined metrics</li>`;
    }

    html += "</ul>";

    container.innerHTML = html;
}
