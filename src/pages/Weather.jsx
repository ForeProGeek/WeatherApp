import { useState, useEffect, useCallback } from 'react';
import '../App.css';
import { CloudIcon, DropletIcon, WindIcon, GaugeIcon, EyeIcon, ThermometerIcon, CalendarIcon } from '../components/Icons';

const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

function Weather() {
  const [city, setCity] = useState('');
  const [query, setQuery] = useState('');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [unit, setUnit] = useState('metric');
  const [recentSearches, setRecentSearches] = useState(() => {
    const saved = localStorage.getItem('recentSearches');
    return saved ? JSON.parse(saved) : [];
  });

  const fetchWeatherData = useCallback(async (searchCity) => {
    if (!searchCity) return;
    setLoading(true);
    setError(null);

    try {
      const [weatherRes, forecastRes] = await Promise.all([
        fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${searchCity}&appid=${API_KEY}&units=${unit}`
        ),
        fetch(
          `https://api.openweathermap.org/data/2.5/forecast?q=${searchCity}&appid=${API_KEY}&units=${unit}`
        )
      ]);

      if (!weatherRes.ok) {
        const errData = await weatherRes.json();
        throw new Error(errData.message || 'City not found');
      }

      const weatherData = await weatherRes.json();
      const forecastData = await forecastRes.json();

      setWeather(weatherData);
      setForecast(forecastData);

      setRecentSearches((prev) => {
        const updated = [searchCity, ...prev.filter((s) => s.toLowerCase() !== searchCity.toLowerCase())].slice(0, 5);
        localStorage.setItem('recentSearches', JSON.stringify(updated));
        return updated;
      });
    } catch (err) {
      setError(err.message);
      setWeather(null);
      setForecast(null);
    } finally {
      setLoading(false);
    }
  }, [unit]);

  useEffect(() => {
    if (query) fetchWeatherData(query);
  }, [query, fetchWeatherData]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLoading(true);
          try {
            const res = await fetch(
              `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=${unit}`
            );
            const data = await res.json();
            setCity(data.name);
            setQuery(data.name);
          } catch {
            setQuery('London');
          } finally {
            setLoading(false);
          }
        },
        () => setQuery('London')
      );
    } else {
      setQuery('London');
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (city.trim()) setQuery(city.trim());
  };

  const handleRecentClick = (cityName) => {
    setCity(cityName);
    setQuery(cityName);
  };

  const toggleUnit = () => {
    setUnit((prev) => (prev === 'metric' ? 'imperial' : 'metric'));
  };

  const getDailyForecast = () => {
    if (!forecast) return [];
    const daily = {};
    forecast.list.forEach((item) => {
      const date = new Date(item.dt * 1000).toLocaleDateString();
      if (!daily[date]) {
        daily[date] = item;
      }
    });
    return Object.values(daily).slice(0, 5);
  };

  const formatTemp = (temp) => `${Math.round(temp)}°${unit === 'metric' ? 'C' : 'F'}`;

  const getWeatherIcon = (iconCode) => `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

  const getBackgroundClass = () => {
    if (!weather) return 'default';
    const condition = weather.weather[0].main.toLowerCase();
    if (condition.includes('clear')) return 'sunny';
    if (condition.includes('cloud')) return 'cloudy';
    if (condition.includes('rain') || condition.includes('drizzle')) return 'rainy';
    if (condition.includes('snow')) return 'snowy';
    if (condition.includes('thunder')) return 'stormy';
    if (condition.includes('mist') || condition.includes('fog') || condition.includes('haze')) return 'cloudy';
    return 'default';
  };

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className={`app-container ${getBackgroundClass()}`}>
      <div className="weather-card">
        <h1><CloudIcon size={32} className="title-icon" /> Weather App</h1>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter city name..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        {recentSearches.length > 0 && (
          <div className="recent-searches">
            {recentSearches.map((s, i) => (
              <button key={i} className="recent-btn" onClick={() => handleRecentClick(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <button className="unit-toggle" onClick={toggleUnit}>
          Switch to °{unit === 'metric' ? 'F' : 'C'}
        </button>

        {loading && (
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Loading weather data...</p>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        {weather && !error && !loading && (
          <>
            <div className="current-weather">
              <h2>
                {weather.name}, {weather.sys.country}
              </h2>
              <p className="date">{formatDate()}</p>
              <img
                src={getWeatherIcon(weather.weather[0].icon)}
                alt={weather.weather[0].description}
                className="weather-icon"
              />
              <p className="description">{weather.weather[0].description}</p>
              <p className="temp">{formatTemp(weather.main.temp)}</p>
              <p className="feels-like">
                Feels like {formatTemp(weather.main.feels_like)}
              </p>
            </div>

            <div className="weather-details">
              <div className="detail-box">
                <span><DropletIcon size={18} /> Humidity</span>
                <strong>{weather.main.humidity}%</strong>
              </div>
              <div className="detail-box">
                <span><WindIcon size={18} /> Wind</span>
                <strong>
                  {weather.wind.speed} {unit === 'metric' ? 'm/s' : 'mph'}
                </strong>
              </div>
              <div className="detail-box">
                <span><GaugeIcon size={18} /> Pressure</span>
                <strong>{weather.main.pressure} hPa</strong>
              </div>
              <div className="detail-box">
                <span><EyeIcon size={18} /> Visibility</span>
                <strong>{(weather.visibility / 1000).toFixed(1)} km</strong>
              </div>
              <div className="detail-box">
                <span><ThermometerIcon size={18} /> Min Temp</span>
                <strong>{formatTemp(weather.main.temp_min)}</strong>
              </div>
              <div className="detail-box">
                <span><ThermometerIcon size={18} /> Max Temp</span>
                <strong>{formatTemp(weather.main.temp_max)}</strong>
              </div>
            </div>

            <div className="forecast-section">
              <h3><CalendarIcon size={20} /> 5-Day Forecast</h3>
              <div className="forecast-list">
                {getDailyForecast().map((day, idx) => (
                  <div key={idx} className="forecast-item">
                    <p className="forecast-day">
                      {new Date(day.dt * 1000).toLocaleDateString('en-US', {
                        weekday: 'short',
                      })}
                    </p>
                    <img
                      src={getWeatherIcon(day.weather[0].icon)}
                      alt={day.weather[0].description}
                    />
                    <p className="forecast-temp">{formatTemp(day.main.temp)}</p>
                    <p className="forecast-desc">{day.weather[0].main}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Weather;
