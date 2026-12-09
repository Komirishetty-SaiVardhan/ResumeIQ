/**
 * Wraps async Express route handlers so rejected promises pass directly
 * to the centralized Express error middleware.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
