import { Router } from 'express';
import { listOrganizations, listPublicBranches } from '../controllers/orgController.js';

const router = Router();
router.get('/', listOrganizations);
export const publicBranchRoutes = Router().get('/', listPublicBranches);
export default router;
