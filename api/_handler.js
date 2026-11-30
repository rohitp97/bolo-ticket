// Vercel runs each file in api/ as a function. They all share the Docker server's handler,
// which routes by the request path, so behaviour is identical in both places.
import { createHandler } from '../server.js';

export default createHandler();
