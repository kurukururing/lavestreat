import { randomUUID } from 'node:crypto';
import pino from 'pino';
import { pinoHttp } from 'pino-http';

// NFR-09: log tanpa PII. Serializer hanya memuat metode, path tanpa query, dan status. Header,
// IP, cookie, dan body sengaja tidak pernah dicatat.
export const logger = pino({
  level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: ['req.headers', 'req.remoteAddress', 'body', '*.phone', '*.email', '*.address_text'],
});

export const httpLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const id = randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, path: req.url.split('?')[0] }),
    res: (res) => ({ status: res.statusCode }),
  },
  // Aset statis dan fallback SPA tidak perlu dicatat.
  autoLogging: { ignore: (req) => !req.url.startsWith('/api') },
});
