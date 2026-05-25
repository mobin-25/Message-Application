-- Database Setup Script for Chat App
-- Run this in your PostgreSQL client

-- Create database
CREATE DATABASE chatapp;

-- Connect to the database
\c chatapp;

-- Create UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  public_key TEXT NOT NULL,
  encrypted_private_key TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Messages table - stores encrypted messages
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Conversations table - for faster conversation retrieval
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user1_id, user2_id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_receiver ON messages(receiver_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Add comments for documentation
COMMENT ON TABLE users IS 'Stores user account information with encrypted private keys';
COMMENT ON TABLE messages IS 'Stores end-to-end encrypted messages (server cannot decrypt)';
COMMENT ON COLUMN messages.ciphertext IS 'RSA encrypted message (only recipient can decrypt)';
COMMENT ON COLUMN messages.iv IS 'Initialization vector for encryption';
COMMENT ON COLUMN users.encrypted_private_key IS 'User private key encrypted with password-derived key';

-- Create view for active conversations
CREATE VIEW active_conversations AS
SELECT DISTINCT
  CASE 
    WHEN m.sender_id = u.id THEN m.receiver_id 
    ELSE m.sender_id 
  END as other_user_id,
  u.id as user_id,
  MAX(m.created_at) as last_message_time
FROM messages m
JOIN users u ON u.id IN (m.sender_id, m.receiver_id)
GROUP BY u.id, other_user_id;
