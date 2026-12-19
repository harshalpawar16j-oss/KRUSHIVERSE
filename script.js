
/* ==========================================
   KRUSHIVERSE - SMART FARMING APPLICATION
   Frontend demo with live weather and
   simulated hardware sensor readings.
========================================== */

const $ = id => document.getElementById(id);

let farm = {
  name: "Farmer",
  location: "Nagpur",
  area: 2,
  unit: "acres",
  soil: "black",
  water: "borewell"
};

let sensors = {
  ph: 6.8,
  moisture: 42,
  temperature: 27,
  nitrogen: 65,
  phosphorus: 48,
  potassium: 72
};

let irrigation = {
  drip: false,
  sprinkler: false,
  fogger: false
};

let language = "en";

/* ==========================================
   NOTIFICATION
========================================== */

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");

  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    element.classList.remove("show");
  }, 2800);
}

/* ==========================================
   FARM PROFILE
========================================== */

function saveFarm() {
  $("sidebarFarmer").textContent = farm.name;
  $("sidebarVillage").textContent = farm.location;

  const areaText = `${farm.area} ${farm.unit}`;

  $("irrigationArea").textContent = areaText;
  $("waterArea").textContent = areaText;

  $("waterSourceDisplay").textContent =
    farm.water.charAt(0).toUpperCase() + farm.water.slice(1);

  // Convert hectares to acres for internal area estimates.
  const acres = farm.unit === "hectares"
    ? farm.area * 2.47105
    : farm.area;

  // Illustrative water demand, not a crop-specific prescription.
  const estimatedWater = Math.round(acres * 2500);

  $("waterTarget").textContent =
    estimatedWater.toLocaleString("en-IN") + " L/day";

  $("dailyWater").textContent =
    estimatedWater.toLocaleString("en-IN") + " L";

  localStorage.setItem("krushiverseFarm", JSON.stringify(farm));

  updateCropRecommendations();
}

$("farmForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("farmerName").value.trim();
  const location = $("farmLocation").value.trim();
  const area = Number($("farmArea").value);

  if (!name || !location || !Number.isFinite(area) || area <= 0) {
    toast("Please enter valid farm details.");
    return;
  }

  farm = {
    name,
    location,
    area,
    unit: $("areaUnit").value,
    soil: $("soilType").value,
    water: $("waterSource").value
  };

  saveFarm();
  toast("Farm profile saved successfully!");

  loadWeather();
});

function loadSavedFarm() {
  try {
    const saved = JSON.parse(localStorage.getItem("krushiverseFarm"));

    if (saved && saved.name && saved.location) {
      farm = saved;

      $("farmerName").value = farm.name;
      $("farmLocation").value = farm.location;
      $("farmArea").value = farm.area;
      $("areaUnit").value = farm.unit;
      $("soilType").value = farm.soil;
      $("waterSource").value = farm.water;
    }
  } catch (error) {
    console.warn("No saved farm profile found.");
  }

  saveFarm();
}

/* ==========================================
   WEATHER INTELLIGENCE
   Uses Open-Meteo public APIs.
   Internet connection required.
========================================== */

async function loadWeather() {
  const status = $("weatherStatus");

  status.textContent = "Finding your location...";

  try {
    const placeURL =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(farm.location)}&count=1&language=en&format=json`;

    const placeResponse = await fetch(placeURL);

    if (!placeResponse.ok) {
      throw new Error("Location search failed.");
    }

    const placeData = await placeResponse.json();

    if (!placeData.results || !placeData.results.length) {
      throw new Error("Location not found. Check your village or city name.");
    }

    const place = placeData.results[0];

    const weatherURL =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`;

    status.textContent = "Fetching local weather...";

    const weatherResponse = await fetch(weatherURL);

    if (!weatherResponse.ok) {
      throw new Error("Weather service unavailable.");
    }

    const data = await weatherResponse.json();

    displayWeather(data, place);

    status.textContent =
      "Live weather successfully updated from Open-Meteo.";

  } catch (error) {
    status.textContent = error.message;
    toast("Weather unavailable. Check your internet connection.");
    console.error(error);
  }
}

