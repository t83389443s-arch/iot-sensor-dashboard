import { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';

function App() {
  const [readings, setReadings] = useState([]);
  const [simulating, setSimulating] = useState(false);

  const sensorCollectionRef = collection(db, 'sensor_readings');

  // 1. Real-time Listener (ያለ Refresh ዳታውን በቀጥታ ከ Firebase መቀበል)
  useEffect(() => {
    const q = query(sensorCollectionRef, orderBy('timestamp', 'desc'), limit(8));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const liveData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));
      setReadings(liveData);
    });

    return () => unsubscribe();
  }, []);

  // 2. ሃርድዌር (ESP32/Quadcopter) ዳታ ሲልክ የሚመስል ሙከራ (Simulate Sensor)
  const sendSimulatedData = async () => {
    setSimulating(true);
    const randomHeartRate = Math.floor(Math.random() * (115 - 65 + 1)) + 65; // 65 - 115 BPM
    const randomTemp = (Math.random() * (38.5 - 36.2) + 36.2).toFixed(1);    // 36.2 - 38.5 °C
    const randomBattery = Math.floor(Math.random() * (100 - 70 + 1)) + 70;   // 70 - 100 %

    await addDoc(sensorCollectionRef, {
      heartRate: randomHeartRate,
      temperature: Number(randomTemp),
      battery: randomBattery,
      timestamp: serverTimestamp()
    });
    setSimulating(false);
  };

  const latest = readings[0] || { heartRate: '--', temperature: '--', battery: '--' };
  const isAlert = latest.heartRate > 100 || latest.temperature > 37.8;

  return (
    <div style={{ maxWidth: '750px', margin: '30px auto', fontFamily: 'Segoe UI, sans-serif', padding: '20px', backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #334155', paddingBottom: '15px', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#38bdf8' }}>📡 Engineering IoT Telemetry Dashboard</h2>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '13px' }}>
            Real-Time Cardio & System Monitoring (React + Firebase Firestore)
          </p>
        </div>
        <button
          onClick={sendSimulatedData}
          disabled={simulating}
          style={{ padding: '10px 16px', backgroundColor: '#10b981', color: '#0f172a', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {simulating ? 'በመላክ ላይ...' : '⚡ Simulate Sensor Data'}
        </button>
      </div>

      {/* Warning Banner if High Reading */}
      {isAlert && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fca5a5', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontWeight: 'bold', textAlign: 'center' }}>
          ⚠️ ማንቂያ (Alert): ከፍተኛ የልብ ምት ወይም የሙቀት መጠን ተመዝግቧል!
        </div>
      )}

      {/* Live Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '25px' }}>
        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', borderLeft: '4px solid #f43f5e' }}>
          <span style={{ color: '#94a3b8', fontSize: '13px' }}>የልብ ምት (Heart Rate)</span>
          <h1 style={{ margin: '8px 0 0', fontSize: '32px', color: '#f43f5e' }}>{latest.heartRate} <small style={{ fontSize: '16px' }}>BPM</small></h1>
        </div>

        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', borderLeft: '4px solid #f59e0b' }}>
          <span style={{ color: '#94a3b8', fontSize: '13px' }}>የሰውነት ሙቀት (Temperature)</span>
          <h1 style={{ margin: '8px 0 0', fontSize: '32px', color: '#f59e0b' }}>{latest.temperature} <small style={{ fontSize: '16px' }}>°C</small></h1>
        </div>

        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', borderLeft: '4px solid #38bdf8' }}>
          <span style={{ color: '#94a3b8', fontSize: '13px' }}>የድሮን ባትሪ (Drone Battery)</span>
          <h1 style={{ margin: '8px 0 0', fontSize: '32px', color: '#38bdf8' }}>{latest.battery} <small style={{ fontSize: '16px' }}>%</small></h1>
        </div>
      </div>

      {/* Recent Logs Table */}
      <h4 style={{ color: '#cbd5e1', marginBottom: '10px' }}>የቅርብ ጊዜ የሴንሰር መረጃዎች (Live Cloud Logs)</h4>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ backgroundColor: '#1e293b', color: '#38bdf8' }}>
              <th style={{ padding: '10px' }}>#</th>
              <th style={{ padding: '10px' }}>Heart Rate (BPM)</th>
              <th style={{ padding: '10px' }}>Temperature (°C)</th>
              <th style={{ padding: '10px' }}>Battery (%)</th>
              <th style={{ padding: '10px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((item, index) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #334155' }}>
                <td style={{ padding: '10px', color: '#94a3b8' }}>{index + 1}</td>
                <td style={{ padding: '10px', fontWeight: 'bold' }}>{item.heartRate} BPM</td>
                <td style={{ padding: '10px' }}>{item.temperature} °C</td>
                <td style={{ padding: '10px' }}>{item.battery}%</td>
                <td style={{ padding: '10px' }}>
                  {item.heartRate > 100 || item.temperature > 37.8 ? (
                    <span style={{ color: '#f87171', fontWeight: 'bold' }}>High / Alert</span>
                  ) : (
                    <span style={{ color: '#34d399' }}>Normal</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;
