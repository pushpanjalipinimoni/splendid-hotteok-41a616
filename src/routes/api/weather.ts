import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/weather')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const lat = url.searchParams.get('lat')
        const lon = url.searchParams.get('lon')
        const units = url.searchParams.get('units') || 'fahrenheit'

        if (!lat || !lon) {
          return Response.json({ error: 'lat and lon parameters required' }, { status: 400 })
        }

        const tempUnit = units === 'celsius' ? 'celsius' : 'fahrenheit'
        const windUnit = units === 'celsius' ? 'kmh' : 'mph'

        try {
          const apiUrl =
            `https://api.open-meteo.com/v1/forecast` +
            `?latitude=${encodeURIComponent(lat)}` +
            `&longitude=${encodeURIComponent(lon)}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,uv_index,visibility` +
            `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,precipitation_probability_max` +
            `&temperature_unit=${tempUnit}` +
            `&wind_speed_unit=${windUnit}` +
            `&timezone=auto` +
            `&forecast_days=6`

          const res = await fetch(apiUrl)
          if (!res.ok) {
            return Response.json({ error: 'Weather service unavailable' }, { status: 502 })
          }
          const data = await res.json()

          if (data.error) {
            return Response.json({ error: data.reason || 'Weather data not available' }, { status: 400 })
          }

          return Response.json(data)
        } catch (err) {
          console.error('Weather fetch error:', err)
          return Response.json({ error: 'Failed to fetch weather data' }, { status: 500 })
        }
      },
    },
  },
})
