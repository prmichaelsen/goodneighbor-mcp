# Streaming Solutions for Frontend Chat

## 🌊 Streaming Options Overview

### Option 1: Server-Sent Events (SSE) - Recommended
```
Frontend → Your Backend (SSE endpoint) → Good Neighbor MCP → Stream back
```

### Option 2: WebSockets
```
Frontend ↔ WebSocket Server → Good Neighbor MCP → Stream back
```

### Option 3: Polling with Chunked Responses
```
Frontend → Backend (chunked transfer) → Good Neighbor MCP → Stream back
```

## 🚀 Option 1: Server-Sent Events Implementation

### Backend with SSE Support
```javascript
// streaming-backend.js
const express = require('express');
const { GoogleAuth } = require('google-auth-library');

const app = express();
app.use(express.json());

// SSE endpoint for streaming chat
app.post('/api/chat/stream', async (req, res) => {
  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Cache-Control'
  });

  try {
    const { message, tool, arguments: toolArgs } = req.body;
    
    // Send initial status
    res.write(`data: ${JSON.stringify({ type: 'status', message: 'Processing...' })}\n\n`);

    // Get service account token
    const auth = new GoogleAuth({
      keyFile: './goodneighbor-frontend-chat-key.json',
      scopes: ['https://www.googleapis.com/auth/cloud-platform']
    });
    
    const authClient = await auth.getClient();
    const accessToken = await authClient.getAccessToken();

    // Determine MCP request
    let mcpRequest;
    if (message) {
      mcpRequest = parseChatMessage(message);
      res.write(`data: ${JSON.stringify({ type: 'parsed', command: mcpRequest.tool })}\n\n`);
    } else {
      mcpRequest = { tool, arguments: toolArgs };
    }

    // Call MCP server
    res.write(`data: ${JSON.stringify({ type: 'calling', tool: mcpRequest.tool })}\n\n`);
    
    const mcpResponse = await fetch(`${process.env.MCP_SERVER_URL}/mcp/call`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mcpRequest)
    });

    if (!mcpResponse.ok) {
      throw new Error(`MCP server error: ${mcpResponse.status}`);
    }

    const result = await mcpResponse.json();

    // Stream the result in chunks
    if (result.data && Array.isArray(result.data)) {
      // Stream array items one by one
      for (let i = 0; i < result.data.length; i++) {
        res.write(`data: ${JSON.stringify({ 
          type: 'item', 
          index: i, 
          total: result.data.length,
          data: result.data[i] 
        })}\n\n`);
        
        // Add small delay for streaming effect
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } else {
      // Stream single result
      res.write(`data: ${JSON.stringify({ type: 'result', data: result })}\n\n`);
    }

    // Send completion
    res.write(`data: ${JSON.stringify({ type: 'complete' })}\n\n`);
    res.end();

  } catch (error) {
    res.write(`data: ${JSON.stringify({ 
      type: 'error', 
      message: error.message 
    })}\n\n`);
    res.end();
  }
});

function parseChatMessage(message) {
  const trimmed = message.trim();
  
  if (trimmed.startsWith('/search ')) {
    return {
      tool: 'search_posts',
      arguments: { query: trimmed.replace('/search ', ''), hitsPerPage: 10 }
    };
  }
  
  if (trimmed === '/feeds') {
    return {
      tool: 'get_feeds',
      arguments: { limit: 10 }
    };
  }
  
  // Default search
  return {
    tool: 'search_posts',
    arguments: { query: trimmed, hitsPerPage: 5 }
  };
}

app.listen(3002, () => {
  console.log('Streaming backend running on port 3002');
});
```

