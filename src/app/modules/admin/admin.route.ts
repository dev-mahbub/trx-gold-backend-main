import { Router } from "express";
import validateRequest from "../../middlewares/validateRequest";
import { workerValidation } from "../worker/worker.validation";
import { workerController } from "../worker/worker.controller";
import { depositValidation } from "../deposit/deposit.validation";
import { depositController } from "../deposit/deposit.controller";
import { siteSettingsValidation } from "../settings/settings.validation";
import { SiteSettingsController } from "../settings/settings.controller";
import { userController } from "../user/user.controller";
import { userProfitController } from "../userProfit/userProfit.controller";
import { withdrawController } from "../withdraw/withdraw.controller";
import { withdrawValidation } from "../withdraw/withdraw.validation";
import { salaryValidation } from "../salary/salary.validation";
import { salaryController } from "../salary/salary.controller";
import adminTokenVerify from "../../middlewares/adminVerify";
const router = Router();

// admin verify
router.patch(
  "/update-worker/:id",
  adminTokenVerify,
  validateRequest(workerValidation.UpdateWorkerValidationSchema),
  workerController.workerUpdate
);
// admin verify
router.get(
  "/all-worker",
  //  adminTokenVerify,
  workerController.getAllWorker
);

// accept or reject upcomming deposit from user
router.patch(
  "/accept-or-reject-deposits",
  adminTokenVerify,
  validateRequest(depositValidation.approvedOrRejectDepositValidationSchema),
  depositController.acceptOrRejectDepositRequest
);

router.post(
  "/create-site-settings",
  adminTokenVerify,
  validateRequest(siteSettingsValidation.createSiteSettingsValidationSchema),
  SiteSettingsController.SiteSettingsCreated
);
router.post(
  "/update-site-settings/:id",
  adminTokenVerify,
  validateRequest(siteSettingsValidation.updatesiteSettingsValidationSchema),
  SiteSettingsController.SiteSettingsUpdated
);

router.get("/all-users", userController.getAllUsers);
router.delete("/delete-user/:id", userController.deleteUserInfo);

router.post(
  "/add-worker",
  adminTokenVerify,
  validateRequest(workerValidation.workerValidationSchema),
  workerController.workerCreated
);
router.get(
  "/referral-list",
  adminTokenVerify,
  workerController.getAllWorkerReferelUsers
);
router.post(
  "/create-salary",
  adminTokenVerify,
  validateRequest(salaryValidation.createSalaryValidationSchema),
  salaryController.salaryCreate
);

router.get("/get-deposits", adminTokenVerify, depositController.getAllDeposits);
router.get(
  "/all-user-profit",
  adminTokenVerify,
  userProfitController.getAllusersProfitHistory
);

router.get(
  "/all-worker-commision",
  adminTokenVerify,
  userProfitController.getAllWorkersProfitCommission
);
// all-withdraw-request?filterQuery=pending need to required any "filterQuery"
router.get(
  "/all-withdraw",
  adminTokenVerify,
  withdrawController.getAllWithdrawHistory
);
//
router.patch(
  "/action-withdraw-request",
  adminTokenVerify,
  validateRequest(withdrawValidation.acceptOrRejectWithdraw),
  withdrawController.acceptOrRejectWithdrawRequest
);

router.get(
  "/summary-reports",
  adminTokenVerify,
  depositController.getAdminReportsSummary
);
router.get(
  "/all-salary",
  adminTokenVerify,
  salaryController.getAllWorkerSallary
);
export const adminRouter = router;
