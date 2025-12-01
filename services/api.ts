
import { UploadedImage, UploadResponse } from '../types';

// --- IndexedDB Implementation for Persistent Local Storage ---
// This implementation ensures that images are stored permanently in the user's browser
// using IndexedDB. Data persists across browser sessions and restarts.

const DB_NAME = 'NanoBananaDB';
const DB_VERSION = 1;
const STORE_NAME = 'images';

// Helper to open DB
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('characterName', 'characterName', { unique: false });
      }
    };
  });
};

// Save a single image to IDB
const saveImageToDB = async (characterName: string, image: UploadedImage): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    
    // We store the file blob and metadata
    // The 'file' property contains the binary Blob data which IndexedDB supports natively.
    const record = {
      id: image.id,
      characterName,
      file: image.file,
      timestamp: image.timestamp,
      previewUrl: image.previewUrl, // Note: BLOB URLs are temporary, but we re-create them on fetch
      serverFilename: image.file.name
    };

    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Fetch images for a character
export const fetchCharacterImages = async (characterName: string): Promise<UploadedImage[]> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('characterName');
    const request = index.getAll(IDBKeyRange.only(characterName));

    request.onsuccess = () => {
      const records = request.result;
      const images: UploadedImage[] = records.map((rec: any) => ({
        id: rec.id,
        file: rec.file,
        // CRITICAL: We create a new Object URL from the stored Blob.
        // This URL is valid for the current browser session.
        previewUrl: URL.createObjectURL(rec.file), 
        timestamp: rec.timestamp,
        status: 'saved',
        progress: 100,
        serverFilename: rec.serverFilename
      }));
      resolve(images);
    };
    request.onerror = () => reject(request.error);
  });
};

// Get all unique character names
export const getAllCharacters = async (): Promise<string[]> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('characterName');
    const request = index.openKeyCursor(null, 'nextunique');
    const characters: string[] = [];

    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        characters.push(cursor.key as string);
        cursor.continue();
      } else {
        resolve(characters);
      }
    };
    request.onerror = () => reject(request.error);
  });
};

// Delete image from IDB
export const deleteImageFromDB = async (id: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// --- Upload Service ---

/**
 * Saves a single file to the persistent gallery (IndexedDB).
 * Simulates network progress for better UX.
 */
export const saveImageToGallery = async (
  characterName: string,
  image: UploadedImage,
  onProgress: (progress: number) => void
): Promise<{ success: boolean; message?: string }> => {
  
  try {
    // Simulate "upload" progress for better UX, even though writing to disk is fast.
    const steps = 5;
    for (let i = 1; i <= steps; i++) {
        await new Promise(r => setTimeout(r, 40)); // Short delay
        onProgress((i / steps) * 90);
    }
    
    // Perform the actual save to IndexedDB
    await saveImageToDB(characterName, image);
    
    onProgress(100);
    return { success: true, message: "Saved to gallery" };

  } catch (error: any) {
    console.error("Save error:", error);
    return { success: false, message: error.message || "Failed to save" };
  }
};

/**
 * Legacy support
 */
export const uploadCharacterGallery = async (
  characterName: string,
  files: File[]
): Promise<UploadResponse> => {
    return { success: false, message: "Use single file upload" };
};
