# Frontend Client Security - Important Clarification

## ❌ What NOT to Do

**NEVER put service account keys directly in frontend JavaScript code!**

```javascript
// ❌ NEVER DO THIS - Exposes credentials to all users
const serviceAccount = {
  "type": "service_account",
  "project_id": "com-f5-parm",
  "private_key": "-----BEGIN PRIVATE KEY-----..."
};
```

## ✅ Correct Architecture for Frontend Clients

### Option 1: Backend Proxy (Recommended)
```
Frontend (React/Vue/etc) → Your Backend API → Good Neighbor MCP
                                ↑
                        Uses Service Account
```

### Option 2: Firebase Authentication + Custom Claims
```
Frontend → Firebase Auth → Cloud Functions → Good Neighbor MCP
                              ↑
                      Uses Service Account
```

### Option 3: Identity-Aware Proxy (IAP)
```
Frontend → Google IAP → Good Neighbor MCP
              ↑
      User Authentication
```

## 🔐 Secure Frontend Implementation

### Frontend Code (React Example)
```javascript
// ✅ CORRECT - Frontend calls your backend
class ChatService {
  constructor() {
    this.backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:3002';
  }

  async sendChatMessage(message) {
    const response = await fetch(`${this.backendUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await this.getUserToken()}` // User's token, not service account
      },
      body: JSON.stringify({ message })
    });
    
    return response.json();
  }

  async getUserToken() {
    // Get user's authentication token (Firebase, Auth0, etc.)
    return localStorage.getItem('userToken');
  }
}
```

### Backend Validation
```javascript
// ✅ Backend validates user and uses service account
app.post('/api/chat', async (req, res) => {
  try {
    // 1. Validate user's token
    const userToken = req.headers.authorization?.replace('Bearer ', '');
    const user = await validateUserToken(userToken);
    
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // 2. Use service account to call MCP server
    const result = await callMCPServerWithServiceAccount(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

## 🚀 Alternative: Firebase Functions Approach

If you want a serverless solution:

```javascript
// Cloud Function (uses service account securely)
const functions = require('firebase-functions');
const { GoogleAuth } = require('google-auth-library');

exports.chatProxy = functions.https.onCall(async (data, context) => {
  // Verify user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  // Use service account to call MCP server
  const auth = new GoogleAuth({
    keyFile: './goodneighbor-frontend-chat-key.json',
    scopes: ['https://www.googleapis.com/auth/cloud-platform']
  });

  const accessToken = await auth.getAccessToken();
  
  // Call MCP server with service account token
  const response = await fetch('https://your-mcp-server/mcp/call', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });

  return response.json();
});
```

Frontend calls Firebase Function:
```javascript
// Frontend calls Firebase Function
import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();
const chatProxy = httpsCallable(functions, 'chatProxy');

async function sendMessage(message) {
  try {
    const result = await chatProxy({ 
      tool: 'search_posts', 
      arguments: { query: message } 
    });
    return result.data;
  } catch (error) {
    console.error('Chat error:', error);
  }
}
```

## 🔑 User Authentication Options

### Firebase Auth
```javascript
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

const auth = getAuth();
const provider = new GoogleAuthProvider();

const signIn = async () => {
  const result = await signInWithPopup(auth, provider);
  return result.user.accessToken;
};
```

### Auth0
```javascript
import { useAuth0 } from '@auth0/auth0-react';

function ChatComponent() {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  const sendMessage = async (message) => {
    if (!isAuthenticated) return;
    
    const token = await getAccessTokenSilently();
    // Send to your backend with user token
  };
}
```

## 📋 Security Checklist

✅ **Service account keys stay on server-side only**  
✅ **Frontend uses user authentication (Firebase, Auth0, etc.)**  
✅ **Backend validates user tokens before using service account**  
✅ **HTTPS everywhere**  
✅ **CORS properly configured**  
✅ **Rate limiting implemented**  
✅ **Input validation on backend**  
✅ **Logging and monitoring**  

## 🎯 Recommended Implementation

1. **Use the backend server I created** (`frontend-chat-backend-example.js`)
2. **Add user authentication** to your frontend (Firebase Auth recommended)
3. **Validate user tokens** in your backend before calling MCP server
4. **Deploy backend** to a secure hosting platform
5. **Frontend calls your backend**, not MCP server directly

The service account I created is perfect for this architecture - it just needs to stay on the server side!