### Frontend SSE Client
```javascript
// streaming-chat-client.js
class StreamingChatClient {
  constructor(backendUrl = 'http://localhost:3002') {
    this.backendUrl = backendUrl;
  }

  async sendMessage(message, onUpdate, onComplete, onError) {
    try {
      const response = await fetch(`${this.backendUrl}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              switch (data.type) {
                case 'status':
                  onUpdate({ type: 'status', message: data.message });
                  break;
                case 'parsed':
                  onUpdate({ type: 'info', message: `Using tool: ${data.command}` });
                  break;
                case 'calling':
                  onUpdate({ type: 'info', message: `Calling ${data.tool}...` });
                  break;
                case 'item':
                  onUpdate({ 
                    type: 'item', 
                    data: data.data, 
                    progress: `${data.index + 1}/${data.total}` 
                  });
                  break;
                case 'result':
                  onUpdate({ type: 'result', data: data.data });
                  break;
                case 'complete':
                  onComplete();
                  return;
                case 'error':
                  onError(new Error(data.message));
                  return;
              }
            } catch (parseError) {
              console.warn('Failed to parse SSE data:', line);
            }
          }
        }
      }
    } catch (error) {
      onError(error);
    }
  }
}

// Usage example
const chatClient = new StreamingChatClient();

function sendChatMessage() {
  const message = document.getElementById('messageInput').value;
  const outputDiv = document.getElementById('chatOutput');
  
  // Clear previous output
  outputDiv.innerHTML = '';
  
  chatClient.sendMessage(
    message,
    // onUpdate
    (update) => {
      const div = document.createElement('div');
      
      switch (update.type) {
        case 'status':
          div.className = 'status-message';
          div.textContent = update.message;
          break;
        case 'info':
          div.className = 'info-message';
          div.textContent = update.message;
          break;
        case 'item':
          div.className = 'result-item';
          div.innerHTML = `
            <div class="progress">${update.progress}</div>
            <div class="content">${JSON.stringify(update.data, null, 2)}</div>
          `;
          break;
        case 'result':
          div.className = 'final-result';
          div.innerHTML = `<pre>${JSON.stringify(update.data, null, 2)}</pre>`;
          break;
      }
      
      outputDiv.appendChild(div);
      outputDiv.scrollTop = outputDiv.scrollHeight;
    },
    // onComplete
    () => {
      const div = document.createElement('div');
      div.className = 'complete-message';
      div.textContent = '✅ Complete';
      outputDiv.appendChild(div);
    },
    // onError
    (error) => {
      const div = document.createElement('div');
      div.className = 'error-message';
      div.textContent = `❌ Error: ${error.message}`;
      outputDiv.appendChild(div);
    }
  );
}
```

## 🔌 Option 2: WebSocket Implementation

### WebSocket Backend
```javascript
// websocket-backend.js
const WebSocket = require('ws');
const { GoogleAuth } = require('google-auth-library');

const wss = new WebSocket.Server({ port: 8080 });