function getWeatherDescription(code) {
  const descriptions = {
    0: "Clear sky ☀️",
    1: "Mainly clear 🌤",
    2: "Partly cloudy ⛅",
    3: "Overcast ☁️",
    45: "Foggy 🌫",
    48: "Foggy conditions 🌫",
    51: "Light drizzle 🌦",
    53: "Drizzle 🌧",
    55: "Heavy drizzle 🌧",
    61: "Light rain 🌧",
    63: "Moderate rain 🌧",
    65: "Heavy rain 🌧",
    71: "Light snowfall",
    73: "Snowfall",
    75: "Heavy snowfall",
    80: "Rain showers 🌦",
    81: "Rain showers 🌧",
    82: "Heavy showers ⛈",
    95: "Thunderstorm ⛈",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm"
  };

  return descriptions[code] || "Weather conditions recorded";
}

function displayWeather(data, place) {
  const current = data.current;
  const daily = data.daily;

  $("weatherLocation").textContent =
    `${place.name}, ${place.admin1 || ""}, ${place.country}`;

  $("weatherTemp").textContent =
    `${Math.round(current.temperature_2m)}°C`;

  $("weatherCondition").textContent =
    getWeatherDescription(current.weather_code);

  $("weatherDescription").textContent =
    "Current local weather conditions";

  $("temperature").textContent =
    `${Math.round(current.temperature_2m)}°C`;

  $("humidity").textContent =
    `${current.relative_humidity_2m}%`;

  $("windSpeed").textContent =
    `${current.wind_speed_10m} km/h`;

  $("feelsLike").textContent =
    `${Math.round(current.apparent_temperature)}°C`;

  const rain = daily.precipitation_probability_max[0] ?? 0;
  $("rainChance").textContent = `${rain}%`;

  renderForecast(daily);

  // Update soil temperature estimate only in demo mode.
  // Real soil temperature must come from a soil sensor.
}

function renderForecast(daily) {
  const container = $("forecast");
  container.innerHTML = "";

  daily.time.forEach((date, index) => {
    const day = new Date(date + "T12:00:00");

    const name = index === 0
      ? "Today"
      : day.toLocaleDateString("en-IN", { weekday: "short" });

    const max = Math.round(daily.temperature_2m_max[index]);
    const min = Math.round(daily.temperature_2m_min[index]);
    const rain = daily.precipitation_probability_max[index];

    const card = document.createElement("div");
    card.className = "forecast-day";

    card.innerHTML = `
      <span>${name}</span>
      <strong>${max}° / ${min}°</strong>
      <small>🌧 ${rain ?? 0}% rain</small>
    `;

    container.appendChild(card);
  });
}

$("weatherBtn").addEventListener("click", loadWeather);

/* ==========================================
   SIMULATED SOIL SENSOR SYSTEM
========================================== */

function updateSoilDisplay() {
  $("phValue").textContent = sensors.ph.toFixed(1);
  $("soilPh").textContent = sensors.ph.toFixed(1);

  $("moisture").textContent = `${sensors.moisture}%`;
  $("soilMoisture").textContent = `${sensors.moisture}%`;

  $("soilTemp").textContent =
    `${sensors.temperature}°C`;

  $("nitrogen").textContent = sensors.nitrogen;
  $("phosphorus").textContent = sensors.phosphorus;
  $("potassium").textContent = sensors.potassium;

  $("phMeter").style.width =
    `${Math.min(sensors.ph / 14 * 100, 100)}%`;

  $("moistureMeter").style.width =
    `${sensors.moisture}%`;

  $("tempMeter").style.width =
    `${Math.min(sensors.temperature / 50 * 100, 100)}%`;

  if (sensors.ph < 5.5) {
    $("phAdvice").textContent = "Acidic - verify with soil test";
  } else if (sensors.ph > 7.5) {
    $("phAdvice").textContent = "Alkaline - verify with soil test";
  } else {
    $("phAdvice").textContent = "Within a commonly suitable range";
  }

  if (sensors.moisture < 25) {
    $("moistureAdvice").textContent = "Low moisture";
  } else if (sensors.moisture > 75) {
    $("moistureAdvice").textContent = "High moisture";
  } else {
    $("moistureAdvice").textContent = "Moderate moisture";
  }
}

function simulateSensors() {
  sensors = {
    ph: +(5.5 + Math.random() * 2.5).toFixed(1),
    moisture: Math.round(20 + Math.random() * 65),
    temperature: Math.round(22 + Math.random() * 13),
    nitrogen: Math.round(30 + Math.random() * 60),
    phosphorus: Math.round(25 + Math.random() * 65),
    potassium: Math.round(30 + Math.random() * 65)
  };

  updateSoilDisplay();
  updateCropRecommendations();

  toast("New demo sensor readings generated.");
}

$("refreshSensors").addEventListener("click", simulateSensors);

