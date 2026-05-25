# Chat App Backend

End-to-end encrypted messaging backend built with Node.js, Express, Socket.io, and PostgreSQL.

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up PostgreSQL database**
   
   First, create the database:
   ```bash
   psql -U postgres
   ```
   
   Then run the database setup script:
   ```bash
   psql -U postgres -d postgres -f DATABASE_SETUP.sql
   ```
   
   Or if you prefer to set it up manually:
   ```sql
   CREATE DATABASE chatapp;
   ```
   Then open the DATABASE_SETUP.sql file and run the SQL commands.

3. **Configure environment variables**
   
   Update `.env` file with your database credentials:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/chatapp
   JWT_SECRET=your_super_secret_jwt_key
   CLIENT_URL=http://localhost:3000
   NODE_ENV=development
   ```

## Running the Server

### Development mode (with auto-reload)
```bash
npm run dev
```

### Production mode
```bash
npm start
```

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication

**Register**
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "publicKey": "-----BEGIN PUBLIC KEY-----...",
  "encryptedPrivateKey": "encrypted_key_blob"
}

Response:
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "username": "john_doe",
    "email": "john@example.com",
    "publicKey": "..."
  }
}
```

**Login**
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response:
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "username": "john_doe",
    "publicKey": "...",
    "encryptedPrivateKey": "..."
  }
}
```

### Users

**Get all users**
```
GET /api/users
Authorization: Bearer jwt_token_here

Response:
{
  "users": [
    {
      "id": "uuid",
      "username": "jane_doe",
      "email": "jane@example.com",
      "public_key": "..."
    }
  ]
}
```

**Get user's public key**
```
GET /api/users/:id/public-key
Authorization: Bearer jwt_token_here

Response:
{
  "user": {
    "id": "uuid",
    "username": "jane_doe",
    "public_key": "..."
  }
}
```

**Get message history**
```
GET /api/users/messages/:otherUserId
Authorization: Bearer jwt_token_here

Response:
{
  "messages": [
    {
      "id": "uuid",
      "sender_id": "uuid",
      "receiver_id": "uuid",
      "ciphertext": "encrypted_message",
      "iv": "initialization_vector",
      "created_at": "2024-05-25T10:30:00Z"
    }
  ]
}
```

**Get conversations**
```
GET /api/users/conversations
Authorization: Bearer jwt_token_here

Response:
{
  "conversations": [
    {
      "other_user_id": "uuid",
      "username": "jane_doe",
      "email": "jane@example.com",
      "last_message_time": "2024-05-25T10:30:00Z"
    }
  ]
}
```

## WebSocket Events

### Client → Server

**send_message**
```javascript
socket.emit('send_message', {
  to: 'recipient_user_id',
  ciphertext: 'encrypted_message_content',
  iv: 'initialization_vector'
});
```

**typing**
```javascript
socket.emit('typing', {
  to: 'recipient_user_id'
});
```

**stop_typing**
```javascript
socket.emit('stop_typing', {
  to: 'recipient_user_id'
});
```

### Server → Client

**receive_message**
```javascript
socket.on('receive_message', (data) => {
  console.log('New message:', data);
  // {
  //   id, sender_id, receiver_id, ciphertext, iv, created_at
  // }
});
```

**message_sent**
```javascript
socket.on('message_sent', (data) => {
  console.log('Message confirmed:', data);
  // { id, receiver_id, created_at }
});
```

**user_online**
```javascript
socket.on('user_online', (data) => {
  console.log('User came online:', data);
  // { userId, username }
});
```

**user_offline**
```javascript
socket.on('user_offline', (data) => {
  console.log('User went offline:', data);
  // { userId }
});
```

**online_users**
```javascript
socket.on('online_users', (data) => {
  console.log('Current online users:', data.users);
});
```

**user_typing**
```javascript
socket.on('user_typing', (data) => {
  console.log('User is typing:', data);
  // { from, username }
});
```

**user_stop_typing**
```javascript
socket.on('user_stop_typing', (data) => {
  console.log('User stopped typing:', data);
  // { from }
});
```

## Security Features

- ✅ JWT authentication with expiration
- ✅ Password hashing with bcrypt (12 rounds)
- ✅ End-to-End Encryption (E2EE) - messages stored as ciphertext
- ✅ CORS protection
- ✅ Input validation
- ✅ Private keys never stored on server (encrypted locally)

## Architecture

```
Backend (Node.js + Express)
    ↓
Authentication Layer (JWT + bcrypt)
    ↓
Database (PostgreSQL)
    ↓
WebSocket Server (Socket.io)
    ↓
Encryption Layer (Web Crypto API - client-side)
```

## File Structure

```
backend/
├── src/
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js            # Auth endpoints (register, login)
│   │   └── users.js           # User endpoints
│   ├── socket/
│   │   └── handler.js         # WebSocket event handlers
│   └── server.js              # Main server entry point
├── .env                       # Environment variables
├── package.json               # Dependencies
└── DATABASE_SETUP.sql         # Database schema
```

## Next Steps

1. Set up the PostgreSQL database using `DATABASE_SETUP.sql`
2. Configure `.env` with your database credentials
3. Run `npm run dev` to start the development server
4. Build the frontend (React/Next.js) to connect to this backend

## Troubleshooting

### Connection refused to database
- Make sure PostgreSQL is running
- Check DATABASE_URL in `.env`
- Verify database credentials

### Port already in use
- Change PORT in `.env`
- Or kill the process: `lsof -i :5000` and `kill -9 <PID>`

### Token expired
- Frontend needs to refresh token before re-login
- Implement token refresh mechanism

## License

MIT
