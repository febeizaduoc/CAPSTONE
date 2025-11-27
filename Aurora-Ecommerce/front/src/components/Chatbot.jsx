import React, { useState } from 'react';
import { FloatButton, Drawer, Input, Button, List } from 'antd';
import { CommentOutlined, SendOutlined } from '@ant-design/icons';

const Chatbot = () => {
  const [visible, setVisible] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');

  const initialMessage = {
    sender: 'auri',
    text: '¡Hola, soy Auri!🌷 En Aurora la moda nace con luz propia. ¿Te ayudo a brillar hoy? 💫'
  };

  const handleOpen = () => {
    setVisible(true);
    if (messages.length === 0) {
      setMessages([initialMessage]);
    }
  };

  const handleClose = () => {
    setVisible(false);
    setMessages([]);
  };

  const handleSend = async () => {
    if (inputValue.trim() === '') return;

    const userMessage = {
      sender: 'user',
      text: inputValue,
    };

    const pregunta = inputValue; // guardo para enviar al backend
    setMessages([...messages, userMessage]);
    setInputValue('');

    try {
      const response = await fetch("http://localhost:8000/chatbot/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ pregunta })
      });

      const data = await response.json();

      const auriResponse = {
        sender: "auri",
        text: data.respuesta || "Lo siento, no pude entender la respuesta 💬"
      };

      setMessages(prev => [...prev, auriResponse]);
      
    } catch (error) {
      setMessages(prev => [...prev, {
        sender: "auri",
        text: "Hubo un error comunicándome con el servidor. 💥"
      }]);
    }
  };

  // Esta función convierte el texto con formato Markdown de enlace a un elemento <a> de HTML.
  const renderMessageText = (text) => {
    const linkRegex = /\[(.*?)\]\((.*?)\)/;
    const match = text.match(linkRegex);

    // Si no hay un enlace en el formato [texto](url), devuelve el texto tal cual.
    if (!match) {
      return text;
    }

    // Si encuentra un enlace, lo divide y crea un componente de React.
    const textBeforeLink = text.substring(0, match.index);
    const linkText = match[1];
    const linkUrl = match[2];
    const textAfterLink = text.substring(match.index + match[0].length);

    return (
      <span>
        {textBeforeLink}
        <a href={linkUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'green', textDecoration: 'underline' }}>{linkText}</a>
        {textAfterLink}
      </span>
    );
  };

  return (
    <>
      <FloatButton
        icon={<CommentOutlined style={{ fontSize: '30px' }} />}
        type="primary"
        onClick={handleOpen}
        style={{
          right: 24,
          bottom: 24,
          width: '60px',
          height: '60px',
          display: 'flex',
          alignItems: 'center',
        }}
      />

      <Drawer
        title="Chat con Auri 🌷"
        placement="right"
        onClose={handleClose}
        open={visible}
        width={400}
        bodyStyle={{ height: 'calc(100% - 55px)', display: 'flex', flexDirection: 'column' }}
      >
        <List
          itemLayout="horizontal"
          dataSource={messages}
          style={{ flex: 1, overflowY: 'auto', marginBottom: 16 }}
          renderItem={item => (
            <List.Item style={{ borderBottom: 'none', textAlign: item.sender === 'user' ? 'right' : 'left' }}>
              <div style={{
                display: 'inline-block',
                padding: '8px 12px',
                borderRadius: '12px',
                backgroundColor: item.sender === 'user' ? '#1890ff' : '#f0f0f0',
                color: item.sender === 'user' ? 'white' : 'black',
                maxWidth: '80%'
              }}>
                {item.sender === 'auri' ? renderMessageText(item.text) : item.text}
              </div>
            </List.Item>
          )}
        />

        <div style={{ display: 'flex' }}>
          <Input
            placeholder="Escribe un mensaje..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onPressEnter={handleSend}
          />
          <Button
            icon={<SendOutlined />}
            type="primary"
            onClick={handleSend}
            style={{ marginLeft: 8 }}
          />
        </div>
      </Drawer>
    </>
  );
};

export default Chatbot;
