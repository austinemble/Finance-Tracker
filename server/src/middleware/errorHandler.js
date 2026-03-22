const { Prisma } = require("@prisma/client");
const { ZodError } = require("zod");

function errorHandler(err, _req, res, _next) {
  console.error("Unhandled error:", err);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation Error",
      details: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return res.status(409).json({
          error: "Duplicate Entry",
          message: `A record with this ${err.meta?.target?.join(", ")} already exists.`,
        });
      case "P2025":
        return res.status(404).json({
          error: "Not Found",
          message: "The requested record does not exist.",
        });
      case "P2003":
        return res.status(400).json({
          error: "Foreign Key Constraint",
          message: "Referenced record does not exist.",
        });
      default:
        return res.status(400).json({
          error: "Database Error",
          message: err.message,
        });
    }
  }

  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
  });
}

module.exports = errorHandler;
