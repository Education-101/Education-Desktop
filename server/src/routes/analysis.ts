import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../db';
import { analyzeSchool } from '../analysis/analyze';
import { loadSnapshot } from '../analysis/load';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { SchoolParams } from '../lib/validation';

/** /schools/:schoolId/analysis — problems in this school and how to fix them */
export const analysisRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/analysis', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      return { success: true, data: analyzeSchool(await loadSnapshot(db, schoolId)) };
    });
  };
