# AGENTS.md — WeatherNow Project Architecture

## Project Overview

WeatherNow is a real-time weather application built with TanStack Start (React 19 + Vite) and deployed on Netlify. It uses free APIs with no keys required: Open-Meteo for weather data and OpenStreetMap Nominatim for geocoding.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | TanStack Start |
| Frontend | React 19, TanStack Router v1 |
| Build | Vite 7 |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Weather API | Open-Meteo (free, no key) |
| Geocoding | OpenStreetMap Nominatim (free, no key) |
| Language | TypeScript |
| Deployment | Netlify |

## Directory Structure

```
src/
  routes/
    __root.tsx          — HTML shell, head metadata, title
    index.tsx           — Main weather UI (all components in one file)
    api/
      geocode.ts        — Server route: proxies Nominatim geocoding
      weather.ts        — Server route: proxies Open-Meteo weather API
  styles.css            — Global styles (Tailwind import)
  router.tsx            — TanStack Router setup
```

## Data Flow

1. User types → debounced call to `/api/geocode?q=...` → Nominatim → lat/lon autocomplete suggestions
2. User selects / submits → `/api/geocode` fetches the location → `/api/weather?lat=&lon=&units=` fetches weather
3. For geolocation: browser GPS → `/api/geocode?lat=&lon=` for reverse geocoding → `/api/weather`
4. All external API calls happen server-side (avoids CORS issues, safe for future auth/caching)

## Key Decisions

- **WMO weather codes**: Open-Meteo returns WMO standard codes (0–99). `getWeatherInfo()` in `index.tsx` maps these to labels, emojis, and Tailwind gradient classes for the background.
- **No external icon/weather-icon library**: emojis for weather conditions, lucide-react for UI icons.
- **Unit conversion server-side**: Open-Meteo handles °F/°C conversion — toggling units re-fetches the API rather than doing math client-side.
- **Tailwind v4**: uses the new CSS-first `@import "tailwindcss"` syntax, no tailwind.config.js needed.

## File-Based Routing (TanStack Router)

- `__root.tsx` — root layout wrapping all pages
- `index.tsx` — main page at `/`
- `api/geocode.ts` — server API at `/api/geocode`
- `api/weather.ts` — server API at `/api/weather`

## Development Commands

```bash
npm run dev      # Start dev server on port 3000
npm run build    # Production build
```

## Conventions

- Small helper components (`StatBadge`, `DetailCard`) live at the bottom of the file that uses them.
- TypeScript interfaces defined inline above their component.
- No global state management — weather data is fetched on demand and stored in local React state.
