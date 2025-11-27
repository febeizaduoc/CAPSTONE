import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import 'antd/dist/reset.css';
import { ConfigProvider, theme } from 'antd';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm, 
        token: {
          fontFamily: 'Montserrat, sans-serif', 
          colorPrimary: '#ff69b4', 
          borderRadius: 8, 
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
