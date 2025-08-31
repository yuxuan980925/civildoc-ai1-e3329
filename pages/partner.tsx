import { useEffect } from 'react';

export default function Partner() {
  useEffect(() => {
    // Redirect to the partner demo HTML page
    window.location.href = '/partner-demo.html';
  }, []);

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1>🤝 Partner Presentation</h1>
        <p>Redirecting to partner demo...</p>
        <div style={{ 
          border: '2px solid #3b82f6', 
          borderRadius: '50%', 
          borderTop: '2px solid transparent',
          width: '24px', 
          height: '24px', 
          animation: 'spin 1s linear infinite',
          margin: '20px auto'
        }}></div>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}
