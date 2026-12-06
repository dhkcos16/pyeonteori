import { handle, type Env } from './handler';

// Worker 진입점에는 기본 내보내기만 둬요.
export default {
  fetch: (req: Request, env: Env) => handle(req, env, fetch, caches.default),
} satisfies ExportedHandler<Env>;
