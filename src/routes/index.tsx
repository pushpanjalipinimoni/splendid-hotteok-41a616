import { createFileRoute } from '@tanstack/react-router'
import { useState, useCallback, useRef } from 'react'
import {
  Wind,
  Droplets,
  Eye,
  Thermometer,
  MapPin,
  Search,
  Navigation,
  AlertCircle,
  Sun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Loader2,
} from 'lucide-react'

export const Route = createFileRoute('/')({
  component: WeatherApp,
})

// WMO weather code → description + emoji
function getWeatherInfo(code: number): { label: string; emoji: string; icon: React.ComponentType<any>; bg: string; gradient: string } {
  if (code === 0) return { label: 'Clear Sky', emoji: '☀️', icon: Sun, bg: 'from-amber-400 to-orange-400', gradient: 'from-sky-400 to-blue-600' }
  if (code <= 2) return { label: 'Partly Cloudy', emoji: '⛅', icon: Cloud, bg: 'from-blue-300 to-sky-400', gradient: 'from-sky-300 to-blue-500' }
  if (code === 3) return { label: 'Overcast', emoji: '☁️', icon: Cloud, bg: 'from-gray-400 to-slate-500', gradient: 'from-gray-400 to-slate-600' }
  if (code <= 49) return { label: 'Foggy', emoji: '🌫️', icon: Cloud, bg: 'from-gray-300 to-gray-500', gradient: 'from-gray-400 to-slate-500' }
  if (code <= 59) return { label: 'Drizzle', emoji: '🌦️', icon: CloudRain, bg: 'from-blue-400 to-cyan-500', gradient: 'from-blue-500 to-cyan-600' }
  if (code <= 69) return { label: 'Rain', emoji: '🌧️', icon: CloudRain, bg: 'from-blue-500 to-indigo-600', gradient: 'from-blue-600 to-indigo-700' }
  if (code <= 79) return { label: 'Snow', emoji: '❄️', icon: CloudSnow, bg: 'from-sky-200 to-blue-300', gradient: 'from-sky-300 to-blue-400' }
  if (code <= 84) return { label: 'Rain Showers', emoji: '🌦️', icon: CloudRain, bg: 'from-blue-400 to-indigo-500', gradient: 'from-blue-500 to-indigo-600' }
  if (code <= 94) return { label: 'Snow Showers', emoji: '🌨️', icon: CloudSnow, bg: 'from-sky-200 to-blue-300', gradient: 'from-sky-300 to-blue-400' }
  return { label: 'Thunderstorm', emoji: '⛈️', icon: CloudLightning, bg: 'from-gray-600 to-slate-800', gradient: 'from-gray-700 to-slate-900' }
}

