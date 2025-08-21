"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userProfitRouter = void 0;
const express_1 = require("express");
const userProfit_controller_1 = require("./userProfit.controller");
const userVerify_1 = __importDefault(require("../../middlewares/userVerify"));
const router = (0, express_1.Router)();
// single user profit
router.get("/user-profit/:id", userVerify_1.default, userProfit_controller_1.userProfitController.singleUserProfitList);
exports.userProfitRouter = router;
