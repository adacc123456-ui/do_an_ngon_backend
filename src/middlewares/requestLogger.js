/* eslint-disable no-console */

export const requestLogger = (req, res, next) => {
  const start = process.hrtime();
  const timestamp = new Date().toISOString();

  res.on("finish", () => {
    const diff = process.hrtime(start);
    const durationInMs = (diff[0] * 1e3 + diff[1] / 1e6).toFixed(2);
    console.info(
      `[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationInMs} ms`
    );
  });

  next();
};