const auth = new GoogleAuth({
  keyFile: './goodneighbor-frontend-chat-key.json',
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', async (message) => {
    try {
      const request = JSON.parse(message);
      
      // Send acknowledgment
      ws.send(JSON.stringify({ type: 'ack', message: 'Processing...' }));

      // Get service account token
      const authClient = await auth.getClient();
      const accessToken = await authClient.getAccessToken();

      // Call MCP server
      const mcpResponse = await fetch(`${process.env.MCP_SERVER_URL}/mcp/call`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      const result = await mcpResponse.json();

      // Stream results
      if (result.data && Array.isArray(result.data)) {
        for (let i = 0; i < result.data.length; i++) {
          ws.send(JSON.stringify({
            type: 'item',
            index: i,
            total: result.data.length,
            data: result.data[i]
          }));
          
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      ws.send(JSON.stringify({ type: 'complete', result }));

    } catch (error) {
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});
```

### WebSocket Frontend
```javascript
// websocket-client.js
class WebSocketChatClient {
  constructor(wsUrl = 'ws://localhost:8080') {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.messageHandlers = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      
      this.ws.onopen = () => {
        console.log('WebSocket connected');
        resolve();
      };
      
      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        reject(error);
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };
    });
  }

  sendMessage(tool, arguments, onUpdate, onComplete, onError) {
    const messageId = Date.now().toString();
    
    this.messageHandlers.set(messageId, {
      onUpdate,
      onComplete,
      onError
    });

    this.ws.send(JSON.stringify({
      id: messageId,
      tool,
      arguments
    }));
  }

  handleMessage(data) {
    const handler = this.messageHandlers.get(data.id);
    if (!handler) return;

    switch (data.type) {
      case 'ack':
      case 'item':
        handler.onUpdate(data);
        break;
      case 'complete':
        handler.onComplete(data.result);
        this.messageHandlers.delete(data.id);
        break;
      case 'error':
        handler.onError(new Error(data.message));
        this.messageHandlers.delete(data.id);
        break;
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}
```

## 📱 React Component Example

```jsx
// StreamingChatComponent.jsx
import React, { useState, useRef, useEffect } from 'react';

const StreamingChatComponent = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const chatClientRef = useRef(null);

  useEffect(() => {
    // Initialize streaming client
    chatClientRef.current = new StreamingChatClient('http://localhost:3002');
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;

    setIsStreaming(true);
    const userMessage = { type: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMessage]);
    
    const currentInput = input;
    setInput('');

    try {
      await chatClientRef.current.sendMessage(
        currentInput,
        // onUpdate
        (update) => {
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1];
            if (lastMessage && lastMessage.type === 'assistant' && lastMessage.streaming) {
              // Update existing streaming message
              return prev.map((msg, index) => 
                index === prev.length - 1 
                  ? { ...msg, updates: [...(msg.updates || []), update] }
                  : msg
              );
            } else {
              // Create new streaming message
              return [...prev, {
                type: 'assistant',
                streaming: true,
                updates: [update],
                timestamp: Date.now()
              }];
            }
          });
        },
        // onComplete
        () => {
          setMessages(prev => 
            prev.map((msg, index) => 
              index === prev.length - 1 
                ? { ...msg, streaming: false }
                : msg
            )
          );
          setIsStreaming(false);
        },
        // onError
        (error) => {
          setMessages(prev => [...prev, {
            type: 'error',
            content: error.message,
            timestamp: Date.now()
          }]);
          setIsStreaming(false);
        }
      );
    } catch (error) {
      console.error('Chat error:', error);
      setIsStreaming(false);
    }
  };

  return (
    <div className="streaming-chat">
      <div className="messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.type}`}>
            {message.type === 'assistant' && message.streaming ? (
              <div className="streaming-content">
                {message.updates?.map((update, i) => (
                  <div key={i} className={`update ${update.type}`}>
                    {update.type === 'item' && (
                      <div className="result-item">
                        <div className="progress">{update.progress}</div>
                        <pre>{JSON.stringify(update.data, null, 2)}</pre>
                      </div>
                    )}
                    {update.type === 'status' && (
                      <div className="status">{update.message}</div>
                    )}
                  </div>
                ))}
                {message.streaming && <div className="typing-indicator">●●●</div>}
              </div>
            ) : (
              <div>{message.content}</div>
            )}
          </div>
        ))}
      </div>
      
      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type a message..."
          disabled={isStreaming}
        />
        <button onClick={sendMessage} disabled={isStreaming || !input.trim()}>
          {isStreaming ? 'Streaming...' : 'Send'}
        </button>
      </div>
    </div>
  );
};

export default StreamingChatComponent;
```

## 🎯 Recommendation

For your frontend chat webapp, I recommend **Server-Sent Events (SSE)** because:

1. ✅ **Simple to implement** - Works with standard HTTP
2. ✅ **Firewall friendly** - Uses standard HTTP ports
3. ✅ **Auto-reconnection** - Built-in browser support
4. ✅ **Service account compatible** - Works with your existing setup
5. ✅ **Scalable** - Can handle many concurrent connections

The service account you created works perfectly with all these streaming approaches!
