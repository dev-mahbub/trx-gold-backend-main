"use strict";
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
exports.DepostiServices = void 0;
const deposit_model_1 = require("./deposit.model");
const moment_1 = __importDefault(require("moment")); // Importing Moment.js
const QueryBuilder_1 = __importDefault(require("../../builder/QueryBuilder"));
const appErrors_1 = require("../../errors/appErrors");
const http_status_1 = __importDefault(require("http-status"));
const settings_model_1 = require("../settings/settings.model");
const user_model_1 = require("../user/user.model");
const mongoose_1 = __importDefault(require("mongoose"));
const userProfit_model_1 = require("../userProfit/userProfit.model");
const withdraw_model_1 = require("../withdraw/withdraw.model");
const worker_model_1 = require("../worker/worker.model");
const salary_model_1 = require("../salary/salary.model");
const user_utils_1 = require("../user/user.utils");
const notification_model_1 = require("../notification/notification.model");
const CreateDepositIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const isValidUser = yield user_model_1.User.findById(payload.userId);
    if (!isValidUser) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "User Not Valid");
    }
    let validReference = "";
    if (isValidUser === null || isValidUser === void 0 ? void 0 : isValidUser.reference) {
        validReference = isValidUser === null || isValidUser === void 0 ? void 0 : isValidUser.reference;
    }
    const depositData = {
        depositAmount: payload.depositAmount,
        userId: payload.userId,
        transactionId: payload.transactionId,
        paymentMethod: payload.paymentMethod,
        transactionWhere: payload.transactionWhere,
        reference: validReference,
    };
    // Calculate derived fields
    const totalAmount = depositData.depositAmount * 2;
    const remainingProfitAmount = depositData.depositAmount * 2;
    const activeStatus = "pending";
    // Handle dates using Moment.js
    const depositStartDate = (0, moment_1.default)(); // current date
    const depositEndDate = (0, moment_1.default)(depositStartDate).add(10, "months"); // add 10 months
    const lastProfitDistribution = depositStartDate.clone(); // same as start date
    // Static values
    const profitPercent = 100;
    const monthlyProfitPercent = 10;
    const dipositDuration = 10;
    // Add calculated and static values to depositData, converting Moment.js objects to Date objects
    depositData.totalAmount = totalAmount;
    depositData.remainingProfitAmount = remainingProfitAmount;
    depositData.activeStatus = activeStatus;
    depositData.depositStartDate = depositStartDate.toDate(); // Convert to Date
    depositData.depositEndDate = depositEndDate.toDate(); // Convert to Date
    depositData.lastProfitDistribution = lastProfitDistribution.toDate(); // Convert to Date
    depositData.profitPercent = profitPercent;
    depositData.monthlyProfitPercent = monthlyProfitPercent;
    depositData.dipositDuration = dipositDuration;
    // Save to database
    const { minDiposit } = (yield settings_model_1.Settings.find())[0] || {};
    if (payload.depositAmount < minDiposit) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, `Deposit Amount Must Be At Last $${minDiposit} `);
    }
    const result = yield deposit_model_1.Deposit.create(depositData);
    if (result === null || result === void 0 ? void 0 : result._id) {
        const name = `${isValidUser === null || isValidUser === void 0 ? void 0 : isValidUser.firstName} ${isValidUser === null || isValidUser === void 0 ? void 0 : isValidUser.lastName}`;
        const email = isValidUser === null || isValidUser === void 0 ? void 0 : isValidUser.email;
        yield (0, user_utils_1.sendDepositRequestedEmail)(name, email, payload.depositAmount);
        // notification information
        const message = `New Deposit Request Found with ${payload.depositAmount}`;
        const data = {
            userId: payload.userId,
            subject: message,
            notifyAdmin: true,
        };
        yield notification_model_1.Notification.create(data);
    }
    return result;
});
// Get all deposit
const getAllDepositsFromDB = (query) => __awaiter(void 0, void 0, void 0, function* () {
    // New filter code
    const { filterQuery } = query;
    const filters = {};
    if (filterQuery) {
        filters.activeStatus = filterQuery;
    }
    const getAllApproveWithdraw = new QueryBuilder_1.default(deposit_model_1.Deposit.find(filters).populate("userId"), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields();
    const result = yield getAllApproveWithdraw.modelQuery;
    const totalCount = yield deposit_model_1.Deposit.find().countDocuments();
    if (!result.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "No Deposit Found");
    }
    // Transforming and formatting data
    const formattedResult = result.map((deposit) => {
        return {
            _id: deposit._id,
            depositAmount: deposit.depositAmount,
            totalAmount: deposit.totalAmount,
            remainingProfitAmount: deposit.remainingProfitAmount,
            userId: deposit.userId._id, // Extract only the userId
            name: `${deposit.userId.firstName} ${deposit.userId.lastName}`,
            email: deposit.userId.email,
            reference: deposit.reference || deposit.userId.reference,
            activeStatus: deposit.activeStatus,
            depositStartDate: (0, moment_1.default)(deposit.depositStartDate).format("DD MMMM h:mm A YYYY"), // Format date
            depositEndDate: (0, moment_1.default)(deposit.depositEndDate).format("DD MMMM h:mm A YYYY"), // Format date
            lastProfitDistribution: (0, moment_1.default)(deposit.lastProfitDistribution).format("DD MMMM h:mm A YYYY"), // Format date
            profitPercent: deposit.profitPercent,
            monthlyProfitPercent: deposit.monthlyProfitPercent,
            transactionId: deposit.transactionId,
            paymentMethod: deposit.paymentMethod,
            dipositDuration: deposit.dipositDuration,
            transactionWhere: deposit.transactionWhere,
        };
    });
    return {
        data: formattedResult,
        totalCount,
    };
});
// get single user deposit
const getSingleDepositsFromDB = (query, userID) => __awaiter(void 0, void 0, void 0, function* () {
    // New filter code
    const { filterQuery } = query;
    const filters = {
        userId: userID, // Always filter by userId
    };
    if (filterQuery) {
        filters.activeStatus = filterQuery; // Apply additional filter if provided
    }
    const getAllApproveWithdraw = new QueryBuilder_1.default(deposit_model_1.Deposit.find(filters).populate("userId"), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields();
    const result = yield getAllApproveWithdraw.modelQuery;
    const totalCount = yield deposit_model_1.Deposit.find(filters).countDocuments();
    if (!result.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "No Deposit Found");
    }
    // Transforming and formatting data
    const formattedResult = result.map((deposit) => {
        return {
            _id: deposit._id,
            depositAmount: deposit.depositAmount.toFixed(2).toString(),
            totalAmount: deposit.totalAmount.toFixed(2).toString(),
            remainingProfitAmount: deposit.remainingProfitAmount
                .toFixed(2)
                .toString(),
            userId: deposit.userId._id, // Extract only the userId
            name: `${deposit.userId.firstName} ${deposit.userId.lastName}`,
            email: deposit.userId.email,
            reference: deposit.reference || deposit.userId.reference,
            activeStatus: deposit.activeStatus,
            depositStartDate: (0, moment_1.default)(deposit.depositStartDate).format("DD MMMM h:mm A YYYY"), // Format date
            depositEndDate: (0, moment_1.default)(deposit.depositEndDate).format("DD MMMM h:mm A YYYY"), // Format date
            lastProfitDistribution: (0, moment_1.default)(deposit.lastProfitDistribution).format("DD MMMM h:mm A YYYY"), // Format date
            profitPercent: deposit.profitPercent,
            monthlyProfitPercent: deposit.monthlyProfitPercent,
            transactionId: deposit.transactionId,
            paymentMethod: deposit.paymentMethod,
            dipositDuration: deposit.dipositDuration > 0
                ? `${deposit.dipositDuration} Month`
                : `Complete 10 Month`,
            transactionWhere: deposit.transactionWhere,
        };
    });
    return { data: formattedResult, totalCount };
});
// accept-or-deposit-request
const acceptOrRejectDepositRequestIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const id = payload.depositId;
    // Convert moment dates to JavaScript Date objects using moment().toDate()
    const depositStartDate = (0, moment_1.default)(); // current date
    const depositEndDate = (0, moment_1.default)(depositStartDate).add(10, "months");
    const lastProfitDistribution = depositStartDate.clone();
    // check if already approved or not
    const checkApprovedStatus = yield deposit_model_1.Deposit.findById(id);
    if ((checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.activeStatus) === "active") {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Already Approved");
    }
    if ((checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.activeStatus) === "deactivate") {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Already deactivate");
    }
    if ((checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.activeStatus) === "rejected") {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Already rejected");
    }
    const result = yield deposit_model_1.Deposit.findByIdAndUpdate(id, {
        activeStatus: payload.activeStatus,
        depositStartDate, // Add if available
        depositEndDate, // Add if available
        lastProfitDistribution, // Add if available
    }, {
        new: true,
        runValidators: true,
    });
    if (!result) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Deposit not found");
    }
    const userId = checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.userId;
    const findUser = yield user_model_1.User.findById(userId);
    const name = `${findUser === null || findUser === void 0 ? void 0 : findUser.firstName} ${findUser === null || findUser === void 0 ? void 0 : findUser.lastName}`;
    const email = findUser === null || findUser === void 0 ? void 0 : findUser.email;
    yield (0, user_utils_1.acceptConfirmationDepositRequest)(payload.activeStatus, name, email, checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.depositAmount, checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.totalAmount);
    yield notification_model_1.Notification.create({
        userId: userId,
        subject: `Your Deposit ${payload.activeStatus === "active"
            ? `${checkApprovedStatus === null || checkApprovedStatus === void 0 ? void 0 : checkApprovedStatus.depositAmount} Approved`
            : payload.activeStatus} `,
    });
    return result;
});
// get worker deposit summary
const getDepositSummaryFromDB = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    // Validate user
    const checkValidUser = yield user_model_1.User.findOne({ _id: userId });
    if (!checkValidUser) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "User not found");
    }
    // Validate role
    const chekValidWorker = yield worker_model_1.Worker.findOne({ userId: checkValidUser === null || checkValidUser === void 0 ? void 0 : checkValidUser._id });
    const objectId = new mongoose_1.default.Types.ObjectId(checkValidUser._id); // Convert string to ObjectId
    // Helper functions for formatting amounts and counts
    const formatAmount = (amount) => amount.toFixed(2).toString(); // Format to two decimal places
    const formatCount = (count) => count.toString(); // Convert to string
    // Aggregate user's total profit
    const result = yield userProfit_model_1.UserProfit.aggregate([
        { $match: { userId: objectId } }, // Filter by userId
        {
            $group: {
                _id: "$userId",
                totalUserProfitAmount: { $sum: "$userProfitAmount" },
            },
        },
    ]);
    // Aggregate user's total salary
    const totalSalary = yield salary_model_1.Salary.aggregate([
        { $match: { userId: objectId } },
        {
            $group: { _id: "$userId", totalSalaryAmount: { $sum: "$salaryAmount" } },
        },
    ]);
    // Aggregate deposits excluding pending and rejected statuses
    const deposit = yield deposit_model_1.Deposit.aggregate([
        {
            $match: {
                userId: objectId,
                activeStatus: { $nin: ["pending", "rejected"] },
            },
        },
        {
            $group: {
                _id: "$userId",
                totalDepositAmount: { $sum: "$depositAmount" },
                totalUserProfitWithDepositAmount: { $sum: "$totalAmount" },
                totalDepositCount: { $sum: 1 },
            },
        },
    ]);
    // Aggregate pending deposits
    const pendingDeposit = yield deposit_model_1.Deposit.aggregate([
        { $match: { userId: objectId, activeStatus: "pending" } },
        {
            $group: {
                _id: "$userId",
                totalPendingDepositAmount: { $sum: "$depositAmount" },
            },
        },
    ]);
    const newNotification = yield notification_model_1.Notification.aggregate([
        { $match: { userId: objectId, isSeen: false, notifyAdmin: false } },
        {
            $group: {
                _id: "$userId",
                totalUnseenNotification: { $sum: 1 },
            },
        },
    ]);
    // Fetch all withdrawal requests by this user
    const allWithdrawals = yield withdraw_model_1.Withdraw.find({ userId });
    const pendingWithdrawalAmount = allWithdrawals
        .filter((withdraw) => withdraw.approvalStatus === "pending")
        .reduce((sum, withdraw) => sum + withdraw.withdrawalAmount, 0);
    const approvedWithdrawalAmount = allWithdrawals
        .filter((withdraw) => withdraw.approvalStatus === "approved")
        .reduce((sum, withdraw) => sum + withdraw.withdrawalAmount, 0);
    // Initialize commission and referred user count
    let totalCommisionAmount = 0;
    let totalPendingCommisionAmount = 0;
    let totalReferredUser = 0;
    // Calculate commission if user is a valid worker
    if (checkValidUser.role === "worker" &&
        (chekValidWorker === null || chekValidWorker === void 0 ? void 0 : chekValidWorker.accountStatus) === "active") {
        const referredUsers = yield user_model_1.User.find({
            reference: chekValidWorker === null || chekValidWorker === void 0 ? void 0 : chekValidWorker.inviteID,
        });
        const referredUserIds = referredUsers.map((user) => user._id);
        totalReferredUser = referredUserIds.length;
        const commissionData = yield userProfit_model_1.UserProfit.find({
            userId: { $in: referredUserIds },
            commistionActive: true,
        });
        const pendingCommissionData = yield userProfit_model_1.UserProfit.find({
            userId: { $in: referredUserIds },
            commistionActive: false,
        });
        totalCommisionAmount = commissionData.reduce((sum, record) => sum + (record.workerCommisitionAmount || 0), 0);
        // pendingCommision
        totalPendingCommisionAmount = pendingCommissionData.reduce((sum, record) => sum + (record.workerCommisitionAmount || 0), 0);
    }
    // Calculate total salary
    const totalSallaryAmount = (totalSalary === null || totalSalary === void 0 ? void 0 : totalSalary.length)
        ? (_a = totalSalary[0]) === null || _a === void 0 ? void 0 : _a.totalSalaryAmount
        : 0;
    // Calculate total profit including commission and salary
    const totalProfitIncludingCommissionAndSallary = (result === null || result === void 0 ? void 0 : result.length)
        ? result[0].totalUserProfitAmount +
            totalCommisionAmount +
            totalSallaryAmount
        : totalCommisionAmount + totalSallaryAmount;
    // Calculate remaining withdrawable amount
    const remainingWithdrawableAmount = totalProfitIncludingCommissionAndSallary -
        pendingWithdrawalAmount -
        approvedWithdrawalAmount;
    // Prepare the user role data summary
    const userRoleData = {
        totalDepositAmount: (deposit === null || deposit === void 0 ? void 0 : deposit.length)
            ? formatAmount(deposit[0].totalDepositAmount)
            : formatAmount(0),
        totalDepositTimeCount: (deposit === null || deposit === void 0 ? void 0 : deposit.length)
            ? formatCount(deposit[0].totalDepositCount)
            : formatCount(0),
        totalDipositWithProfitAmount: (deposit === null || deposit === void 0 ? void 0 : deposit.length)
            ? formatAmount(deposit[0].totalUserProfitWithDepositAmount)
            : formatAmount(0),
        totalProfitAmount: (result === null || result === void 0 ? void 0 : result.length)
            ? formatAmount(result[0].totalUserProfitAmount)
            : formatAmount(0),
        totalPendingDepositAmount: (pendingDeposit === null || pendingDeposit === void 0 ? void 0 : pendingDeposit.length)
            ? formatAmount(pendingDeposit[0].totalPendingDepositAmount)
            : formatAmount(0),
        newNotification: (newNotification === null || newNotification === void 0 ? void 0 : newNotification.length)
            ? newNotification[0].totalUnseenNotification
            : 0,
        totalCommisionAmount: formatAmount(totalCommisionAmount), // Include the total commission
        totalPendingCommisionAmount: formatAmount(totalPendingCommisionAmount) || "0.00", // total pending commission
        remainingWithdrawableAmount: formatAmount(remainingWithdrawableAmount),
        pendingWithdrawalAmount: formatAmount(pendingWithdrawalAmount),
        totalSallaryAmount: formatAmount(totalSallaryAmount),
        amountAlreadyWithdrawn: formatAmount(approvedWithdrawalAmount),
        totalReferredUser: formatCount(totalReferredUser),
        inviteId: (chekValidWorker === null || chekValidWorker === void 0 ? void 0 : chekValidWorker.inviteID) ? chekValidWorker.inviteID : "",
        workerLevel: (chekValidWorker === null || chekValidWorker === void 0 ? void 0 : chekValidWorker.workerLevel)
            ? chekValidWorker.workerLevel
            : "",
    };
    // Return the summary
    return userRoleData;
});
//  report summary for admin
const getAdminReportsSummaryFromDB = () => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    // Combined query for total registered users, active users, and site staff
    const userSummary = yield user_model_1.User.aggregate([
        {
            $facet: {
                totalRegisteredUsers: [
                    { $match: { role: { $ne: "admin" } } },
                    { $count: "totalRegisteredUsers" },
                ],
                totalActiveUsers: [
                    { $match: { accountStatus: "active", role: "user" } },
                    { $count: "totalActiveUsers" },
                ],
                totalPendingUsers: [
                    { $match: { accountStatus: "pending" } },
                    { $count: "totalPendingUsers" },
                ],
                totalSiteStaff: [
                    { $match: { role: "worker" } },
                    { $count: "totalSiteStaff" },
                ],
                totalReferrelCount: [
                    { $match: { reference: { $ne: "" } } },
                    { $count: "totalReferrelCount" },
                ],
            },
        },
    ]);
    // Combined query for deposits (approved and pending)
    const depositSummary = yield deposit_model_1.Deposit.aggregate([
        {
            $facet: {
                totalDeposits: [
                    { $match: { activeStatus: { $nin: ["pending", "rejected"] } } },
                    {
                        $group: {
                            _id: null,
                            totalDepositAmount: { $sum: "$depositAmount" },
                            totalAmount: { $sum: "$totalAmount" },
                            totalDepositCount: { $sum: 1 },
                        },
                    },
                ],
                pendingDeposits: [
                    { $match: { activeStatus: "pending" } },
                    {
                        $group: {
                            _id: null,
                            totalPendingDepositAmount: { $sum: "$depositAmount" },
                            pendingDepositCount: { $sum: 1 },
                        },
                    },
                ],
            },
        },
    ]);
    // Combined query for withdrawals (approved and pending)
    const withdrawSummary = yield withdraw_model_1.Withdraw.aggregate([
        {
            $facet: {
                totalWithdrawals: [
                    { $match: { approvalStatus: "approved" } },
                    {
                        $group: {
                            _id: null,
                            totalWithdrawalAmount: { $sum: "$withdrawalAmount" },
                        },
                    },
                ],
                pendingWithdrawals: [
                    { $match: { approvalStatus: "pending" } },
                    {
                        $group: {
                            _id: null,
                            totalPendingWithdrawalAmount: { $sum: "$withdrawalAmount" },
                            pendingWithdrawalCount: { $sum: 1 },
                        },
                    },
                ],
            },
        },
    ]);
    const profitSummary = yield userProfit_model_1.UserProfit.aggregate([
        {
            $group: {
                _id: null,
                totalUserProfitAmount: { $sum: "$userProfitAmount" }, // Sum of userProfitAmount
                totalWorkerCommissionAmount: {
                    $sum: {
                        $cond: [
                            { $eq: ["$commistionActive", true] }, // Check if commission is active
                            "$workerCommisitionAmount", // Include amount if true
                            0, // Otherwise, add 0
                        ],
                    },
                },
                totalWorkerPendingCommissionAmount: {
                    $sum: {
                        $cond: [
                            { $eq: ["$commistionActive", false] }, // Check if commission is active
                            "$workerCommisitionAmount", // Include amount if true
                            0, // Otherwise, add 0
                        ],
                    },
                },
            },
        },
    ]);
    const salarySummary = yield salary_model_1.Salary.aggregate([
        {
            $group: {
                _id: null,
                totalSalaryAmount: {
                    $sum: "$salaryAmount",
                },
            },
        },
    ]);
    const newNotification = yield notification_model_1.Notification.aggregate([
        { $match: { isSeen: false, notifyAdmin: true } },
        {
            $group: {
                _id: null,
                totalUnseenNotification: { $sum: 1 },
            },
        },
    ]);
    // Return the result combining all summaries
    // Assuming profitSummary is the result from your UserProfit aggregation
    const profitData = profitSummary[0] || {
        totalUserProfitAmount: 0,
        totalWorkerCommissionAmount: 0,
        totalWorkerPendingCommissionAmount: 0,
    };
    const salaryData = salarySummary[0] || {
        totalSalaryAmount: 0,
    };
    return {
        totalAmountWithProfit: (((_a = depositSummary[0].totalDeposits[0]) === null || _a === void 0 ? void 0 : _a.totalAmount) || 0).toFixed(2),
        totalDepositAmount: (((_b = depositSummary[0].totalDeposits[0]) === null || _b === void 0 ? void 0 : _b.totalDepositAmount) || 0).toFixed(2),
        totalPendingDepositAmount: (((_c = depositSummary[0].pendingDeposits[0]) === null || _c === void 0 ? void 0 : _c.totalPendingDepositAmount) || 0).toFixed(2),
        totalWithdrawalAmount: (((_d = withdrawSummary[0].totalWithdrawals[0]) === null || _d === void 0 ? void 0 : _d.totalWithdrawalAmount) || 0).toFixed(2),
        totalPendingWithdrawalAmount: (((_e = withdrawSummary[0].pendingWithdrawals[0]) === null || _e === void 0 ? void 0 : _e.totalPendingWithdrawalAmount) ||
            0).toFixed(2),
        // Include user profit and worker commission
        totalUserProfitAmount: profitData.totalUserProfitAmount.toFixed(2),
        totalSalaryAmount: salaryData.totalSalaryAmount.toFixed(2),
        totalWorkerCommissionAmount: profitData.totalWorkerCommissionAmount.toFixed(2),
        totalWorkerPendingCommissionAmount: profitData.totalWorkerPendingCommissionAmount.toFixed(2),
        totalDepositCount: (((_f = depositSummary[0].totalDeposits[0]) === null || _f === void 0 ? void 0 : _f.totalDepositCount) || 0).toString(),
        pendingDepositCount: (((_g = depositSummary[0].pendingDeposits[0]) === null || _g === void 0 ? void 0 : _g.pendingDepositCount) || 0).toString(),
        pendingWithdrawalCount: (((_h = withdrawSummary[0].pendingWithdrawals[0]) === null || _h === void 0 ? void 0 : _h.pendingWithdrawalCount) || 0).toString(),
        totalRegisteredUsers: (((_j = userSummary[0].totalRegisteredUsers[0]) === null || _j === void 0 ? void 0 : _j.totalRegisteredUsers) || 0).toString(),
        totalActiveUsers: (((_k = userSummary[0].totalActiveUsers[0]) === null || _k === void 0 ? void 0 : _k.totalActiveUsers) || 0).toString(),
        totalPendingUsers: (((_l = userSummary[0].totalPendingUsers[0]) === null || _l === void 0 ? void 0 : _l.totalPendingUsers) || 0).toString(),
        totalSiteStaff: (((_m = userSummary[0].totalSiteStaff[0]) === null || _m === void 0 ? void 0 : _m.totalSiteStaff) || 0).toString(),
        totalReferrals: (((_o = userSummary[0].totalReferrelCount[0]) === null || _o === void 0 ? void 0 : _o.totalReferrelCount) || 0).toString(),
        newNotification: (newNotification === null || newNotification === void 0 ? void 0 : newNotification.length)
            ? newNotification[0].totalUnseenNotification
            : 0,
    };
});
exports.DepostiServices = {
    CreateDepositIntoDB,
    getAllDepositsFromDB,
    getSingleDepositsFromDB,
    acceptOrRejectDepositRequestIntoDB,
    getDepositSummaryFromDB,
    getAdminReportsSummaryFromDB,
};
