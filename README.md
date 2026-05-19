# Chaos Calculator

Demo LAN server: Node API + React UI. Calculations run on the server; the client is a Vite/React app.

## Setup

```bash
npm run build
npm start
```

Open `http://localhost:3000` (or the Wi‑Fi URL printed in the terminal).

## Development

```bash
node server.js          # API + static files (port 3000)
npm run dev:client      # React hot reload (port 5173, proxies /api)
```

## API

`POST /api/calculate` — body: `{"value": 10, "operation": "square"}`

Operations: `square`, `double`, `celsiusToFahrenheit`, `tip`
