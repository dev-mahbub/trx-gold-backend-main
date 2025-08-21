"use strict";
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalaryService = void 0;
const appErrors_1 = require("../../errors/appErrors");
const http_status_1 = __importDefault(require("http-status"));
const moment_1 = __importDefault(require("moment"));
const worker_model_1 = require("../worker/worker.model");
const salary_model_1 = require("./salary.model");
const QueryBuilder_1 = __importDefault(require("../../builder/QueryBuilder"));
const user_model_1 = require("../user/user.model");
const CreateSalaryIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const sallarydate = (0, moment_1.default)();
    // it's worker model id for find the worker userId
    const id = payload.userId;
    const validWorker = yield worker_model_1.Worker.findById(id);
    if ((validWorker === null || validWorker === void 0 ? void 0 : validWorker.accountStatus) === "deactivate" ||
        (validWorker === null || validWorker === void 0 ? void 0 : validWorker.accountStatus) === "rejected") {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Account is not active, you can't send salary");
    }
    if (!(validWorker === null || validWorker === void 0 ? void 0 : validWorker._id)) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Worker not found");
    }
    const sallaryObj = {
        salaryAmount: payload.salaryAmount,
        userId: validWorker === null || validWorker === void 0 ? void 0 : validWorker.userId,
        salaryDate: sallarydate.toDate(),
    };
    const result = yield salary_model_1.Salary.create(sallaryObj);
    if (!result) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Something is wrong");
    }
    return result;
});
const getAllWorkerSallaryFromDB = (query) => __awaiter(void 0, void 0, void 0, function* () {
    const getSalary = new QueryBuilder_1.default(salary_model_1.Salary.find().populate({
        path: "userId",
        select: "firstName lastName email", // Include role in the populated user data
    }), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields()
        .lean();
    const result = yield getSalary.modelQuery;
    const totalCount = yield salary_model_1.Salary.find().countDocuments();
    // Transforming and formatting data
    const formattedResult = result.map((salary) => ({
        _id: salary._id,
        salaryAmount: salary.salaryAmount,
        name: `${salary.userId.firstName} ${salary.userId.lastName}`, // Combine first and last name
        email: salary.userId.email,
        salaryDate: (0, moment_1.default)(salary.salaryDate).format("DD MMMM h:mm A"), // Format the salaryDate
    }));
    return {
        data: formattedResult,
        totalCount: totalCount,
    };
});
const getSingleWorkerSallaryFromDB = (id, query) => __awaiter(void 0, void 0, void 0, function* () {
    // check user
    const checkValidUser = yield user_model_1.User.findById(id);
    if (!(checkValidUser === null || checkValidUser === void 0 ? void 0 : checkValidUser._id)) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "Worker Not Found");
    }
    const getSalary = new QueryBuilder_1.default(salary_model_1.Salary.find({ userId: id }).populate({
        path: "userId",
        select: "firstName lastName email", // Include role in the populated user data
    }), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields()
        .lean();
    const result = yield getSalary.modelQuery;
    const totalCount = yield salary_model_1.Salary.find({ userId: id }).countDocuments();
    // Transforming and formatting data
    const formattedResult = result.map((salary) => ({
        _id: salary._id,
        salaryAmount: salary.salaryAmount,
        name: `${salary.userId.firstName} ${salary.userId.lastName}`, // Combine first and last name
        email: salary.userId.email,
        salaryDate: (0, moment_1.default)(salary.salaryDate).format("DD MMMM h:mm A yy"), // Format the salaryDate
    }));
    return { data: formattedResult, totalCount };
});
exports.SalaryService = {
    CreateSalaryIntoDB,
    getAllWorkerSallaryFromDB,
    getSingleWorkerSallaryFromDB,
};
