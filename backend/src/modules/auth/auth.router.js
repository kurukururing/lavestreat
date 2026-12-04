import { Router } from "express";
import * as authController from "./auth.controller.js";


const router = Router();

console.log('DEBUG loginAdmin:', typeof authController.loginAdmin, authController);
router.post("/login", authController.loginAdmin);
console.log('DEBUG logout:', typeof authController.logout, authController);
router.post("/logout", authController.logout);
console.log('DEBUG getMe:', typeof authController.getMe, authController);
router.get("/me", authController.getMe);

export default router;