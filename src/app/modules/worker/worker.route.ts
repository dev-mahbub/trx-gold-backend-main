import { Router } from "express";
import { userProfitController } from "../userProfit/userProfit.controller";
import { workerController } from "./worker.controller";
import { salaryController } from "../salary/salary.controller";
import workerTokenVerify from "../../middlewares/workerVerify";
// import adminTokenVerify from "../../middlewares/adminVerify";
const router = Router();

router.get(
  "/worker-commision/:id",
  workerTokenVerify,
  userProfitController.getWorkerReferencedProfitCommision
);
router.get(
  "/worker-referral-users/:id",
  workerTokenVerify,
  workerController.getWorkerReferelUsers
);
router.get(
  "/single-worker-salary/:id",
  workerTokenVerify,
  salaryController.getSingleWorkerSallary
);

export const workerRouter = router;
