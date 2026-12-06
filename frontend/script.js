
// ======================================
// AGRICULTURAL YIELD PREDICTION WEBSITE
// ======================================

// Preload background images
const farmerImage = new Image();
farmerImage.src =
    "https://images.unsplash.com/photo-1746106400271-9e268cfc7cf4?auto=format&fit=crop&w=2000&q=85";

const studentImage = new Image();
studentImage.src =
    "https://images.unsplash.com/photo-1761549850398-cd850cb5eb71?auto=format&fit=crop&w=2000&q=85";

// Backend API
const API_URL =
    "https://agricultural-yield-prediction-74z0.onrender.com";

// Chart variables
let trendChartInstance = null;
let cropChartInstance = null;
let dashboardChartData = null;


// ======================================
// SELECT FARMER OR STUDENT
// ======================================

function selectUser(type) {

    document.getElementById("welcomeSection").style.display = "none";

    document.getElementById("predictionSection").style.display = "none";
    document.getElementById("studentSection").style.display = "none";

    document.body.classList.remove("farmer-bg", "student-bg");

    if (type === "farmer") {

        document.getElementById("predictionSection").style.display = "block";

        document.getElementById("userHeading").textContent =
            "Farmer - Crop Yield Prediction";

        document.body.classList.add("farmer-bg");

    } else if (type === "student") {

        document.getElementById("studentSection").style.display = "block";

        document.body.classList.add("student-bg");

        loadDashboardCharts();
    }

    window.scrollTo(0, 0);
}


// ======================================
// LOAD AREAS AND CROPS FROM API
// ======================================

async function loadOptions() {

    try {

        const [areaResponse, cropResponse] = await Promise.all([
            fetch(`${API_URL}/areas`),
            fetch(`${API_URL}/crops`)
        ]);

        if (!areaResponse.ok || !cropResponse.ok) {
            throw new Error("Could not load options");
        }

        const areaData = await areaResponse.json();
        const cropData = await cropResponse.json();

        const areaSelect = document.getElementById("area");
        const cropSelect = document.getElementById("crop");

        areaData.areas.forEach(area => {
            areaSelect.add(new Option(area, area));
        });

        cropData.crops.forEach(crop => {
            cropSelect.add(new Option(crop, crop));
        });

    } catch (error) {

        document.getElementById("result").textContent =
            "Unable to load crop and location options. Please refresh the page.";

        console.error("Options loading error:", error);
    }
}


// ======================================
// FARMER CROP YIELD PREDICTION
// ======================================

async function predictYield(event) {

    event.preventDefault();

    const result = document.getElementById("result");

    result.textContent = "Calculating your predicted yield...";

    const input = {
        area: document.getElementById("area").value,
        crop: document.getElementById("crop").value,
        year: Number(document.getElementById("year").value),
        area_harvested: Number(
            document.getElementById("areaHarvested").value
        )
    };

    try {

        const response = await fetch(`${API_URL}/predict`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(input)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Prediction failed");
        }

        result.textContent =
            `Predicted Yield: ${data.predicted_yield_kg_per_ha} kg/ha`;

    } catch (error) {

        result.textContent = "Error: " + error.message;
    }
}


// ======================================
// LOAD STUDENT DASHBOARD CHART DATA
// ======================================

async function loadDashboardCharts() {

    try {

        // Load data only once
        if (!dashboardChartData) {

            const response = await fetch("chart_data.json");

            if (!response.ok) {
                throw new Error("Could not load agricultural chart data.");
            }

            dashboardChartData = await response.json();
        }

        drawTrendChart(
            document.getElementById("trendCrop").value
        );

        drawCropComparisonChart();

        // Update chart when crop selection changes
        document.getElementById("trendCrop").onchange = function () {
            drawTrendChart(this.value);
        };

    } catch (error) {

        console.error("Dashboard chart error:", error);
    }
}


// ======================================
// PROFESSIONAL CROP TREND LINE CHART
// ======================================

function drawTrendChart(cropName) {

    const cropData = dashboardChartData.trends[cropName];

    if (!cropData) {
        console.error("Crop data not available:", cropName);
        return;
    }

    const ctx = document.getElementById("trendChart");

    if (trendChartInstance) {
        trendChartInstance.destroy();
    }

    trendChartInstance = new Chart(ctx, {

        type: "line",

        data: {

            labels: cropData.map(item => item.year),

            datasets: [{

                label: cropName + " Yield (kg/ha)",

                data: cropData.map(item => item.yield),

                borderColor: "#176b42",
                backgroundColor: "rgba(45, 128, 82, 0.12)",

                borderWidth: 3,
                fill: true,
                tension: 0.4,

                pointRadius: 0,
                pointHoverRadius: 6,
                pointHoverBackgroundColor: "#176b42",
                pointHoverBorderColor: "#ffffff",
                pointHoverBorderWidth: 2
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {

                legend: {
                    display: true,
                    position: "top",
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },

                title: {
                    display: true,
                    text: cropName + " Yield Trend (1961–2024)",
                    color: "#174c35",
                    font: {
                        size: 17,
                        weight: "bold"
                    },
                    padding: 15
                },

                tooltip: {
                    backgroundColor: "#103b29",
                    padding: 12,
                    displayColors: false,

                    callbacks: {
                        label: function(context) {
                            return "Yield: " +
                                context.parsed.y.toLocaleString() +
                                " kg/ha";
                        }
                    }
                }
            },

            scales: {

                x: {
                    title: {
                        display: true,
                        text: "Year"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Yield (kg/ha)"
                    },
                    grid: {
                        color: "#edf2ed"
                    }
                }
            }
        }
    });
}


// ======================================
// PROFESSIONAL CROP COMPARISON BAR CHART
// ======================================

function drawCropComparisonChart() {

    const comparisonData = dashboardChartData.comparison;

    const ctx = document.getElementById("cropChart");

    if (cropChartInstance) {
        cropChartInstance.destroy();
    }

    cropChartInstance = new Chart(ctx, {

        type: "bar",

        data: {

            labels: comparisonData.map(item => item.crop),

            datasets: [{

                label: "Yield (kg/ha)",

                data: comparisonData.map(item => item.yield),

                backgroundColor: [
                    "#174c35",
                    "#28764b",
                    "#419566",
                    "#70b77e",
                    "#a4d49b"
                ],

                borderRadius: 9,
                borderSkipped: false,
                maxBarThickness: 65
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                title: {
                    display: true,
                    text: "Global Crop Yield Comparison - " +
                        dashboardChartData.latest_common_year,

                    color: "#174c35",

                    font: {
                        size: 17,
                        weight: "bold"
                    },

                    padding: 20
                },

                tooltip: {
                    backgroundColor: "#103b29",
                    padding: 12,

                    callbacks: {
                        label: function(context) {
                            return "Yield: " +
                                context.parsed.y.toLocaleString() +
                                " kg/ha";
                        }
                    }
                }
            },

            scales: {

                x: {
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: "Crop"
                    }
                },

                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Yield (kg/ha)"
                    },
                    grid: {
                        color: "#edf2ed"
                    }
                }
            }
        }
    });
}


// ======================================
// INITIALIZE WEBSITE
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    loadOptions();

    document.getElementById("predictionForm")
        .addEventListener("submit", predictYield);

});
