import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/geocode')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const query = url.searchParams.get('q')
        const lat = url.searchParams.get('lat')
        const lon = url.searchParams.get('lon')

        try {
          if (lat && lon) {
            // Reverse geocoding with zoom=10 for city-level granularity
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&format=json&zoom=10&addressdetails=1`,
              { headers: { 'User-Agent': 'WeatherApp/1.0' } }
            )
            if (!res.ok) {
              return Response.json({ error: 'Geocoding service unavailable' }, { status: 502 })
            }
            const data = await res.json()
            if (data.error) {
              return Response.json({ error: 'Location not found' }, { status: 404 })
            }
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.municipality ||
              data.address?.village ||
              data.address?.suburb ||
              data.address?.county ||
              data.name ||
              data.display_name?.split(',')[0] ||
              'Unknown location'
            const country = data.address?.country || ''
            return Response.json({
              results: [
                {
                  lat: parseFloat(lat),
                  lon: parseFloat(lon),
                  display_name: `${city}${country ? ', ' + country : ''}`,
                  city,
                  country,
                },
              ],
            })
          }

          if (!query || query.trim().length < 1) {
            return Response.json({ error: 'Query parameter required' }, { status: 400 })
          }

          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`,
            { headers: { 'User-Agent': 'WeatherApp/1.0' } }
          )
          if (!res.ok) {
            return Response.json({ error: 'Geocoding service unavailable' }, { status: 502 })
          }
          const data = await res.json()
          if (!data || data.length === 0) {
            return Response.json({ error: 'Location not found' }, { status: 404 })
          }

          const results = data.map((item: any) => ({
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon),
            display_name: item.display_name,
            city:
              item.address?.city ||
              item.address?.town ||
              item.address?.village ||
              item.address?.county ||
              item.name,
            country: item.address?.country || '',
          }))

          return Response.json({ results })
        } catch (err) {
          console.error('Geocode error:', err)
          return Response.json({ error: 'Failed to fetch location data' }, { status: 500 })
        }
      },
    },
  },
})
