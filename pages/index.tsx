import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the main HTML page
    router.replace('/index.html');
  }, [router]);

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1>🏗️ CivilDoc AI</h1>
        <p>Redirecting to main application...</p>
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