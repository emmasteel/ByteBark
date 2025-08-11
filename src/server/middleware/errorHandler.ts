import { Request, Response, NextFunction } from 'express'

interface CustomError extends Error {
  status?: number
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const status = err.status || 500
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Something went wrong on our end. Please try again.'
    : err.message

  console.error(`Error ${status}:`, err.message)
  if (status === 500) {
    console.error(err.stack)
  }

  res.status(status).json({
    error: {
      message,
      status,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  })
}