/* ==========================================
   CROP RECOMMENDATION ENGINE
   Illustrative Maharashtra-focused rules.
   Not an AI model or certified crop advice.
========================================== */

const crops = [
  {
    name: "Cotton",
    icon: "🌱",
    soils: ["black", "alluvial", "loamy"],
    seasons: [6, 7, 8],
    phMin: 5.5,
    phMax: 8,
    moisture: 45,
    description: "Kharif crop. Requires suitable growing conditions and drainage."
  },
  {
    name: "Soybean",
    icon: "🫘",
    soils: ["black", "red", "loamy"],
    seasons: [6, 7, 8],
    phMin: 5.5,
    phMax: 7.5,
    moisture: 45,
    description: "Kharif crop. Avoid waterlogging and consider local rainfall."
  },
  {
    name: "Pigeon Pea (Tur)",
    icon: "🌿",
    soils: ["black", "red", "loamy"],
    seasons: [6, 7],
    phMin: 5.5,
    phMax: 8,
    moisture: 35,
    description: "Kharif pulse crop with a relatively deep root system."
  },
  {
    name: "Wheat",
    icon: "🌾",
    soils: ["alluvial", "loamy", "black"],
    seasons: [10, 11, 12],
    phMin: 6,
    phMax: 7.5,
    moisture: 40,
    description: "Rabi crop. Check irrigation availability and local sowing dates."
  },
  {
    name: "Chickpea (Chana)",
    icon: "🫛",
    soils: ["black", "loamy", "alluvial"],
    seasons: [10, 11],
    phMin: 6,
    phMax: 8,
    moisture: 30,
    description: "Rabi pulse crop. Avoid excessive soil moisture."
  },
  {
    name: "Maize",
    icon: "🌽",
    soils: ["black", "red", "loamy", "alluvial"],
    seasons: [6, 7, 10, 11],
    phMin: 5.5,
    phMax: 7.5,
    moisture: 45,
    description: "Can be grown in different seasons with suitable water and temperature."
  },
  {
    name: "Groundnut",
    icon: "🥜",
    soils: ["sandy", "red", "loamy"],
    seasons: [6, 7, 10],
    phMin: 5.5,
    phMax: 7,
    moisture: 40,
    description: "Requires suitable drainage and a friable soil structure."
  }
];

function updateCropRecommendations() {
  const container = $("cropResults");
  const month = new Date().getMonth() + 1;

  const recommendations = crops.map(crop => {
    let score = 0;

    if (crop.soils.includes(farm.soil)) score += 35;
    if (sensors.ph >= crop.phMin &&
        sensors.ph <= crop.phMax) score += 25;
    if (crop.seasons.includes(month)) score += 25;
    if (sensors.moisture >= crop.moisture) score += 15;

    return { ...crop, score };
  });

  recommendations.sort((a, b) => b.score - a.score);

  container.innerHTML = "";

  recommendations.slice(0, 6).forEach(crop => {
    const card = document.createElement("article");
    card.className = "crop-card";

    const suitability = crop.score >= 70
      ? "Good preliminary match"
      : crop.score >= 45
        ? "Needs further checking"
        : "Low preliminary match";

    const className = crop.score >= 70
      ? "suitable"
      : "caution";

    card.innerHTML = `
      <div style="font-size:30px">${crop.icon}</div>
      <h3>${crop.name}</h3>
      <div class="crop-score">${crop.score}%</div>
      <p class="${className}">${suitability}</p>
      <p>${crop.description}</p>
      <p>Soil: ${crop.soils.includes(farm.soil) ? "Compatible soil type" : "Check soil suitability"}</p>
      <p>Season: ${crop.seasons.includes(month) ? "Current month is a listed sowing window" : "Not a listed sowing window"}</p>
    `;

    container.appendChild(card);
  });
}

$("recommendBtn").addEventListener("click", () => {
  updateCropRecommendations();
  toast("Crop suitability analysis completed.");
});

/* ==========================================
   IRRIGATION CONTROLS - DEMO ONLY
========================================== */

document.querySelectorAll(".toggle-btn").forEach(button => {
  button.addEventListener("click", () => {
    const zone = button.dataset.zone;

    irrigation[zone] = !irrigation[zone];

    const isOn = irrigation[zone];

    button.textContent = isOn ? "Turn OFF" : "Turn ON";
    button.classList.toggle("on", isOn);

    const state = $(zone + "State");

    state.textContent = isOn ? "● ACTIVE (DEMO)" : "OFF";
    state.classList.toggle("on", isOn);

    toast(
      `${zone} demo control ${isOn ? "activated" : "deactivated"}. No hardware connected.`
    );
  });
});

