const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('JWT_SECRET environment variable is required');
  process.exit(1);
}

app.use(cors());
app.use(express.json());

// Simple file-based user storage
const USERS_FILE = path.join(__dirname, 'users.json');

// Initialize users file if it doesn't exist
if (!fs.existsSync(USERS_FILE)) {
  const defaultUsers = [
    {
      id: 1,
      name: 'Admin User',
      email: 'admin@enerswitch.com',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin'
    },
    {
      id: 2,
      name: 'Customer User',
      email: 'customer@example.com',
      password: bcrypt.hashSync('customer123', 10),
      role: 'customer'
    }
  ];
  fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
}

// Load users
const getUsers = () => {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch (err) {
    return [];
  }
};
const saveUsers = (users) => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

// Mock Arduino data
let currentData = {
  source: 'solar',
  batteryPercentage: 75,
  powerUsage: 2.4,
  voltage: 240,
  current: 10,
  gridAvailable: true,
  generatorStatus: 'offline',
  timestamp: new Date().toISOString()
};

// WebSocket server
const wss = new WebSocket.Server({ port: 8080 });

// Broadcast to all connected clients
const broadcast = (data) => {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
};

// Simulate Arduino data updates
setInterval(() => {
  currentData.timestamp = new Date().toISOString();
  currentData.batteryPercentage = Math.max(20, Math.min(100, currentData.batteryPercentage + (Math.random() - 0.5) * 2));
  currentData.powerUsage = Math.max(0.5, Math.min(5, currentData.powerUsage + (Math.random() - 0.5) * 0.2));
  
  broadcast({ type: 'data_update', data: currentData });
}, 3000);

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Login endpoint
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  
  const users = getUsers();
  const user = users.find(u => u.email === email);

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  try {
    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (err) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Get current data
app.get('/api/data', authenticateToken, (req, res) => {
  res.json(currentData);
});

// Switch power source (admin only)
app.post('/api/switch-source', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { source } = req.body;
  if (!['solar', 'grid', 'generator'].includes(source)) {
    return res.status(400).json({ error: 'Invalid source' });
  }

  currentData.source = source;
  currentData.timestamp = new Date().toISOString();
  
  broadcast({ 
    type: 'source_changed', 
    data: { source, timestamp: currentData.timestamp }
  });

  res.json({ success: true, source });
});

// Get users (admin only)
app.get('/api/users', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const users = getUsers();
  res.json(users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role })));
});

// Create user (admin only)
app.post('/api/users', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { name, email, role, password } = req.body;
  const users = getUsers();
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Email already exists' });
  }

  const newUser = {
    id: users.length === 0 ? 1 : Math.max(...users.map(u => u.id)) + 1,
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    role
  };

  users.push(newUser);
  saveUsers(users);

  res.json({ id: newUser.id, name, email, role });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server running on port 8080`);
});