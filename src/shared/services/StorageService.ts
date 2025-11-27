import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { Step } from '../types';

/**
 * IndexedDB Schema
 */
interface RecordlyDB extends DBSchema {
  current_recording: {
    key: string;
    value: Step;
    indexes: { 
      'by-timestamp': number;
      'by-type': string;
    };
  };
}

/**
 * Storage Service for managing recording persistence
 */
export class StorageService {
  private static readonly DB_NAME = 'recordly-db';
  private static readonly DB_VERSION = 1;
  private static readonly STORE_NAME = 'current_recording';
  
  private static dbPromise: Promise<IDBPDatabase<RecordlyDB>> | null = null;

  /**
   * Initialize the IndexedDB database
   */
  private static async getDB(): Promise<IDBPDatabase<RecordlyDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<RecordlyDB>(this.DB_NAME, this.DB_VERSION, {
        upgrade(db) {
          // Create object store if it doesn't exist
          if (!db.objectStoreNames.contains(StorageService.STORE_NAME)) {
            const store = db.createObjectStore(StorageService.STORE_NAME, {
              keyPath: 'id',
              autoIncrement: false
            });
            
            // Create indexes
            store.createIndex('by-timestamp', 'timestamp');
            store.createIndex('by-type', 'type');
          }
        },
      });
    }
    
    return this.dbPromise;
  }

  /**
   * Save a step to IndexedDB
   */
  static async saveStep(step: Step): Promise<void> {
    try {
      const db = await this.getDB();
      await db.put(this.STORE_NAME, step);
      console.log('Step saved to IndexedDB:', step.id);
    } catch (error) {
      console.error('Failed to save step to IndexedDB:', error);
      throw error;
    }
  }

  /**
   * Get all steps from IndexedDB, ordered by timestamp
   */
  static async getAllSteps(): Promise<Step[]> {
    try {
      const db = await this.getDB();
      const steps = await db.getAllFromIndex(
        this.STORE_NAME, 
        'by-timestamp'
      );
      console.log(`Loaded ${steps.length} steps from IndexedDB`);
      return steps;
    } catch (error) {
      console.error('Failed to load steps from IndexedDB:', error);
      throw error;
    }
  }

  /**
   * Delete a specific step by ID
   */
  static async deleteStep(stepId: string): Promise<void> {
    try {
      const db = await this.getDB();
      await db.delete(this.STORE_NAME, stepId);
      console.log('Step deleted from IndexedDB:', stepId);
    } catch (error) {
      console.error('Failed to delete step from IndexedDB:', error);
      throw error;
    }
  }

  /**
   * Clear all steps from the recording
   */
  static async clearSteps(): Promise<void> {
    try {
      const db = await this.getDB();
      const tx = db.transaction(this.STORE_NAME, 'readwrite');
      await tx.store.clear();
      await tx.done;
      console.log('All steps cleared from IndexedDB');
    } catch (error) {
      console.error('Failed to clear steps from IndexedDB:', error);
      throw error;
    }
  }

  /**
   * Get step count
   */
  static async getStepCount(): Promise<number> {
    try {
      const db = await this.getDB();
      return await db.count(this.STORE_NAME);
    } catch (error) {
      console.error('Failed to get step count from IndexedDB:', error);
      return 0;
    }
  }

  /**
   * Get steps by type
   */
  static async getStepsByType(type: string): Promise<Step[]> {
    try {
      const db = await this.getDB();
      return await db.getAllFromIndex(this.STORE_NAME, 'by-type', type);
    } catch (error) {
      console.error('Failed to get steps by type from IndexedDB:', error);
      return [];
    }
  }

  /**
   * Export recording as JSON
   */
  static async exportRecording(): Promise<string> {
    try {
      const steps = await this.getAllSteps();
      const recording = {
        version: '1.0.0',
        timestamp: Date.now(),
        stepCount: steps.length,
        steps
      };
      return JSON.stringify(recording, null, 2);
    } catch (error) {
      console.error('Failed to export recording:', error);
      throw error;
    }
  }

  /**
   * Import recording from JSON
   */
  static async importRecording(jsonString: string, replace = true): Promise<number> {
    try {
      const recording = JSON.parse(jsonString);
      
      if (!recording.steps || !Array.isArray(recording.steps)) {
        throw new Error('Invalid recording format');
      }
      
      if (replace) {
        await this.clearSteps();
      }
      
      const db = await this.getDB();
      const tx = db.transaction(this.STORE_NAME, 'readwrite');
      
      for (const step of recording.steps) {
        await tx.store.put(step);
      }
      
      await tx.done;
      console.log(`Imported ${recording.steps.length} steps`);
      return recording.steps.length;
    } catch (error) {
      console.error('Failed to import recording:', error);
      throw error;
    }
  }
}
