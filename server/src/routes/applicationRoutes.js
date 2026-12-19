import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
} from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);

router.route('/').get(listApplications).post(createApplication);

router
  .route('/:id')
  .get(validateObjectId('id'), getApplicationById)
  .patch(validateObjectId('id'), updateApplication)
  .delete(validateObjectId('id'), deleteApplication);

export default router;
