import { Router } from "express";
import { withdrawController } from "./withdraw.controller";
import validateRequest from "../../middlewares/validateRequest";
import { withdrawValidation } from "./withdraw.validation";
import userTokenVerify from "../../middlewares/userVerify";
import workerTokenVerify from "../../middlewares/workerVerify";

// import adminTokenVerify from "../../middlewares/adminVerify";
const router = Router();
router.post(
  "/withdraw-request",
  userTokenVerify,
  validateRequest(withdrawValidation.createWithdrawValidationSchema),
  withdrawController.createWithdrawRequest
);
router.post(
  "/worker-withdraw-request",
  workerTokenVerify,
  validateRequest(withdrawValidation.createWithdrawValidationSchema),
  withdrawController.createWorkerWithdrawRequest
);
router.get(
  "/single-user-withdraw-list/:id",
  userTokenVerify,
  withdrawController.getSingleUserWithdrawHistory
);

export const withdrawRouter = router;
