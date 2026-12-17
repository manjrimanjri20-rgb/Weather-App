// Weather App - Open-Meteo API (no API key required)

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const form = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");
const card = document.getElementById("weatherCard");
const unitButtons = document.querySelectorAll(".unit-btn");

const cityName = document.getElementById("cityName");
const condition = document.getElementById("condition");
const dateText = document.getElementById("dateText");
const weatherIcon = document.getElementById("weatherIcon");
const tempEl = document.getElementById("temp");
const feelsEl = document.getElementById("feels");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");

let unit = "C";
let lastData = null; // latest weather data (stored in Celsius)

// Weather code -> description and icon (WMO codes used by Open-Meteo)
function describeWeather(code) {
  if (code === 0) return { text: "Clear sky", icon: "☀️" };
  if (code === 1) return { text: "Mainly clear", icon: "🌤️" };
  if (code === 2) return { text: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { text: "Overcast", icon: "☁️" };
  if (code === 45 || code === 48) return { text: "Fog", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "Rain", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Snow", icon: "❄️" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", icon: "🌧️" };
  if (code === 85 || code === 86) return { text: "Snow showers", icon: "🌨️" };
  if (code >= 95) return { text: "Thunderstorm", icon: "⛈️" };
  return { text: "Unknown", icon: "🌡️" };
}

function toUnit(celsius) {
  const value = unit === "C" ? celsius : celsius * 9 / 5 + 32;
  return Math.round(value) + "°" + unit;
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

// Step 1: city name -> latitude/longitude
async function getCoordinates(city) {
  const response = await fetch(`${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  if (!response.ok) throw new Error("Network error. Dobara try karein.");
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error("City nahi mili. Spelling check karke dobara likhein.");
  }
  return data.results[0];
}

// Step 2: latitude/longitude -> current weather
async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    timezone: "auto"
  });
  const response = await fetch(`${WEATHER_URL}?${params}`);
  if (!response.ok) throw new Error("Weather data nahi mila. Baad mein try karein.");
  const data = await response.json();
  return data.current;
}

function render() {
  if (!lastData) return;
  const info = describeWeather(lastData.code);
  cityName.textContent = lastData.place;
  condition.textContent = info.text;
  dateText.textContent = lastData.time;
  weatherIcon.textContent = info.icon;
  tempEl.textContent = toUnit(lastData.temp);
  feelsEl.textContent = toUnit(lastData.feels);
  humidityEl.textContent = lastData.humidity + "%";
  windEl.textContent = lastData.wind + " km/h";
  card.classList.remove("hidden");
}

async function searchCity(city) {
  searchBtn.disabled = true;
  card.classList.add("hidden");
  showMessage("Loading...");

  try {
    const place = await getCoordinates(city);
    const current = await getWeather(place.latitude, place.longitude);

    lastData = {
      place: place.name + (place.country ? ", " + place.country : ""),
      temp: current.temperature_2m,
      feels: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      wind: current.wind_speed_10m,
      code: current.weather_code,
      time: new Date(current.time).toLocaleString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      })
    };

    showMessage("");
    render();
  } catch (error) {
    lastData = null;
    showMessage(error.message || "Kuch galat ho gaya. Dobara try karein.", true);
  } finally {
    searchBtn.disabled = false;
  }
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) searchCity(city);
});

unitButtons.forEach(function (btn) {
  btn.addEventListener("click", function () {
    unit = btn.dataset.unit;
    unitButtons.forEach(function (b) { b.classList.toggle("active", b === btn); });
    render();
  });
});

// Default city on first load
searchCity("Lucknow");