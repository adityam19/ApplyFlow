import { Router } from 'express';
import {
  createInterview,
  deleteInterview,
  listInterviews,
  updateInterview,
} from '../controllers/interviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);

router.route('/').get(listInterviews).post(createInterview);

router
  .route('/:id')
  .patch(validateObjectId('id'), updateInterview)
  .delete(validateObjectId('id'), deleteInterview);

export default router;
