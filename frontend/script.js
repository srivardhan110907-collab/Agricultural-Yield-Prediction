
// Preload background images
const farmerImage = new Image();
farmerImage.src = "https://images.unsplash.com/photo-1746106400271-9e268cfc7cf4?auto=format&fit=crop&w=2000&q=85";

const studentImage = new Image();
studentImage.src = "https://images.unsplash.com/photo-1761549850398-cd850cb5eb71?auto=format&fit=crop&w=2000&q=85";

const API_URL = "https://agricultural-yield-prediction-74z0.onrender.com";

// Select Farmer or Student dashboard
function selectUser(type) {

    document.getElementById("welcomeSection").style.display = "none";

    // Hide both dashboards first
    document.getElementById("predictionSection").style.display = "none";
    document.getElementById("studentSection").style.display = "none";

    // Change background
    document.body.classList.remove("farmer-bg", "student-bg");

    if (type === "farmer") {

        document.getElementById("predictionSection").style.display = "block";

        document.getElementById("userHeading").textContent =
            "Farmer - Crop Yield Prediction";

        document.body.classList.add("farmer-bg");

    } else if (type === "student") {

        document.getElementById("studentSection").style.display = "block";

        document.body.classList.add("student-bg");
    }

    window.scrollTo(0, 0);
}

// Load available areas and crops from FastAPI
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

        console.error(error);
    }
}

// Send details to the deployed Random Forest model
async function predictYield(event) {

    event.preventDefault();

    const result = document.getElementById("result");

    result.textContent = "Calculating your predicted yield...";

    const input = {
        area: document.getElementById("area").value,
        crop: document.getElementById("crop").value,
        year: Number(document.getElementById("year").value),
        area_harvested: Number(document.getElementById("areaHarvested").value)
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

// Initialize the website
document.addEventListener("DOMContentLoaded", () => {

    loadOptions();

    document.getElementById("predictionForm")
        .addEventListener("submit", predictYield);

});
