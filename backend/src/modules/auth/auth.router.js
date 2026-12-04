import { Router } from "express";
import * as authController from "./auth.controller.js";


const router = Router();

router.post("/login", authController.loginAdmin);
router.post("/logout", authController.logout);
router.get("/me", authController.getMe);

export default router;