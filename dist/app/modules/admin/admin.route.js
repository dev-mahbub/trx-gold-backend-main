"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const worker_validation_1 = require("../worker/worker.validation");
const worker_controller_1 = require("../worker/worker.controller");
const deposit_validation_1 = require("../deposit/deposit.validation");
const deposit_controller_1 = require("../deposit/deposit.controller");
const settings_validation_1 = require("../settings/settings.validation");
const settings_controller_1 = require("../settings/settings.controller");
const user_controller_1 = require("../user/user.controller");
const userProfit_controller_1 = require("../userProfit/userProfit.controller");
const withdraw_controller_1 = require("../withdraw/withdraw.controller");
const withdraw_validation_1 = require("../withdraw/withdraw.validation");
const salary_validation_1 = require("../salary/salary.validation");
const salary_controller_1 = require("../salary/salary.controller");
const adminVerify_1 = __importDefault(require("../../middlewares/adminVerify"));
const router = (0, express_1.Router)();
// admin verify
router.patch("/update-worker/:id", adminVerify_1.default, (0, validateRequest_1.default)(worker_validation_1.workerValidation.UpdateWorkerValidationSchema), worker_controller_1.workerController.workerUpdate);
// admin verify
router.get("/all-worker", 
//  adminTokenVerify,
worker_controller_1.workerController.getAllWorker);
// accept or reject upcomming deposit from user
router.patch("/accept-or-reject-deposits", adminVerify_1.default, (0, validateRequest_1.default)(deposit_validation_1.depositValidation.approvedOrRejectDepositValidationSchema), deposit_controller_1.depositController.acceptOrRejectDepositRequest);
router.post("/create-site-settings", adminVerify_1.default, (0, validateRequest_1.default)(settings_validation_1.siteSettingsValidation.createSiteSettingsValidationSchema), settings_controller_1.SiteSettingsController.SiteSettingsCreated);
router.post("/update-site-settings/:id", adminVerify_1.default, (0, validateRequest_1.default)(settings_validation_1.siteSettingsValidation.updatesiteSettingsValidationSchema), settings_controller_1.SiteSettingsController.SiteSettingsUpdated);
router.get("/all-users", user_controller_1.userController.getAllUsers);
router.delete("/delete-user/:id", user_controller_1.userController.deleteUserInfo);
router.post("/add-worker", adminVerify_1.default, (0, validateRequest_1.default)(worker_validation_1.workerValidation.workerValidationSchema), worker_controller_1.workerController.workerCreated);
router.get("/referral-list", adminVerify_1.default, worker_controller_1.workerController.getAllWorkerReferelUsers);
router.post("/create-salary", adminVerify_1.default, (0, validateRequest_1.default)(salary_validation_1.salaryValidation.createSalaryValidationSchema), salary_controller_1.salaryController.salaryCreate);
router.get("/get-deposits", adminVerify_1.default, deposit_controller_1.depositController.getAllDeposits);
router.get("/all-user-profit", adminVerify_1.default, userProfit_controller_1.userProfitController.getAllusersProfitHistory);
router.get("/all-worker-commision", adminVerify_1.default, userProfit_controller_1.userProfitController.getAllWorkersProfitCommission);
// all-withdraw-request?filterQuery=pending need to required any "filterQuery"
router.get("/all-withdraw", adminVerify_1.default, withdraw_controller_1.withdrawController.getAllWithdrawHistory);
//
router.patch("/action-withdraw-request", adminVerify_1.default, (0, validateRequest_1.default)(withdraw_validation_1.withdrawValidation.acceptOrRejectWithdraw), withdraw_controller_1.withdrawController.acceptOrRejectWithdrawRequest);
router.get("/summary-reports", adminVerify_1.default, deposit_controller_1.depositController.getAdminReportsSummary);
router.get("/all-salary", adminVerify_1.default, salary_controller_1.salaryController.getAllWorkerSallary);
exports.adminRouter = router;
