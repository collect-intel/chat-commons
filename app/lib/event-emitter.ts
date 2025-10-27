import { EventEmitter } from 'events';

// Create a singleton instance of the EventEmitter.
// The use of a global symbol ensures that the instance is shared across
// the application, which is important in a serverless environment where
// modules might be re-initialized.
const globalWithEmitter = global as typeof global & {
  emitter: EventEmitter;
};

let emitter: EventEmitter;

if (process.env.NODE_ENV === 'production') {
  emitter = new EventEmitter();
  // Increase the listener limit in production to handle more concurrent connections.
  emitter.setMaxListeners(100);
} else {
  // In development, ensure we only have one instance across hot reloads.
  if (!globalWithEmitter.emitter) {
    globalWithEmitter.emitter = new EventEmitter();
    globalWithEmitter.emitter.setMaxListeners(100);
  }
  emitter = globalWithEmitter.emitter;
}

export default emitter;
