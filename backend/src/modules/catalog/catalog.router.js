import { Router } from "express";
import * as catalogController from "./catalog.controller.js";


const router = Router();

router.get('/catalog', catalogController.getCatalog);

export default router;