# EnerSwitch Dashboard

Power management dashboard for the EnerSwitch electrical system.

## Features

- **Role-based Authentication**: Customer (read-only) and Admin (full control) access
- **Real-time Monitoring**: Live power source, battery level, and usage data
- **Manual Control**: Admin can manually switch power sources
- **WebSocket Updates**: Real-time data updates from Arduino simulation

## Setup

1. Set environment variables:
```bash
set JWT_SECRET=your-secret-key-here
```

2. Install dependencies:
```bash
npm install
```

3. Start the backend server:
```bash
npm run server
```

4. Start the frontend (in another terminal):
```bash
npm run dev
```

5. Access the dashboard at http://localhost:3000

## Environment Variables

- `JWT_SECRET` (required): Secret key for JWT token signing

## Demo Accounts

- **Admin**: admin@enerswitch.com / admin123
- **Customer**: customer@example.com / customer123

## Architecture

- **Frontend**: Next.js with React
- **Backend**: Express.js with JWT authentication
- **Real-time**: WebSocket for live data updates
- **Data Storage**: JSON file (for demo purposes)

## API Endpoints

- `POST /api/login` - User authentication
- `GET /api/data` - Get current power data
- `POST /api/switch-source` - Switch power source (admin only)
- `GET /api/users` - Get users list (admin only)
- `POST /api/users` - Create new user (admin only)

## Power Sources Priority

1. Solar (primary)
2. Grid (secondary) 
3. Generator (backup)

System automatically switches when solar battery drops below 45%.