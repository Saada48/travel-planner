// --- Element Selectors ---
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const loader = document.getElementById('loader');
const destinationInfo = document.getElementById('destination-info');
const destinationName = document.getElementById('destination-name');
const weatherInfo = document.getElementById('weather-info');
const weatherDetails = document.getElementById('weather-details');
const photoGallery = document.getElementById('photo-gallery');
const forecastSection = document.getElementById('forecast-section');
const forecastContainer = document.getElementById('forecast-container');
const placesSection = document.getElementById('places-section');
const placesList = document.getElementById('places-list');
const tabButtons = document.querySelectorAll('.tab-button');
const errorMessage = document.getElementById('error-message');
const saveFavoriteBtn = document.getElementById('save-favorite-btn');
const favoritesList = document.getElementById('favorites-list');

// --- API Keys (Replace with your own keys) ---
const PEXELS_API_KEY = 'zpnmnAUDSs27NjfaCYfg3mv0hAk0ZaYAshRj5PyghEIe8rZfQ8JtzvfW';
const OPENWEATHERMAP_API_KEY = 'd0e53a4c74415ad44bd2fe37c696a5a1';
const GEOAPIFY_API_KEY = '3b68186e-23b4-4d68-8289-7753cdd72c07';

// --- Global state to hold coordinates for tab clicks ---
let currentCoords = null;

// --- Event Listeners ---
searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) fetchData(query);
});

tabButtons.forEach(button => {
    button.addEventListener('click', async () => {
        if (!currentCoords) return;

        // Update active tab style
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');

        // Fetch and display places for the selected category
        const category = button.dataset.category;
        placesList.innerHTML = '<div id="loader"></div>'; // Show a temporary loader
        const placesData = await getPlaces(currentCoords.lat, currentCoords.lon, category);
        displayPlaces(placesData.features);
    });
});

// --- Main Data Fetching Function ---
async function fetchData(query) {
    clearResults();
    loader.classList.remove('hidden');

    try {
        const weatherData = await getWeather(query);
        if (!weatherData) {
            showError();
            loader.classList.add('hidden');
            return;
        }

        currentCoords = weatherData.coord; // Save coordinates
        const { lat, lon } = currentCoords;

        const [photosData, forecastData, placesData] = await Promise.all([
            getPhotos(query),
            getForecast(lat, lon),
            getPlaces(lat, lon, 'tourism.sights') // Default to attractions
        ]);
        
        loader.classList.add('hidden');

        displayDestinationInfo(weatherData);
        displayPhotos(photosData.photos);
        displayForecast(forecastData.daily);
        displayPlaces(placesData.features);

        // Show the hidden sections
        forecastSection.classList.remove('hidden');
        placesSection.classList.remove('hidden');

    } catch (error) {
        console.error("Error fetching data:", error);
        loader.classList.add('hidden');
        showError();
    }
}

// --- API Fetch Functions ---
async function getWeather(query) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${query}&appid=${OPENWEATHERMAP_API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) return null;
    return response.json();
}

async function getForecast(lat, lon) {
    // Uses the UPDATED "One Call API 3.0" for daily forecasts
    const url = `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}&exclude=current,minutely,hourly,alerts&appid=${OPENWEATHERMAP_API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch forecast');
    return response.json();
}

async function getPhotos(query) {
    const url = `https://api.pexels.com/v1/search?query=${query} cityscape landscape&per_page=9&orientation=landscape`;
    const response = await fetch(url, { headers: { Authorization: PEXELS_API_KEY } });
    if (!response.ok) throw new Error('Failed to fetch photos');
    return response.json();
}

async function getPlaces(lat, lon, category) {
    const url = `https://api.geoapify.com/v2/places?categories=${category}&filter=circle:${lon},${lat},5000&bias=proximity:${lon},${lat}&limit=20&apiKey=${GEOAPIFY_API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch places');
    return response.json();
}

// --- DOM Manipulation Functions ---
function displayDestinationInfo(data) {
    destinationName.textContent = data.name;
    const temp = Math.round(data.main.temp);
    const description = data.weather[0].description;
    const icon = data.weather[0].icon;
    weatherInfo.innerHTML = `<img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="Weather icon"><span>${temp}°C</span><span>${description}</span>`;
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;
    weatherDetails.innerHTML = `<span>Humidity: ${humidity}%</span><span>Wind: ${windSpeed} m/s</span>`;
    destinationInfo.classList.remove('hidden');
}

function displayPhotos(photos) {
    photoGallery.innerHTML = ''; // Clear previous photos
    photos.forEach(photo => {
        const img = document.createElement('img');
        img.src = photo.src.large; 
        img.alt = photo.alt;
        photoGallery.appendChild(img);
    });
}

function displayForecast(dailyData) {
    forecastContainer.innerHTML = ''; // Clear previous forecast
    dailyData.forEach(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const temp = Math.round(day.temp.day);
        const icon = day.weather[0].icon;

        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <p class="forecast-day">${dayName}</p>
            <img src="https://openweathermap.org/img/wn/${icon}.png" alt="Weather icon">
            <p>${temp}°C</p>
        `;
        forecastContainer.appendChild(card);
    });
}

function displayPlaces(places) {
    placesList.innerHTML = ''; // Clear previous places
    if (!places || places.length === 0) {
        placesList.innerHTML = '<p>No places found for this category.</p>';
        return;
    }
    places.forEach(place => {
        const name = place.properties.name;
        const category = place.properties.categories.includes('tourism.sights') ? place.properties.categories[1] : place.properties.categories[0];
        const placeCard = document.createElement('div');
        placeCard.className = 'place-card';
        placeCard.innerHTML = `<h3>${name || 'Unnamed Place'}</h3><p>${category.replace(/_/g, ' ')}</p>`;
        placesList.appendChild(placeCard);
    });
}

function clearResults() {
    destinationInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
    forecastSection.classList.add('hidden');
    placesSection.classList.add('hidden');
    photoGallery.innerHTML = '';
    weatherInfo.innerHTML = '';
    weatherDetails.innerHTML = '';
    destinationName.textContent = '';
    placesList.innerHTML = '';
    forecastContainer.innerHTML = '';
    currentCoords = null;
    // Reset tabs to default
    tabButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector('.tab-button[data-category="tourism.sights"]').classList.add('active');
}

function showError() {
    errorMessage.classList.remove('hidden');
}

// --- Favorites Logic (Unchanged) ---
document.addEventListener('DOMContentLoaded', loadFavorites);
saveFavoriteBtn.addEventListener('click', () => { const destination = destinationName.textContent; if (destination && !isAlreadyFavorite(destination)) { saveFavorite(destination); displayFavorites(); } });
function getFavorites() { return JSON.parse(localStorage.getItem('travelFavorites')) || []; }
function saveFavorite(destination) { const favorites = getFavorites(); favorites.push(destination); localStorage.setItem('travelFavorites', JSON.stringify(favorites)); }
function isAlreadyFavorite(destination) { return getFavorites().includes(destination); }
function displayFavorites() { const favorites = getFavorites(); favoritesList.innerHTML = ''; favorites.forEach(fav => { const li = document.createElement('li'); li.textContent = fav; li.addEventListener('click', () => { searchInput.value = fav; fetchData(fav); }); favoritesList.appendChild(li); }); }
function loadFavorites() { displayFavorites(); }