function getWindDirection(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

function formatDay(dateStr: string): string {
  const date = new Date(dateStr + 'T12:00:00')
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  if (date.toDateString() === today.toDateString()) return 'Today'
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

interface GeoResult {
  lat: number
  lon: number
  display_name: string
  city: string
  country: string
}

interface WeatherData {
  current: {
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    precipitation: number
    weather_code: number
    wind_speed_10m: number
    wind_direction_10m: number
    uv_index: number
    visibility: number
  }
  daily: {
    time: string[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_sum: number[]
    weather_code: number[]
    precipitation_probability_max: number[]
  }
  current_units: Record<string, string>
  daily_units: Record<string, string>
}

function WeatherApp() {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<GeoResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [location, setLocation] = useState<GeoResult | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [units, setUnits] = useState<'fahrenheit' | 'celsius'>('fahrenheit')
  const [loading, setLoading] = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchWeather = useCallback(async (lat: number, lon: number, loc: GeoResult, currentUnits = units) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}&units=${currentUnits}`)
      const data = await res.json()
      if (!res.ok || data.error) {
        setError(data.error || 'Failed to load weather data. Please try again.')
        setWeather(null)
        return
      }
      setWeather(data)
      setLocation(loc)
    } catch {
      setError('Network error. Please check your connection and try again.')
      setWeather(null)
    } finally {
      setLoading(false)
    }
  }, [units])

  const handleQueryChange = (value: string) => {
    setQuery(value)
    setShowSuggestions(false)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (value.trim().length < 2) {
      setSuggestions([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(value)}`)
        const data = await res.json()
        if (data.results && data.results.length > 0) {
          setSuggestions(data.results)
          setShowSuggestions(true)
        } else {
          setSuggestions([])
        }
      } catch {
        setSuggestions([])
      }
    }, 400)
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setShowSuggestions(false)
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      if (!res.ok || data.error || !data.results?.length) {
        setError(data.error || `Location "${query}" not found. Try a different search term.`)
        setWeather(null)
        setLoading(false)
        return
      }
      const loc = data.results[0]
      await fetchWeather(loc.lat, loc.lon, loc)
    } catch {
      setError('Network error. Please check your connection and try again.')
      setLoading(false)
    }
  }

  const handleSuggestionSelect = async (loc: GeoResult) => {
    setQuery(loc.display_name.split(',').slice(0, 2).join(','))
    setShowSuggestions(false)
    setSuggestions([])
    await fetchWeather(loc.lat, loc.lon, loc)
  }

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    setGeoLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`)
          const data = await res.json()
          if (!res.ok || data.error || !data.results?.length) {
            const loc: GeoResult = { lat: latitude, lon: longitude, display_name: 'Current Location', city: 'Current Location', country: '' }
            await fetchWeather(latitude, longitude, loc)
          } else {
            const loc = data.results[0]
            setQuery(loc.city)
            await fetchWeather(loc.lat, loc.lon, loc)
          }
        } catch {
          setError('Failed to determine your location name.')
        } finally {
          setGeoLoading(false)
        }
      },
      (err) => {
        setGeoLoading(false)
        if (err.code === 1) setError('Location access denied. Please allow location access in your browser settings.')
        else if (err.code === 2) setError('Location unavailable. Please search manually.')
        else setError('Could not get your location. Please try again or search manually.')
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    )
  }

  const handleUnitsToggle = async () => {
    const newUnits = units === 'fahrenheit' ? 'celsius' : 'fahrenheit'
    setUnits(newUnits)
    if (location && weather) {
      await fetchWeather(location.lat, location.lon, location, newUnits)
    }
  }

  const weatherInfo = weather ? getWeatherInfo(weather.current.weather_code) : null
  const tempSymbol = units === 'fahrenheit' ? '°F' : '°C'
  const speedUnit = units === 'fahrenheit' ? 'mph' : 'km/h'

  return (
    <div className={`min-h-screen transition-all duration-700 ${weatherInfo ? `bg-gradient-to-br ${weatherInfo.gradient}` : 'bg-gradient-to-br from-sky-500 to-indigo-700'}`}>
      {/* Header */}
      <div className="max-w-4xl mx-auto px-4 pt-8 pb-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🌤️</span>
            <h1 className="text-2xl font-bold text-white drop-shadow">WeatherNow</h1>
          </div>
          {weather && (
            <button
              onClick={handleUnitsToggle}
              className="bg-white/20 hover:bg-white/30 text-white font-semibold px-4 py-2 rounded-full backdrop-blur-sm transition-all text-sm"
            >
              Switch to {units === 'fahrenheit' ? '°C' : '°F'}
            </button>
          )}
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="relative mb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search city, zip code, coordinates, landmark..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/95 backdrop-blur-sm text-gray-800 placeholder-gray-400 text-base shadow-lg focus:outline-none focus:ring-2 focus:ring-white/50"
                aria-label="Location search"
                autoComplete="off"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 border border-gray-100">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onMouseDown={() => handleSuggestionSelect(s)}
                      className="w-full text-left px-4 py-3 hover:bg-sky-50 transition-colors flex items-center gap-3 border-b border-gray-50 last:border-0"
                    >
                      <MapPin className="w-4 h-4 text-sky-500 flex-shrink-0" />
                      <span className="text-sm text-gray-700 truncate">{s.display_name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-white/20 hover:bg-white/30 disabled:opacity-50 text-white px-6 py-4 rounded-2xl backdrop-blur-sm font-semibold transition-all shadow-lg flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </form>

        {/* Geolocate button */}
        <button
          onClick={handleGeolocate}
          disabled={geoLoading || loading}
          className="flex items-center gap-2 text-white/90 hover:text-white text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-all disabled:opacity-50"
        >
          {geoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
          Use my current location
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="max-w-4xl mx-auto px-4 mb-6">
          <div className="bg-red-500/20 backdrop-blur-sm border border-red-300/30 text-white rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-200" />
            <div>
              <p className="font-semibold text-red-100">Error</p>
              <p className="text-sm text-red-100/90 mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading shimmer */}
      {loading && !weather && (
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 animate-pulse flex flex-col items-center gap-4">
            <div className="w-24 h-24 bg-white/20 rounded-full" />
            <div className="h-8 w-48 bg-white/20 rounded-full" />
            <div className="h-4 w-32 bg-white/20 rounded-full" />
          </div>
        </div>
      )}

      {/* Weather Content */}
      {weather && weatherInfo && location && !loading && (
        <div className="max-w-4xl mx-auto px-4 pb-12">
          {/* Current Weather Card */}
          <div className="bg-white/15 backdrop-blur-md rounded-3xl p-6 sm:p-8 mb-6 shadow-xl border border-white/20">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-white/80 mb-1">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm font-medium">{location.display_name.split(',').slice(0, 3).join(', ')}</span>
                </div>
                <div className="flex items-end gap-4">
                  <span className="text-8xl sm:text-9xl font-thin text-white">
                    {Math.round(weather.current.temperature_2m)}
                  </span>
                  <div className="pb-4">
                    <span className="text-4xl text-white/80">{tempSymbol}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-white/90">
                  <span className="text-4xl">{weatherInfo.emoji}</span>
                  <span className="text-xl font-semibold">{weatherInfo.label}</span>
                </div>
                <p className="text-white/70 text-sm mt-1">
                  Feels like {Math.round(weather.current.apparent_temperature)}{tempSymbol}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-4">
                <StatBadge icon={<Droplets className="w-4 h-4" />} label="Humidity" value={`${weather.current.relative_humidity_2m}%`} />
                <StatBadge icon={<Wind className="w-4 h-4" />} label="Wind" value={`${Math.round(weather.current.wind_speed_10m)} ${speedUnit} ${getWindDirection(weather.current.wind_direction_10m)}`} />
                <StatBadge icon={<Eye className="w-4 h-4" />} label="Visibility" value={`${(weather.current.visibility / 1000).toFixed(1)} km`} />
                <StatBadge icon={<Thermometer className="w-4 h-4" />} label="UV Index" value={String(Math.round(weather.current.uv_index ?? 0))} />
              </div>
            </div>
          </div>

          {/* 5-Day Forecast */}
          <div className="bg-white/15 backdrop-blur-md rounded-3xl p-6 shadow-xl border border-white/20">
            <h2 className="text-white font-semibold text-lg mb-4 flex items-center gap-2">
              <span>📅</span> 5-Day Forecast
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {weather.daily.time.slice(0, 6).map((day, i) => {
                const info = getWeatherInfo(weather.daily.weather_code[i])
                return (
                  <div
                    key={day}
                    className={`bg-white/10 hover:bg-white/20 rounded-2xl p-3 text-center transition-all border border-white/10 ${i === 0 ? 'ring-2 ring-white/30' : ''}`}
                  >
                    <p className="text-white/80 text-xs font-medium mb-2">{formatDay(day)}</p>
                    <span className="text-3xl block mb-2">{info.emoji}</span>
                    <p className="text-white font-bold text-sm">{Math.round(weather.daily.temperature_2m_max[i])}{tempSymbol}</p>
                    <p className="text-white/60 text-xs">{Math.round(weather.daily.temperature_2m_min[i])}{tempSymbol}</p>
                    {weather.daily.precipitation_probability_max[i] > 0 && (
                      <div className="mt-2 flex items-center justify-center gap-1 text-blue-200">
                        <Droplets className="w-3 h-3" />
                        <span className="text-xs">{weather.daily.precipitation_probability_max[i]}%</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Extra details row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <DetailCard emoji="🌡️" label="High / Low" value={`${Math.round(weather.daily.temperature_2m_max[0])}° / ${Math.round(weather.daily.temperature_2m_min[0])}°`} />
            <DetailCard emoji="💧" label="Precipitation" value={`${weather.daily.precipitation_sum[0].toFixed(1)} mm`} />
            <DetailCard emoji="🌬️" label="Wind Speed" value={`${Math.round(weather.current.wind_speed_10m)} ${speedUnit}`} />
            <DetailCard emoji="🌊" label="Rain Chance" value={`${weather.daily.precipitation_probability_max[0]}%`} />
          </div>
        </div>
      )}

      {/* Empty State */}
      {!weather && !loading && !error && (
        <div className="max-w-4xl mx-auto px-4 pb-12 text-center">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-12 border border-white/20">
            <div className="text-8xl mb-4">🌍</div>
            <h2 className="text-white text-2xl font-bold mb-2">Check the Weather Anywhere</h2>
            <p className="text-white/70 text-base">
              Search by city name, ZIP code, GPS coordinates, or landmark — or use your current location.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {['New York, NY', 'London, UK', '10001', '48.8566, 2.3522', 'Eiffel Tower'].map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setQuery(ex); handleQueryChange(ex) }}
                  className="bg-white/20 hover:bg-white/30 text-white text-sm px-4 py-2 rounded-full transition-all"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="text-center pb-4 text-white/40 text-xs">
        Weather data from Open-Meteo · Geocoding by OpenStreetMap
      </div>
    </div>
  )
}

function StatBadge({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white/10 rounded-xl px-3 py-2 flex items-center gap-2 text-white/90">
      <span className="text-white/60">{icon}</span>
      <div>
        <p className="text-xs text-white/60">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  )
}

function DetailCard({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
      <div className="text-2xl mb-1">{emoji}</div>
      <p className="text-white/60 text-xs">{label}</p>
      <p className="text-white font-bold text-sm mt-0.5">{value}</p>
    </div>
  )
}
