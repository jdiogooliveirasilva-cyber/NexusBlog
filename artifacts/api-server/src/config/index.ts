export const config = {
  jwtSecret: process.env["JWT_SECRET"] || "dev-jwt-secret-change-in-production",
  jwtExpiresIn: "15m",
  refreshTokenExpiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  uploadDir: process.env["UPLOAD_DIR"] || "./uploads",
  maxUploadSize: parseInt(process.env["MAX_UPLOAD_SIZE"] || "10485760", 10),
  nodeEnv: process.env["NODE_ENV"] || "development",
  isProduction: process.env["NODE_ENV"] === "production",
  allowedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "video/mp4",
    "video/webm",
    "application/pdf",
  ],
};
