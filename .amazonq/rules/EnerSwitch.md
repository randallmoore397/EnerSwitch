
EnerSwitch

So I am building a system for a Electrical engineering Startup company. 

This system is like a electrical box, with electrical components inside.

So the ideas is: Most homes and businesses in Africa and other parts of the world lack stable power supply as such most homes have Solar, National Electricity Grid, and backup generator. Now the system we building should give priority to Solar power, when the solar battery reaches a certain treashold (45% for low battery), then the system should automatically send signal to switch the power source from Solar to the National Electrical Grid, and if both Solar and National Electrical Grid are unavailable,  then the default power source should be generator. 

How my job is to design and program cloud interface and mobile app and also program a Adruino device to do these things through the use of special sensors.

THESE ARE SOME OF THE FEATURES REQUESTED:
1. Three Power sources(LEC, Generator,  and solar)
2. The system should monitor electricity usage
3. Know the percentage of the solar battery 🔋currently. 

4. Solar is primarily power source,  and  second is LEC, and third is generator 

5. System should have an online API (web app) and a user mobile app

6.  Monitors power usage for each power source as well as analytics 


1. Hardware Components (Arduino-based Control Unit)
// Core sensors and relays needed:
// - Current sensors (ACS712/ACS758) x 3 channels
// - Voltage sensors (ZMPT101B) x 3 channels
// - Relay module (4-channel) for source switching
// - Battery monitor (voltage/current sensor for solar)
// - ESP8266/ESP32 for WiFi connectivity
// - Real-time clock module for timestamping


2. Cloud Infrastructure Design

Backend Stack:

    API Framework: Node.js/Express.js or Python/FastAPI

    Database: PostgreSQL + TimescaleDB (for time-series data)

    Real-time: MQTT broker (Mosquitto) + WebSockets

    Cloud Provider: AWS/Azure/Google Cloud

    Containerization: Docker + Kubernetes (optional for scaling)


3. Mobile & Web Application Features

Web Dashboard Features:

1. Real-time Power Source Monitoring
   - Current active source indicator
   - Battery level visualization
   - Grid availability status
   - Generator status

2. Analytics Dashboard
   - Daily/weekly/monthly power usage
   - Source-wise consumption breakdown
   - Cost analysis per source
   - Battery health trends

3. System Configuration
   - Threshold settings (45% battery threshold)
   - Priority sequence customization
   - Alert configuration
   - User management


Mobile App Features:
1. Live Monitoring
   - Push notifications for source switching
   - Battery level alerts
   - Outage notifications

2. Remote Control
   - Manual source override
   - Generator start/stop
   - System diagnostics

3. Reports
   - Consumption summary
   - Cost savings analysis
   - Maintenance reminders


4. API Design
# Example FastAPI endpoints

# Power Management
POST /api/switch-source
GET /api/current-source
GET /api/sources/status

# Monitoring
GET /api/power-usage/current
GET /api/power-usage/historical
GET /api/battery/status
GET /api/generator/status

# Analytics
GET /api/analytics/daily-consumption
GET /api/analytics/source-breakdown
GET /api/analytics/cost-savings


5. Arduino Logic Flow
// Simplified switching logic
void managePowerSources() {
  float batteryPercentage = getBatteryPercentage();
  
  if (isSolarAvailable() && batteryPercentage > 45.0) {
    switchToSource(SOLAR);
    setPrioritySource(SOLAR);
  } 
  else if (isGridAvailable()) {
    switchToSource(GRID);
    setPrioritySource(GRID);
  }
  else {
    startGenerator();
    switchToSource(GENERATOR);
    setPrioritySource(GENERATOR);
  }
}



6. Database Schema
CREATE TABLE power_readings (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  source VARCHAR(20),
  voltage FLOAT,
  current FLOAT,
  power FLOAT,
  battery_percentage FLOAT
);

CREATE TABLE switching_logs (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  from_source VARCHAR(20),
  to_source VARCHAR(20),
  reason VARCHAR(100)
);

CREATE TABLE devices (
  id SERIAL PRIMARY KEY,
  device_id VARCHAR(50) UNIQUE,
  location VARCHAR(100),
  installation_date DATE,
  user_id INTEGER
);



7. Implementation Phases

