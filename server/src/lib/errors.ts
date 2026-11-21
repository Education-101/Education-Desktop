import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

/** Throw from a route to reply with this status and message. */
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`);
export const badRequest = (message: string) => new HttpError(400, message);
export const conflict = (message: string) => new HttpError(409, message);

const isPrismaKnownError = (
  err: unknown,
): err is Error & { code: string; meta?: Record<string, unknown> } =>
  err instanceof Error &&
  err.name === 'PrismaClientKnownRequestError' &&
  typeof (err as { code?: unknown }).code === 'string';

/** Maps any thrown error to `{ success: false, error }` with a fitting status. */
export const errorHandler = (
  err: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  if (err instanceof HttpError) {
    return reply.status(err.statusCode).send({ success: false, error: err.message });
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const field = issue?.path.join('.');
    return reply.status(400).send({
      success: false,
      error: field ? `${field}: ${issue.message}` : (issue?.message ?? 'Invalid request'),
    });
  }
  if (isPrismaKnownError(err)) {
    switch (err.code) {
      case 'P2002':
        return reply
          .status(409)
          .send({ success: false, error: 'A record with these values already exists' });
      case 'P2025':
        return reply.status(404).send({ success: false, error: 'Record not found' });
      case 'P2003':
        return reply.status(409).send({
          success: false,
          error: 'This record is linked to other records and cannot be changed this way',
        });
    }
  }
  // Fastify's own errors (bad JSON, payload too large, ...) carry a 4xx status
  const status = (err as FastifyError).statusCode;
  if (status && status < 500) {
    return reply.status(status).send({ success: false, error: err.message });
  }
  request.log.error(err);
  return reply.status(500).send({ success: false, error: 'Internal server error' });
};
