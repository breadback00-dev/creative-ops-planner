import type { Express } from 'express';
import authRouter      from './auth';
import projectsRouter  from './projects';
import tasksRouter     from './tasks';
import questionsRouter from './questions';
import risksRouter     from './risks';
import orgRouter       from './org';

/**
 * Mount all API routes.
 *
 * Route ownership:
 *   authRouter      — all paths prefixed /auth/*
 *   orgRouter       — all paths prefixed /org/*
 *   projectsRouter  — all paths prefixed /projects/*
 *   tasksRouter     — /projects/:id/tasks  +  /tasks/:id  +  /tasks/reorder
 *   questionsRouter — /projects/:id/questions  +  /questions/:id
 *   risksRouter     — /projects/:id/risks  +  /risks/:id
 *
 * All three resource routers use FULL paths (e.g. '/tasks/:id' not '/:id')
 * so they can all be safely mounted at the same /api/v1 prefix without
 * wildcard route conflicts.
 */
export function mountRoutes(app: Express) {
  app.use('/api/v1/auth',     authRouter);
  app.use('/api/v1/org',      orgRouter);
  app.use('/api/v1/projects', projectsRouter);

  // Resource routers — use full paths internally, mounted at /api/v1
  app.use('/api/v1', tasksRouter);
  app.use('/api/v1', questionsRouter);
  app.use('/api/v1', risksRouter);
}
