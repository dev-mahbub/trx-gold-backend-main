import { Router } from "express";
import { SiteSettingsController } from "./settings.controller";
import validateRequest from "../../middlewares/validateRequest";
import { siteSettingsValidation } from "./settings.validation";
import adminTokenVerify from "../../middlewares/adminVerify";
const router = Router();

router.get(
  "/get-site-settings",
  adminTokenVerify,
  SiteSettingsController.SiteSettingsGet // <-- New route for GET request
);
router.patch(
  "/update-site-settings/:id",
  adminTokenVerify,
  validateRequest(siteSettingsValidation.updatesiteSettingsValidationSchema),
  SiteSettingsController.SiteSettingsUpdated
);

export const siteSettingsRouter = router;
