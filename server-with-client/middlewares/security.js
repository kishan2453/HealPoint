const buckets = new Map();

const getClientKey = (req, scope) => {
  const identity = req.user?.id || req.doctor?._id || req.ip || req.socket?.remoteAddress || "anonymous";
  return `${scope}:${identity}`;
};

export const rateLimit = ({
  windowMs = 60 * 1000,
  max = 30,
  scope = "global",
  message = "Too many requests. Please try again shortly.",
} = {}) => {
  return (req, res, next) => {
    const now = Date.now();
    const key = getClientKey(req, scope);
    const bucket = buckets.get(key) || { count: 0, resetAt: now + windowMs };

    if (bucket.resetAt <= now) {
      bucket.count = 0;
      bucket.resetAt = now + windowMs;
    }

    bucket.count += 1;
    buckets.set(key, bucket);

    if (bucket.count > max) {
      return res.status(429).send({
        success: false,
        message,
        retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
      });
    }

    next();
  };
};

export const authRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 12,
  scope: "auth",
  message: "Too many login attempts. Please wait and try again.",
});

export const writeRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  scope: "write",
  message: "Too many updates. Please slow down.",
});
