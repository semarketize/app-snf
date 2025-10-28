/**
 * Secure localStorage utilities with encryption
 * Protects sensitive draft data from unauthorized access
 */

const STORAGE_KEY_PREFIX = 'secure_';
const ENCRYPTION_KEY_NAME = 'app_encryption_key';

/**
 * Generate or retrieve an encryption key from sessionStorage
 * The key persists only for the session duration
 */
async function getOrCreateEncryptionKey(): Promise<CryptoKey> {
  const storedKey = sessionStorage.getItem(ENCRYPTION_KEY_NAME);
  
  if (storedKey) {
    const keyData = JSON.parse(storedKey);
    return await crypto.subtle.importKey(
      'jwk',
      keyData,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  }
  
  // Generate new key
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  
  // Store for session
  const exportedKey = await crypto.subtle.exportKey('jwk', key);
  sessionStorage.setItem(ENCRYPTION_KEY_NAME, JSON.stringify(exportedKey));
  
  return key;
}

/**
 * Encrypt data and store in localStorage
 */
export async function setSecureItem(key: string, data: any): Promise<void> {
  try {
    const encryptionKey = await getOrCreateEncryptionKey();
    const jsonData = JSON.stringify(data);
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(jsonData);
    
    // Generate random IV for each encryption
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    // Encrypt the data
    const encryptedData = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      encryptionKey,
      dataBuffer
    );
    
    // Combine IV and encrypted data for storage
    const combined = new Uint8Array(iv.length + encryptedData.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encryptedData), iv.length);
    
    // Convert to base64 and store
    const base64 = btoa(String.fromCharCode(...combined));
    localStorage.setItem(STORAGE_KEY_PREFIX + key, base64);
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to securely store data');
  }
}

/**
 * Retrieve and decrypt data from localStorage
 */
export async function getSecureItem<T>(key: string): Promise<T | null> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!stored) return null;
    
    const encryptionKey = await getOrCreateEncryptionKey();
    
    // Decode base64
    const combined = Uint8Array.from(atob(stored), c => c.charCodeAt(0));
    
    // Extract IV and encrypted data
    const iv = combined.slice(0, 12);
    const encryptedData = combined.slice(12);
    
    // Decrypt
    const decryptedData = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      encryptionKey,
      encryptedData
    );
    
    // Convert back to JSON
    const decoder = new TextDecoder();
    const jsonData = decoder.decode(decryptedData);
    
    return JSON.parse(jsonData) as T;
  } catch (error) {
    console.error('Decryption failed:', error);
    // Return null if decryption fails (key might have changed)
    return null;
  }
}

/**
 * Remove encrypted item from localStorage
 */
export function removeSecureItem(key: string): void {
  localStorage.removeItem(STORAGE_KEY_PREFIX + key);
}

/**
 * Clear all secure items from localStorage
 */
export function clearSecureStorage(): void {
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith(STORAGE_KEY_PREFIX)) {
      localStorage.removeItem(key);
    }
  });
  sessionStorage.removeItem(ENCRYPTION_KEY_NAME);
}
