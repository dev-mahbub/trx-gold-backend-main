import { Router } from "express";
import { notificationController } from "./notification.controller";
import userTokenVerify from "../../middlewares/userVerify";
const router = Router();

router.get(
  "/all-notification/:id",
  userTokenVerify,
  notificationController.getNotifications
);

export const notificationRouter = router;
