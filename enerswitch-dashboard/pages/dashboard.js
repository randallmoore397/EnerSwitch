import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { getData, switchSource } from '../lib/api';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [targetSource, setTargetSource] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/');
      return;
    }

    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    // Fetch initial data
    getData(token).then(setData).catch(() => router.push('/'));

    // WebSocket connection
    const ws = new WebSocket('ws://localhost:8080');
    
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'data_update') {
        setData(message.data);
        setLastUpdate('Just now');
      }
    };

    setLoading(false);

    return () => ws.close();
  }, [router]);

  const handleSourceSwitch = async (source) => {
    const token = localStorage.getItem('token');
    try {
      await switchSource(token, source);
      setShowConfirm(false);
    } catch (err) {
      alert('Failed to switch source');
    }
  };

  const confirmSwitch = (source) => {
    setTargetSource(source);
    setShowConfirm(true);
  };

  if (loading || !user || !data) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>⚡ EnerSwitch</div>
        <div style={styles.sidebarRole}>
          {user.role.toUpperCase()}
        </div>
        <div style={styles.sidebarNav}>
          <div style={{...styles.navItem, ...styles.navItemActive}}>
            📊 Dashboard
          </div>
          <div style={styles.navItem}>📈 Analytics</div>
          <div style={styles.navItem}>📄 Reports</div>
          <div style={styles.navItem}>🕐 History</div>
          {user.role === 'admin' && (
            <>
              <div style={styles.navDivider}></div>
              <div style={styles.navItem}>⚙️ Configuration</div>
              <div style={styles.navItem}>👥 Users</div>
            </>
          )}
        </div>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.header}>
          <h1>Dashboard</h1>
          {user.role === 'admin' && (
            <div style={styles.adminBadge}>ADMIN CONTROLS ENABLED</div>
          )}
        </div>

        <div style={styles.statusBar}>
          <div style={styles.liveIndicator}>
            <div style={connected ? styles.pulseDot : styles.offlineDot}></div>
            <span style={{color: connected ? '#10b981' : '#ef4444', fontWeight: '500'}}>
              {connected ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
          <div style={styles.connectionStatus}>
            <div style={{...styles.statusIcon, background: connected ? '#10b981' : '#ef4444'}}></div>
            <span style={{fontSize: '14px', color: '#6b7280'}}>
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div style={{marginLeft: 'auto', fontSize: '14px', color: '#6b7280'}}>
            Last updated: {lastUpdate || 'Never'}
          </div>
        </div>

        <div style={styles.dashboardGrid}>
          <div style={styles.card}>
            <div style={styles.cardTitle}>CURRENT POWER SOURCE</div>
            <div style={styles.sourceIndicator}>
              <span style={styles.sourceBadge}>
                {data.source === 'solar' ? '☀️ SOLAR' : 
                 data.source === 'grid' ? '⚡ GRID' : '🔌 GENERATOR'}
              </span>
            </div>
          </div>
          
          <div style={styles.card}>
            <div style={styles.cardTitle}>BATTERY LEVEL</div>
            <div style={styles.cardValue}>{data.batteryPercentage.toFixed(0)}%</div>
            <div style={styles.batteryGauge}>
              <div style={{...styles.batteryFill, width: `${data.batteryPercentage}%`}}></div>
            </div>
          </div>
          
          <div style={styles.card}>
            <div style={styles.cardTitle}>POWER USAGE</div>
            <div style={styles.cardValue}>{data.powerUsage.toFixed(1)} kW</div>
            <div style={styles.cardLabel}>{data.voltage}V • {data.current}A</div>
          </div>
        </div>

        {user.role === 'admin' && (
          <div style={styles.controlPanel}>
            <div style={styles.controlTitle}>⚡ Manual Source Control</div>
            <div style={styles.controlButtons}>
              <button
                style={{...styles.btnControl, ...(data.source === 'solar' ? styles.btnControlActive : {})}}
                onClick={() => confirmSwitch('solar')}
              >
                <div style={{fontSize: '24px', marginBottom: '8px'}}>☀️</div>
                <div>SOLAR</div>
                <div style={{fontSize: '11px', color: data.source === 'solar' ? '#10b981' : '#6b7280', marginTop: '4px'}}>
                  {data.source === 'solar' ? '● ACTIVE' : 'Available'}
                </div>
              </button>
              <button
                style={{...styles.btnControl, ...(data.source === 'grid' ? styles.btnControlActive : {})}}
                onClick={() => confirmSwitch('grid')}
              >
                <div style={{fontSize: '24px', marginBottom: '8px'}}>⚡</div>
                <div>GRID</div>
                <div style={{fontSize: '11px', color: data.source === 'grid' ? '#10b981' : '#6b7280', marginTop: '4px'}}>
                  {data.source === 'grid' ? '● ACTIVE' : 'Available'}
                </div>
              </button>
              <button
                style={{...styles.btnControl, ...(data.source === 'generator' ? styles.btnControlActive : {})}}
                onClick={() => confirmSwitch('generator')}
              >
                <div style={{fontSize: '24px', marginBottom: '8px'}}>🔌</div>
                <div>GENERATOR</div>
                <div style={{fontSize: '11px', color: data.source === 'generator' ? '#10b981' : '#6b7280', marginTop: '4px'}}>
                  {data.source === 'generator' ? '● ACTIVE' : 'Offline'}
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {showConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitle}>Confirm Power Source Switch</div>
              <div style={styles.modalSubtitle}>You are about to manually switch the power source</div>
            </div>
            
            <div style={styles.switchInfo}>
              <div style={styles.switchRow}>
                <div style={styles.sourceLabel}>Current Source</div>
                <div style={styles.sourceValue}>
                  {data.source === 'solar' ? '☀️ SOLAR' : 
                   data.source === 'grid' ? '⚡ GRID' : '🔌 GENERATOR'}
                </div>
              </div>
              <div style={{textAlign: 'center', margin: '16px 0'}}>
                <div style={{fontSize: '24px', color: '#6b7280'}}>↓</div>
              </div>
              <div style={styles.switchRow}>
                <div style={styles.sourceLabel}>New Source</div>
                <div style={styles.sourceValue}>
                  {targetSource === 'solar' ? '☀️ SOLAR' : 
                   targetSource === 'grid' ? '⚡ GRID' : '🔌 GENERATOR'}
                </div>
              </div>
            </div>

            <div style={styles.modalActions}>
              <button
                style={styles.btnCancel}
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>
              <button
                style={styles.btnConfirm}
                onClick={() => handleSourceSwitch(targetSource)}
              >
                Confirm Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    fontFamily: 'Arial, sans-serif',
    background: '#f5f5f5',
    minHeight: '100vh'
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontSize: '18px'
  },
  sidebar: {
    width: '250px',
    background: '#1f2937',
    color: 'white',
    minHeight: '100vh',
    position: 'fixed'
  },
  sidebarHeader: {
    padding: '20px',
    background: '#111827',
    fontSize: '20px',
    fontWeight: 'bold'
  },
  sidebarRole: {
    padding: '8px 20px',
    background: '#2563eb',
    fontSize: '12px'
  },
  sidebarNav: {
    padding: '20px 0'
  },
  navItem: {
    padding: '12px 20px',
    color: '#d1d5db',
    cursor: 'pointer'
  },
  navItemActive: {
    background: '#111827',
    color: 'white'
  },
  navDivider: {
    borderTop: '1px solid #374151',
    margin: '10px 0'
  },
  mainContent: {
    marginLeft: '250px',
    flex: 1,
    padding: '30px'
  },
  header: {
    marginBottom: '30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  adminBadge: {
    background: '#2563eb',
    color: 'white',
    padding: '6px 12px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  statusBar: {
    display: 'flex',
    gap: '15px',
    alignItems: 'center',
    marginBottom: '30px',
    padding: '15px',
    background: 'white',
    borderRadius: '8px'
  },
  liveIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  pulseDot: {
    width: '10px',
    height: '10px',
    background: '#10b981',
    borderRadius: '50%',
    animation: 'pulse 2s infinite'
  },
  offlineDot: {
    width: '10px',
    height: '10px',
    background: '#ef4444',
    borderRadius: '50%'
  },
  connectionStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  statusIcon: {
    width: '12px',
    height: '12px',
    borderRadius: '50%'
  },
  dashboardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px',
    marginBottom: '30px'
  },
  card: {
    background: 'white',
    padding: '24px',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  },
  cardTitle: {
    fontSize: '14px',
    color: '#6b7280',
    marginBottom: '12px'
  },
  cardValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#111827'
  },
  cardLabel: {
    fontSize: '12px',
    color: '#9ca3af',
    marginTop: '8px'
  },
  sourceIndicator: {
    textAlign: 'center'
  },
  sourceBadge: {
    display: 'inline-block',
    padding: '8px 16px',
    background: '#fbbf24',
    color: '#78350f',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '18px'
  },
  batteryGauge: {
    width: '100%',
    height: '20px',
    background: '#e5e7eb',
    borderRadius: '10px',
    overflow: 'hidden',
    marginTop: '12px'
  },
  batteryFill: {
    height: '100%',
    background: '#10b981'
  },
  controlPanel: {
    background: 'white',
    padding: '24px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '2px solid #2563eb'
  },
  controlTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#111827'
  },
  controlButtons: {
    display: 'flex',
    gap: '12px'
  },
  btnControl: {
    flex: 1,
    padding: '16px',
    border: '2px solid #e5e7eb',
    background: 'white',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  btnControlActive: {
    borderColor: '#2563eb',
    background: '#2563eb',
    color: 'white'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modal: {
    background: 'white',
    padding: '30px',
    borderRadius: '12px',
    maxWidth: '450px',
    width: '90%',
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
  },
  modalHeader: {
    marginBottom: '20px'
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: '8px'
  },
  modalSubtitle: {
    fontSize: '14px',
    color: '#6b7280'
  },
  switchInfo: {
    background: '#f3f4f6',
    padding: '20px',
    borderRadius: '8px',
    margin: '20px 0'
  },
  switchRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '12px'
  },
  sourceLabel: {
    fontSize: '14px',
    color: '#6b7280'
  },
  sourceValue: {
    fontSize: '18px',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  modalActions: {
    display: 'flex',
    gap: '12px',
    marginTop: '24px'
  },
  btnCancel: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    background: '#f3f4f6',
    color: '#374151'
  },
  btnConfirm: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    background: '#2563eb',
    color: 'white'
  }
};