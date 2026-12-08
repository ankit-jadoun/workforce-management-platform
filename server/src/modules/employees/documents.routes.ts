import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { listDocumentsController } from './employee.controller.js';

export const documentsRouter = Router();
documentsRouter.use(authenticate);
documentsRouter.get('/', listDocumentsController);
