// src/utils.js

// Generates a simple unique ID for the session
export const generateSessionId = () => {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  // Fallback for older browsers
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

// Formats the timestamp for message display
export const formatTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};