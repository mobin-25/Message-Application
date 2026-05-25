# Quick Start & Testing Guide

## 1. Database Setup

```bash
# Connect to PostgreSQL
psql -U postgres

# Run the setup script
\i DATABASE_SETUP.sql

# Or manually:
CREATE DATABASE chatapp;
\c chatapp;
-- Then run all commands from DATABASE_SETUP.sql
```

## 2. Update Environment Variables

Edit `.env`:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/chatapp
JWT_SECRET=your_secret_key_here
```

## 3. Install Dependencies

```bash
npm install
```

## 4. Start the Server

```bash
npm run dev
```

Expected output:
```
✅ Database connected
🚀 Server running on port 5000
📡 WebSocket server ready for connections
```

## Testing with cURL

### Register a User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "publicKey": "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...",
    "encryptedPrivateKey": "encrypted_private_key_blob_here"
  }'
```

Response:
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "testuser",
    "email": "test@example.com",
    "publicKey": "..."
  }
}
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Get All Users

```bash
curl -X GET http://localhost:5000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

### Get Specific User's Public Key

```bash
curl -X GET http://localhost:5000/api/users/550e8400-e29b-41d4-a716-446655440000/public-key \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

### Get Conversations

```bash
curl -X GET http://localhost:5000/api/users/conversations \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

## Testing WebSocket Connection (Node.js Example)

Create `test-socket.js`:

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:5000', {
  auth: {
    token: 'YOUR_JWT_TOKEN_HERE'
  }
});

socket.on('connect', () => {
  console.log('✅ Connected to server');
  console.log('Socket ID:', socket.id);
});

socket.on('online_users', (data) => {
  console.log('Online users:', data.users);
});

socket.on('receive_message', (data) => {
  console.log('📩 New message:', data);
});

socket.on('user_online', (data) => {
  console.log('🟢 User online:', data);
});

socket.on('user_offline', (data) => {
  console.log('🔴 User offline:', data);
});

socket.on('disconnect', () => {
  console.log('❌ Disconnected');
});

// Send a message after 2 seconds
setTimeout(() => {
  socket.emit('send_message', {
    to: 'recipient_user_id_here',
    ciphertext: 'encrypted_message_here',
    iv: 'initialization_vector_here'
  });
}, 2000);

// Show typing indicator
setTimeout(() => {
  socket.emit('typing', { to: 'recipient_user_id_here' });
}, 3000);

// Stop typing
setTimeout(() => {
  socket.emit('stop_typing', { to: 'recipient_user_id_here' });
}, 5000);
```

Run it:
```bash
node test-socket.js
```

## Testing with Postman

1. **Create a new collection** called "Chat App"

2. **Auth → Register**
   - Method: POST
   - URL: `http://localhost:5000/api/auth/register`
   - Body (JSON):
   ```json
   {
     "username": "testuser",
     "email": "test@example.com",
     "password": "password123",
     "publicKey": "test_public_key",
     "encryptedPrivateKey": "test_encrypted_key"
   }
   ```
   - Copy the returned token

3. **Set Bearer Token**
   - Go to "Authorization" tab
   - Type: Bearer Token
   - Token: `[paste the jwt token here]`

4. **Users → Get All Users**
   - Method: GET
   - URL: `http://localhost:5000/api/users`
   - Authorization: Bearer Token (auto-filled)
   - Send

5. **Users → Get Public Key**
   - Method: GET
   - URL: `http://localhost:5000/api/users/[user_id]/public-key`
   - Send

## Common Issues

### "No token provided" Error
- Make sure you're sending the JWT token in the Authorization header
- Format: `Authorization: Bearer your_jwt_token_here`

### "Invalid token" Error
- Token might be expired (JWT expires in 7 days)
- User needs to login again

### Database connection error
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Verify database credentials

### WebSocket connection failed
- Make sure server is running on port 5000
- Check CLIENT_URL in .env
- Verify CORS configuration

## Database Queries (Optional)

View all users:
```sql
SELECT id, username, email, created_at FROM users;
```

View all messages:
```sql
SELECT * FROM messages ORDER BY created_at DESC;
```

View messages between two users:
```sql
SELECT * FROM messages 
WHERE (sender_id = 'user1_id' AND receiver_id = 'user2_id')
   OR (sender_id = 'user2_id' AND receiver_id = 'user1_id')
ORDER BY created_at ASC;
```

Delete a user (cascade deletes messages):
```sql
DELETE FROM users WHERE id = 'user_id';
```
