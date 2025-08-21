/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAcceptOrRejectDiposit, TDeposit } from "./deposit.interface";
import { Deposit } from "./deposit.model";
import { TDepositActiveStatus } from "../../interface/global.interface";
import moment from "moment"; // Importing Moment.js
import QueryBuilder from "../../builder/QueryBuilder";
import { AppError } from "../../errors/appErrors";
import httpStatus from "http-status";
import { Settings } from "../settings/settings.model";
import { User } from "../user/user.model";
import mongoose from "mongoose";
import { UserProfit } from "../userProfit/userProfit.model";
import { Withdraw } from "../withdraw/withdraw.model";
import { Worker } from "../worker/worker.model";
import { Salary } from "../salary/salary.model";
import {
  acceptConfirmationDepositRequest,
  sendDepositRequestedEmail,
} from "../user/user.utils";
import { Notification } from "../notification/notification.model";

const CreateDepositIntoDB = async (payload: TDeposit) => {
  const isValidUser = await User.findById(payload.userId);

  if (!isValidUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "User Not Valid");
  }

  let validReference = "";

  if (isValidUser?.reference) {
    validReference = isValidUser?.reference;
  }

  const depositData: Partial<TDeposit> = {
    depositAmount: payload.depositAmount,
    userId: payload.userId,
    transactionId: payload.transactionId,
    paymentMethod: payload.paymentMethod,
    transactionWhere: payload.transactionWhere,
    reference: validReference,
  };

  // Calculate derived fields
  const totalAmount = depositData.depositAmount! * 2;
  const remainingProfitAmount = depositData.depositAmount! * 2;
  const activeStatus: TDepositActiveStatus = "pending";
  // Handle dates using Moment.js
  const depositStartDate = moment(); // current date
  const depositEndDate = moment(depositStartDate).add(10, "months"); // add 10 months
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

  const { minDiposit } = (await Settings.find())[0] || {};

  if (payload.depositAmount < minDiposit) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Deposit Amount Must Be At Last $${minDiposit} `
    );
  }

  const result = await Deposit.create(depositData);
  if (result?._id) {
    const name = `${isValidUser?.firstName} ${isValidUser?.lastName}`;
    const email = isValidUser?.email;
    await sendDepositRequestedEmail(name, email, payload.depositAmount);
    // notification information

    const message = `New Deposit Request Found with ${payload.depositAmount}`;
    const data = {
      userId: payload.userId,
      subject: message,
      notifyAdmin: true,
    };

    await Notification.create(data);
  }
  return result;
};
// Get all deposit
const getAllDepositsFromDB = async (query: Record<string, unknown>) => {
  // New filter code
  const { filterQuery } = query;
  const filters: Record<string, unknown> = {};
  if (filterQuery) {
    filters.activeStatus = filterQuery;
  }

  const getAllApproveWithdraw = new QueryBuilder(
    Deposit.find(filters).populate("userId"),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields();

  const result = await getAllApproveWithdraw.modelQuery;
  const totalCount = await Deposit.find().countDocuments();

  if (!result.length) {
    throw new AppError(httpStatus.NOT_FOUND, "No Deposit Found");
  }

  // Transforming and formatting data
  const formattedResult = result.map((deposit: any) => {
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
      depositStartDate: moment(deposit.depositStartDate).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
      depositEndDate: moment(deposit.depositEndDate).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
      lastProfitDistribution: moment(deposit.lastProfitDistribution).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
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
};
// get single user deposit
const getSingleDepositsFromDB = async (
  query: Record<string, unknown>,
  userID: string
) => {
  // New filter code
  const { filterQuery } = query;
  const filters: Record<string, unknown> = {
    userId: userID, // Always filter by userId
  };
  if (filterQuery) {
    filters.activeStatus = filterQuery; // Apply additional filter if provided
  }

  const getAllApproveWithdraw = new QueryBuilder(
    Deposit.find(filters).populate("userId"),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields();

  const result = await getAllApproveWithdraw.modelQuery;
  const totalCount = await Deposit.find(filters).countDocuments();

  if (!result.length) {
    throw new AppError(httpStatus.NOT_FOUND, "No Deposit Found");
  }

  // Transforming and formatting data
  const formattedResult = result.map((deposit: any) => {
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
      depositStartDate: moment(deposit.depositStartDate).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
      depositEndDate: moment(deposit.depositEndDate).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
      lastProfitDistribution: moment(deposit.lastProfitDistribution).format(
        "DD MMMM h:mm A YYYY"
      ), // Format date
      profitPercent: deposit.profitPercent,
      monthlyProfitPercent: deposit.monthlyProfitPercent,
      transactionId: deposit.transactionId,
      paymentMethod: deposit.paymentMethod,
      dipositDuration:
        deposit.dipositDuration > 0
          ? `${deposit.dipositDuration} Month`
          : `Complete 10 Month`,
      transactionWhere: deposit.transactionWhere,
    };
  });

  return { data: formattedResult, totalCount };
};
// accept-or-deposit-request
const acceptOrRejectDepositRequestIntoDB = async (
  payload: TAcceptOrRejectDiposit
) => {
  const id = payload.depositId;

  // Convert moment dates to JavaScript Date objects using moment().toDate()
  const depositStartDate = moment(); // current date
  const depositEndDate = moment(depositStartDate).add(10, "months");
  const lastProfitDistribution = depositStartDate.clone();

  // check if already approved or not

  const checkApprovedStatus = await Deposit.findById(id);
  if (checkApprovedStatus?.activeStatus === "active") {
    throw new AppError(httpStatus.BAD_REQUEST, "Already Approved");
  }
  if (checkApprovedStatus?.activeStatus === "deactivate") {
    throw new AppError(httpStatus.BAD_REQUEST, "Already deactivate");
  }
  if (checkApprovedStatus?.activeStatus === "rejected") {
    throw new AppError(httpStatus.BAD_REQUEST, "Already rejected");
  }

  const result = await Deposit.findByIdAndUpdate(
    id,
    {
      activeStatus: payload.activeStatus,
      depositStartDate, // Add if available
      depositEndDate, // Add if available
      lastProfitDistribution, // Add if available
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!result) {
    throw new AppError(httpStatus.BAD_REQUEST, "Deposit not found");
  }

  const userId = checkApprovedStatus?.userId;
  const findUser = await User.findById(userId);
  const name = `${findUser?.firstName} ${findUser?.lastName}`;
  const email = findUser?.email;
  await acceptConfirmationDepositRequest(
    payload.activeStatus,
    name,
    email as string,
    checkApprovedStatus?.depositAmount as number,
    checkApprovedStatus?.totalAmount as number
  );

  await Notification.create({
    userId: userId,
    subject: `Your Deposit ${
      payload.activeStatus === "active"
        ? `${checkApprovedStatus?.depositAmount} Approved`
        : payload.activeStatus
    } `,
  });

  return result;
};

// get worker deposit summary

const getDepositSummaryFromDB = async (userId: string) => {
  // Validate user
  const checkValidUser = await User.findOne({ _id: userId });
  if (!checkValidUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  // Validate role
  const chekValidWorker = await Worker.findOne({ userId: checkValidUser?._id });
  const objectId = new mongoose.Types.ObjectId(checkValidUser._id); // Convert string to ObjectId

  // Helper functions for formatting amounts and counts
  const formatAmount = (amount: number) => amount.toFixed(2).toString(); // Format to two decimal places
  const formatCount = (count: number) => count.toString(); // Convert to string

  // Aggregate user's total profit
  const result = await UserProfit.aggregate([
    { $match: { userId: objectId } }, // Filter by userId
    {
      $group: {
        _id: "$userId",
        totalUserProfitAmount: { $sum: "$userProfitAmount" },
      },
    },
  ]);

  // Aggregate user's total salary
  const totalSalary = await Salary.aggregate([
    { $match: { userId: objectId } },
    {
      $group: { _id: "$userId", totalSalaryAmount: { $sum: "$salaryAmount" } },
    },
  ]);

  // Aggregate deposits excluding pending and rejected statuses
  const deposit = await Deposit.aggregate([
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
  const pendingDeposit = await Deposit.aggregate([
    { $match: { userId: objectId, activeStatus: "pending" } },
    {
      $group: {
        _id: "$userId",
        totalPendingDepositAmount: { $sum: "$depositAmount" },
      },
    },
  ]);

  const newNotification = await Notification.aggregate([
    { $match: { userId: objectId, isSeen: false, notifyAdmin: false } },
    {
      $group: {
        _id: "$userId",
        totalUnseenNotification: { $sum: 1 },
      },
    },
  ]);

  // Fetch all withdrawal requests by this user
  const allWithdrawals = await Withdraw.find({ userId });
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
  if (
    checkValidUser.role === "worker" &&
    chekValidWorker?.accountStatus === "active"
  ) {
    const referredUsers = await User.find({
      reference: chekValidWorker?.inviteID,
    });
    const referredUserIds = referredUsers.map((user) => user._id);

    totalReferredUser = referredUserIds.length;

    const commissionData = await UserProfit.find({
      userId: { $in: referredUserIds },
      commistionActive: true,
    });
    const pendingCommissionData = await UserProfit.find({
      userId: { $in: referredUserIds },
      commistionActive: false,
    });

    totalCommisionAmount = commissionData.reduce(
      (sum, record) => sum + (record.workerCommisitionAmount || 0),
      0
    );

    // pendingCommision
    totalPendingCommisionAmount = pendingCommissionData.reduce(
      (sum, record) => sum + (record.workerCommisitionAmount || 0),
      0
    );
  }

  // Calculate total salary
  const totalSallaryAmount = totalSalary?.length
    ? totalSalary[0]?.totalSalaryAmount
    : 0;

  // Calculate total profit including commission and salary
  const totalProfitIncludingCommissionAndSallary = result?.length
    ? result[0].totalUserProfitAmount +
      totalCommisionAmount +
      totalSallaryAmount
    : totalCommisionAmount + totalSallaryAmount;

  // Calculate remaining withdrawable amount
  const remainingWithdrawableAmount =
    totalProfitIncludingCommissionAndSallary -
    pendingWithdrawalAmount -
    approvedWithdrawalAmount;

  // Prepare the user role data summary
  const userRoleData = {
    totalDepositAmount: deposit?.length
      ? formatAmount(deposit[0].totalDepositAmount)
      : formatAmount(0),
    totalDepositTimeCount: deposit?.length
      ? formatCount(deposit[0].totalDepositCount)
      : formatCount(0),
    totalDipositWithProfitAmount: deposit?.length
      ? formatAmount(deposit[0].totalUserProfitWithDepositAmount)
      : formatAmount(0),
    totalProfitAmount: result?.length
      ? formatAmount(result[0].totalUserProfitAmount)
      : formatAmount(0),
    totalPendingDepositAmount: pendingDeposit?.length
      ? formatAmount(pendingDeposit[0].totalPendingDepositAmount)
      : formatAmount(0),
    newNotification: newNotification?.length
      ? newNotification[0].totalUnseenNotification
      : 0,
    totalCommisionAmount: formatAmount(totalCommisionAmount), // Include the total commission
    totalPendingCommisionAmount:
      formatAmount(totalPendingCommisionAmount) || "0.00", // total pending commission
    remainingWithdrawableAmount: formatAmount(remainingWithdrawableAmount),
    pendingWithdrawalAmount: formatAmount(pendingWithdrawalAmount),
    totalSallaryAmount: formatAmount(totalSallaryAmount),
    amountAlreadyWithdrawn: formatAmount(approvedWithdrawalAmount),
    totalReferredUser: formatCount(totalReferredUser),
    inviteId: chekValidWorker?.inviteID ? chekValidWorker.inviteID : "",
    workerLevel: chekValidWorker?.workerLevel
      ? chekValidWorker.workerLevel
      : "",
  };

  // Return the summary
  return userRoleData;
};

//  report summary for admin
const getAdminReportsSummaryFromDB = async () => {
  // Combined query for total registered users, active users, and site staff
  const userSummary = await User.aggregate([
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
  const depositSummary = await Deposit.aggregate([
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
  const withdrawSummary = await Withdraw.aggregate([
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

  const profitSummary = await UserProfit.aggregate([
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
  const salarySummary = await Salary.aggregate([
    {
      $group: {
        _id: null,
        totalSalaryAmount: {
          $sum: "$salaryAmount",
        },
      },
    },
  ]);

  const newNotification = await Notification.aggregate([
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
    totalAmountWithProfit: (
      depositSummary[0].totalDeposits[0]?.totalAmount || 0
    ).toFixed(2),
    totalDepositAmount: (
      depositSummary[0].totalDeposits[0]?.totalDepositAmount || 0
    ).toFixed(2),
    totalPendingDepositAmount: (
      depositSummary[0].pendingDeposits[0]?.totalPendingDepositAmount || 0
    ).toFixed(2),
    totalWithdrawalAmount: (
      withdrawSummary[0].totalWithdrawals[0]?.totalWithdrawalAmount || 0
    ).toFixed(2),
    totalPendingWithdrawalAmount: (
      withdrawSummary[0].pendingWithdrawals[0]?.totalPendingWithdrawalAmount ||
      0
    ).toFixed(2),

    // Include user profit and worker commission
    totalUserProfitAmount: profitData.totalUserProfitAmount.toFixed(2),
    totalSalaryAmount: salaryData.totalSalaryAmount.toFixed(2),
    totalWorkerCommissionAmount:
      profitData.totalWorkerCommissionAmount.toFixed(2),
    totalWorkerPendingCommissionAmount:
      profitData.totalWorkerPendingCommissionAmount.toFixed(2),

    totalDepositCount: (
      depositSummary[0].totalDeposits[0]?.totalDepositCount || 0
    ).toString(),
    pendingDepositCount: (
      depositSummary[0].pendingDeposits[0]?.pendingDepositCount || 0
    ).toString(),
    pendingWithdrawalCount: (
      withdrawSummary[0].pendingWithdrawals[0]?.pendingWithdrawalCount || 0
    ).toString(),
    totalRegisteredUsers: (
      userSummary[0].totalRegisteredUsers[0]?.totalRegisteredUsers || 0
    ).toString(),
    totalActiveUsers: (
      userSummary[0].totalActiveUsers[0]?.totalActiveUsers || 0
    ).toString(),
    totalPendingUsers: (
      userSummary[0].totalPendingUsers[0]?.totalPendingUsers || 0
    ).toString(),
    totalSiteStaff: (
      userSummary[0].totalSiteStaff[0]?.totalSiteStaff || 0
    ).toString(),
    totalReferrals: (
      userSummary[0].totalReferrelCount[0]?.totalReferrelCount || 0
    ).toString(),

    newNotification: newNotification?.length
      ? newNotification[0].totalUnseenNotification
      : 0,
  };
};

export const DepostiServices = {
  CreateDepositIntoDB,
  getAllDepositsFromDB,
  getSingleDepositsFromDB,
  acceptOrRejectDepositRequestIntoDB,
  getDepositSummaryFromDB,
  getAdminReportsSummaryFromDB,
};