Phase 1: Core Hardware & Basic Switching

    Arduino control unit with relay switching

    Basic sensor integration

    Local WiFi connectivity

Phase 2: Cloud Integration

    API development

    Data storage

    Basic web dashboard

Phase 3: Mobile Application

    iOS/Android app development

    Push notifications

    Remote controls

Phase 4: Advanced Features

    Predictive analytics

    Machine learning for usage patterns

    Integration with smart home systems

8. Security Considerations

    Device Authentication: Each Arduino unit with unique certificates

    Data Encryption: TLS/SSL for all communications

    User Authentication: JWT tokens + OAuth2

    API Rate Limiting: Prevent abuse

    Regular Security Audits



9. Monitoring & Alerts System
class AlertSystem:
    def check_battery_level(self, percentage):
        if percentage < 45:
            send_alert("Battery low, switching to grid")
        if percentage < 20:
            send_urgent_alert("Battery critically low")
    
    def check_source_health(self):
        if not is_grid_available():
            log_outage("Grid", timestamp)
            notify_user("Grid power unavailable")
---------------------------------------------------------------------------------



---

## 2. POWER SOURCES & PRIORITY LOGIC

### Power Priority Order

1. ☀️ **Solar**
2. ⚡ **National Grid (LEC)**
3. 🔌 **Generator**

### Switching Conditions

| Condition             | Action               |
| --------------------- | -------------------- |
| Solar battery > 45%   | Use Solar            |
| Solar battery ≤ 45%   | Switch to Grid       |
| Grid unavailable      | Switch to Generator  |
| Solar recovers (>50%) | Switch back to Solar |

⚠️ Use **hysteresis** (45% → 50%) to avoid rapid switching.

---

## 3. HARDWARE COMPONENTS (RECOMMENDED)

### A. Microcontroller

Use **ESP32 (recommended)** instead of Arduino Uno:

* Built-in **Wi-Fi + Bluetooth**
* Faster
* More ADC pins
* Better for IoT

✅ **ESP32 Dev Module**

---

### B. Power Switching

You need **safe, electrical-grade switching**:

* **3× Contactors (AC-rated)**
  OR
* **Automatic Transfer Switch (ATS)** module

⚠️ **Do NOT switch high-voltage AC directly with Arduino relays**

Arduino controls **low-voltage relay → contactor coil**

---

### C. Sensors

#### 1. Solar Battery Percentage

Options:

* **Battery Voltage Sensor**
* **Battery Management System (BMS) with SOC output**
* **Coulomb Counter (Best accuracy)**

🔧 Recommended:

* INA219 / INA226 (Voltage + Current)
* Or BMS with UART / CAN

---

#### 2. Power Usage Monitoring

For **each power source**, you need:

* **Current Sensor** (per source)

  * SCT-013 (non-invasive)
  * ACS712 / ACS758

* **Voltage Sensor**

  * ZMPT101B (AC voltage)

You calculate:

```
Power (W) = Voltage × Current
Energy (kWh) = Power × Time
```

---

#### 3. Grid Availability Detection

* AC voltage detection via optocoupler or ZMPT101B
* If voltage < threshold → grid unavailable

---

#### 4. Generator Status

* Generator output voltage sensor
* Optional: fuel level sensor

---

## 4. FIRMWARE LOGIC (ESP32 / Arduino)

### Core Logic Flow

```pseudo
loop():
    readSolarBattery()
    readGridVoltage()
    readGeneratorVoltage()
    readPowerUsage()

    if solarAvailable AND battery > 45%:
        switchTo(SOLAR)

    else if gridAvailable:
        switchTo(GRID)

    else:
        switchTo(GENERATOR)

    sendDataToCloud()
    listenForRemoteCommands()
```

---

### Example Switching Logic (Simplified)

```cpp
if (solarBattery > 45 && solarAvailable) {
    activateSolar();
}
else if (gridAvailable) {
    activateGrid();
}
else {
    activateGenerator();
}
```

---

### Safety Rules (VERY IMPORTANT)

* **Break-before-make switching**
* Delay between switching (1–2 seconds)
* Never allow two sources ON at the same time
* Add **manual override switch**

---


Add User authentication and SuperAdmn dashboard . 
Keep the current  dashboard for system device users (households)