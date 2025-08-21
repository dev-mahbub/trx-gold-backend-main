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
exports.UserProfitService = void 0;
const http_status_1 = __importDefault(require("http-status"));
const QueryBuilder_1 = __importDefault(require("../../builder/QueryBuilder"));
const appErrors_1 = require("../../errors/appErrors");
const userProfit_model_1 = require("./userProfit.model");
const user_model_1 = require("../user/user.model");
const worker_model_1 = require("../worker/worker.model");
const moment_1 = __importDefault(require("moment"));
// get all user profits history
const getAllusersProfitHistoryFromDB = (query) => __awaiter(void 0, void 0, void 0, function* () {
    const getAllApproveWithdraw = new QueryBuilder_1.default(userProfit_model_1.UserProfit.find()
        .populate({
        path: "userId",
        select: "firstName lastName email role", // Include role in the populated user data
        match: { role: { $ne: "admin" } }, // Filter users with the role of 'user'
    })
        .populate("depositId"), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields()
        .lean();
    const result = yield getAllApproveWithdraw.modelQuery;
    const totalCount = yield userProfit_model_1.UserProfit.find().countDocuments();
    // Transforming and formatting data
    const formattedResult = result
        .filter((deposit) => deposit.userId !== null) // Ensure that we only include results with populated userId
        .map((deposit) => ({
        _id: deposit._id,
        userProfitAmount: deposit.userProfitAmount.toFixed(2).toString(),
        workerCommisitionAmount: deposit.workerCommisitionAmount
            .toFixed(2)
            .toString(),
        depositAmount: deposit.depositId.depositAmount.toFixed(2).toString(),
        depositWithProfit: deposit.depositId.totalAmount.toFixed(2).toString(),
        name: `${deposit.userId.firstName} ${deposit.userId.lastName}`,
        email: deposit.userId.email,
        reference: deposit.reference || deposit.userId.reference,
        profitCratedDate: (0, moment_1.default)(deposit.profitCratedDate).format("DD MMMM h:mm A YYYY"),
    }));
    return { data: formattedResult, totalCount };
});
// worker commision list
const getWorkerReferencedProfitCommisionFromDB = (query, id) => __awaiter(void 0, void 0, void 0, function* () {
    const checkValidUser = yield user_model_1.User.findOne({ _id: id });
    if (!checkValidUser) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "User not found");
    }
    const chekValidWorker = yield worker_model_1.Worker.findOne({
        userId: checkValidUser === null || checkValidUser === void 0 ? void 0 : checkValidUser._id,
    });
    // new code
    const { filterQuery } = query;
    const filters = {
        reference: chekValidWorker === null || chekValidWorker === void 0 ? void 0 : chekValidWorker.inviteID,
    };
    // Only apply the approvalStatus filter if filterQuery is provided
    if (filterQuery) {
        filters.approvalStatus = filterQuery;
    }
    const getAllCommision = new QueryBuilder_1.default(userProfit_model_1.UserProfit.find(filters).populate({
        path: "userId",
        select: "firstName lastName email userId reference", // Specify the fields to include
    }), query)
        .search([]) // Adjust search conditions if needed
        .filter()
        .sort()
        .paginate()
        .fields();
    const result = yield getAllCommision.modelQuery;
    const totalCount = yield userProfit_model_1.UserProfit.find(filters).countDocuments();
    // Transform the result, removing unwanted fields
    const transformedResult = result.map((item) => ({
        _id: item._id,
        profitCratedDate: (0, moment_1.default)(item.profitCratedDate).format("D MMMM h:mm A yyyy"),
        commision: item.workerCommisitionAmount.toFixed(2).toString(),
        referralUser: `${item.userId.firstName} ${item.userId.lastName}`,
        email: item.userId.email,
    }));
    if (!transformedResult.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "No Commision Found");
    }
    // how many profit i found i each user can you find it all
    return { data: transformedResult, totalCount };
});
// all worker profit commision list
const getAllWorkersProfitCommissionFromDB = (query) => __awaiter(void 0, void 0, void 0, function* () {
    // Query to fetch all UserProfit records with their associated user information
    const getAllCommissions = new QueryBuilder_1.default(userProfit_model_1.UserProfit.find().populate({
        path: "userId",
        select: "firstName lastName email reference", // Specify the fields to include
    }), query)
        .search([]) // Adjust search conditions if needed
        .filter()
        .sort()
        .paginate()
        .fields();
    // Execute the query
    const result = yield getAllCommissions.modelQuery;
    // Transform the result, removing unwanted fields
    const transformedResult = result.map((item) => ({
        _id: item._id,
        profitCratedDate: (0, moment_1.default)(item.profitCratedDate).format("D MMMM h:mm A YYYY"),
        commission: item.workerCommisitionAmount,
        referralUser: `${item.userId.firstName} ${item.userId.lastName}`,
        email: item.userId.email,
        referralId: item.reference,
        workerUserId: item.userId, // Added to reference userId
    }));
    // Check if any results were found
    if (!transformedResult.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "No Commissions Found");
    }
    // Grouping commissions by referralId and summing up the commissions
    const groupedResult = transformedResult.reduce((acc, item) => {
        const { referralId, commission } = item;
        // Initialize a new group if it doesn't exist
        if (!acc[referralId]) {
            acc[referralId] = {
                referralId,
                totalCommission: 0,
            };
        }
        // Sum up the commissions
        acc[referralId].totalCommission += commission;
        return acc;
    }, {});
    // Convert the grouped result back into an array
    const finalResult = Object.values(groupedResult);
    // Filter out entries with an empty referralId
    const filteredResult = finalResult.filter((item) => (item === null || item === void 0 ? void 0 : item.referralId) !== "");
    // Get the referralIds from the filtered results
    const referralIds = filteredResult.map((item) => item.referralId);
    // Find workers matching the referral IDs (inviteIDs)
    const matchingWorkers = yield worker_model_1.Worker.find({
        inviteID: { $in: referralIds },
    }).select("inviteID userId"); // Adjust fields as necessary
    // Create a mapping of inviteIDs to userIds
    const workerToUserMap = {};
    matchingWorkers.forEach((worker) => {
        workerToUserMap[worker.inviteID] = worker.userId; // Map inviteID to userId
    });
    // Find users using the mapped userIds
    const userIds = Object.values(workerToUserMap);
    const matchingUsers = yield user_model_1.User.find({
        _id: { $in: userIds },
    }).select("_id firstName lastName email"); // Adjust fields as necessary
    // Create a mapping of userIds to user details
    const userDetailsMap = {};
    matchingUsers.forEach((user) => {
        userDetailsMap[user._id] = {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
        };
    });
    // Attach worker names to the filtered result
    const enrichedResult = filteredResult.map((item) => {
        const workerUserId = workerToUserMap[item.referralId];
        const workerDetails = userDetailsMap[workerUserId] || {};
        return Object.assign(Object.assign({}, item), { workerEmail: workerDetails === null || workerDetails === void 0 ? void 0 : workerDetails.email, workerName: `${workerDetails.firstName || ""} ${workerDetails.lastName || ""}`.trim() });
    });
    return {
        data: enrichedResult,
        totalCount: enrichedResult === null || enrichedResult === void 0 ? void 0 : enrichedResult.length,
    };
});
// single user profit list
const singleUserProfitListFromBD = (query, id) => __awaiter(void 0, void 0, void 0, function* () {
    const getSignleUserProfit = new QueryBuilder_1.default(userProfit_model_1.UserProfit.find({ userId: id }).populate("depositId").populate("userId"), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields();
    const result = yield getSignleUserProfit.modelQuery;
    const totalCount = yield userProfit_model_1.UserProfit.find({ userId: id }).countDocuments();
    if (!result.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "No Profit Found");
    }
    // Transforming and formatting data
    const formattedResult = result.map((deposit) => {
        var _a, _b, _c, _d, _e, _f, _g;
        return {
            _id: deposit._id,
            userProfitAmount: (deposit === null || deposit === void 0 ? void 0 : deposit.userProfitAmount)
                ? deposit.userProfitAmount.toFixed(2).toString()
                : "0.00", // Check if value exists
            workerCommisitionAmount: (deposit === null || deposit === void 0 ? void 0 : deposit.workerCommisitionAmount)
                ? deposit.workerCommisitionAmount.toFixed(2).toString()
                : "0.00", // Check if value exists
            totalAmount: ((_a = deposit === null || deposit === void 0 ? void 0 : deposit.depositId) === null || _a === void 0 ? void 0 : _a.totalAmount)
                ? (_b = deposit === null || deposit === void 0 ? void 0 : deposit.depositId) === null || _b === void 0 ? void 0 : _b.totalAmount.toFixed(2).toString()
                : "0.00", // Check if value exists
            depositAmount: ((_c = deposit === null || deposit === void 0 ? void 0 : deposit.depositId) === null || _c === void 0 ? void 0 : _c.depositAmount)
                ? deposit.depositId.depositAmount.toFixed(2).toString()
                : "0.00", // Check if value exists
            name: `${((_d = deposit.userId) === null || _d === void 0 ? void 0 : _d.firstName) || ""} ${((_e = deposit.userId) === null || _e === void 0 ? void 0 : _e.lastName) || ""}`, // Check user fields
            email: ((_f = deposit === null || deposit === void 0 ? void 0 : deposit.userId) === null || _f === void 0 ? void 0 : _f.email) || "N/A", // Fallback if email is missing
            reference: (deposit === null || deposit === void 0 ? void 0 : deposit.reference) || ((_g = deposit === null || deposit === void 0 ? void 0 : deposit.userId) === null || _g === void 0 ? void 0 : _g.reference) || "N/A", // Check reference fields
            profitCratedDate: (deposit === null || deposit === void 0 ? void 0 : deposit.profitCratedDate)
                ? (0, moment_1.default)(deposit.profitCratedDate).format("DD MMMM h:mm A YYYY")
                : "N/A", // Check date
        };
    });
    return { data: formattedResult, totalCount };
});
exports.UserProfitService = {
    getWorkerReferencedProfitCommisionFromDB,
    getAllusersProfitHistoryFromDB,
    singleUserProfitListFromBD,
    getAllWorkersProfitCommissionFromDB,
};
