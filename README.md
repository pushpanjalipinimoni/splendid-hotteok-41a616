# WeatherNow

A real-time weather application built with TanStack Start (React) and deployed on Netlify.

## Features

- **Location search** — search by city name, ZIP/postal code, GPS coordinates, or landmarks
- **Auto-complete suggestions** as you type
- **Current location** — one-click geolocation via browser GPS
- **Current weather** — temperature, feels-like, humidity, wind, visibility, UV index
- **5-day forecast** — daily high/low, weather icon, rain probability
- **Unit toggle** — switch between °F and °C at any time
- **Error handling** — friendly messages for bad queries, network failures, and denied geolocation
- **Responsive design** — works on desktop, tablet, and mobile

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | TanStack Start (React 19) |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Weather API | [Open-Meteo](https://open-meteo.com/) (free, no key needed) |
| Geocoding | [OpenStreetMap Nominatim](https://nominatim.org/) (free, no key needed) |
| Hosting | Netlify |

## Running Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

The app runs at `http://localhost:3000`.

## Architecture Notes

API calls to Open-Meteo and Nominatim are proxied through TanStack Start server API routes (`/api/geocode`, `/api/weather`). This keeps third-party URLs server-side and makes it easy to add caching or API keys later without changing the frontend.
