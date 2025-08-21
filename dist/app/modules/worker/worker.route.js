"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.workerRouter = void 0;
const express_1 = require("express");
const userProfit_controller_1 = require("../userProfit/userProfit.controller");
const worker_controller_1 = require("./worker.controller");
const salary_controller_1 = require("../salary/salary.controller");
const workerVerify_1 = __importDefault(require("../../middlewares/workerVerify"));
// import adminTokenVerify from "../../middlewares/adminVerify";
const router = (0, express_1.Router)();
router.get("/worker-commision/:id", workerVerify_1.default, userProfit_controller_1.userProfitController.getWorkerReferencedProfitCommision);
router.get("/worker-referral-users/:id", workerVerify_1.default, worker_controller_1.workerController.getWorkerReferelUsers);
router.get("/single-worker-salary/:id", workerVerify_1.default, salary_controller_1.salaryController.getSingleWorkerSallary);
exports.workerRouter = router;
