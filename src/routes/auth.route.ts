import express from "express";
import {
  userRegisterController,
  userLoginController,
  userLogoutController,
} from "../controllers/auth.controller.ts";
import { validate } from "../middlewares/validate.middleware.ts";
import { loginBodySchema, registerBodySchema } from "../validators/auth.validator.ts";

const router = express.Router();

/* POST api/auth/register */
router.post("/register", validate({body: registerBodySchema}),  userRegisterController);

/* POST /api/auth/login */
router.post("/login", validate({body: loginBodySchema}),  userLoginController);

/* POST /api/auth/logout */
router.post("/logout",  userLogoutController);

export default router;