/* ==========================================
   CROP IMAGE PREVIEW
========================================== */

$("cropImage").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    toast("Please select an image file.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    $("imagePreview").src = reader.result;
    $("imagePreview").style.display = "block";

    $("scanResult").textContent =
      "Image uploaded successfully. Disease analysis model is not connected.";
  };

  reader.readAsDataURL(file);
});

$("scanBtn").addEventListener("click", () => {
  if (!$("cropImage").files.length) {
    toast("Please upload a crop image first.");
    return;
  }

  $("scanResult").textContent =
    "Image received. This prototype does not yet have a trained crop disease detection model. Please seek expert verification.";

  toast("Image preview ready. No diagnosis has been performed.");
});

/* ==========================================
   SOLAR DEMO
========================================== */

function updateSolarDemo() {
  const generation = (1.5 + Math.random() * 2).toFixed(1);
  const battery = Math.round(60 + Math.random() * 35);
  const usage = (0.5 + Math.random() * 1.2).toFixed(1);

  $("solarPower").textContent = generation + " kW";
  $("solarGeneration").textContent = generation + " kW";
  $("batteryLevel").textContent = battery + "%";
  $("energyUsage").textContent = usage + " kW";
}

/* ==========================================
   LANGUAGE BUTTON
========================================== */

const translations = {
  en: {
    title: "Farmer Intelligence Dashboard",
    subtitle: "Technology that understands your land.",
    weather: "Weather Monitor",
    soil: "Soil Health Laboratory",
    crops: "Crop Recommendation Engine",
    irrigation: "Smart Irrigation Control",
    solar: "Solar Power Centre",
    water: "Water Management"
  },
  hi: {
    title: "किसान बुद्धिमत्ता डैशबोर्ड",
    subtitle: "आपकी जमीन को समझने वाली तकनीक।",
    weather: "मौसम निगरानी",
    soil: "मिट्टी स्वास्थ्य प्रयोगशाला",
    crops: "फसल सुझाव प्रणाली",
    irrigation: "स्मार्ट सिंचाई नियंत्रण",
    solar: "सौर ऊर्जा केंद्र",
    water: "जल प्रबंधन"
  }
};

$("languageBtn").addEventListener("click", () => {
  language = language === "en" ? "hi" : "en";

  const t = translations[language];

  $("languageBtn").textContent =
    language === "en" ? "हिंदी" : "English";

  document.querySelector(".topbar h1").textContent = t.title;
  document.querySelector(".topbar p").textContent = t.subtitle;

  document.querySelector("#weather h2").textContent = "☁ " + t.weather;
  document.querySelector("#soil h2").textContent = "♧ " + t.soil;
  document.querySelector("#crops h2").textContent = "🌾 " + t.crops;
  document.querySelector("#irrigation h2").textContent = "💧 " + t.irrigation;
  document.querySelector("#solar h2").textContent = "☀ " + t.solar;
  document.querySelector("#water h2").textContent = "◉ " + t.water;
});

/* ==========================================
   NAVIGATION ACTIVE STATE
========================================== */

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link")
      .forEach(item => item.classList.remove("active"));

    link.classList.add("active");
  });
});

/* ==========================================
   INITIALISE APPLICATION
========================================== */

function initialiseApp() {
  loadSavedFarm();

  updateSoilDisplay();
  updateSolarDemo();
  updateCropRecommendations();

  loadWeather();

  console.log("KRUSHIVERSE initialised successfully.");
  console.log("Mode: Frontend demonstration");
  console.log("Weather: Open-Meteo API");
  console.log("Sensors: Simulated");
  console.log("Irrigation: Simulated");
}

initialiseApp();

function generateIrrigationPlan() {
  const moisture = 42;
  const output = document.getElementById("irrigationPlan");

  if (moisture < 30) {
    output.textContent =
      "Demo recommendation: Check the zone and consider irrigation.";
  } else if (moisture <= 60) {
    output.textContent =
      "Demo recommendation: Moisture is moderate. Check crop and weather before scheduling.";
  } else {
    output.textContent =
      "Demo recommendation: Soil moisture is high. Check drainage before adding water.";
  }
}

document.getElementById("farmZone").addEventListener("change", function() {
  document.getElementById("zoneStatus").textContent =
    "Selected: " + this.value + ". Awaiting sensor connection.";
});
