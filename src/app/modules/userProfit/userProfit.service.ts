/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

import httpStatus from "http-status";
import QueryBuilder from "../../builder/QueryBuilder";
import { AppError } from "../../errors/appErrors";
import { UserProfit } from "./userProfit.model";
import { User } from "../user/user.model";
import { Worker } from "../worker/worker.model";
import moment from "moment";
// get all user profits history

const getAllusersProfitHistoryFromDB = async (
  query: Record<string, unknown>
) => {
  const getAllApproveWithdraw = new QueryBuilder(
    UserProfit.find()
      .populate({
        path: "userId",
        select: "firstName lastName email role", // Include role in the populated user data
        match: { role: { $ne: "admin" } }, // Filter users with the role of 'user'
      })
      .populate("depositId"),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields()
    .lean();

  const result = await getAllApproveWithdraw.modelQuery;
  const totalCount = await UserProfit.find().countDocuments();

  // Transforming and formatting data
  const formattedResult = result
    .filter((deposit: any) => deposit.userId !== null) // Ensure that we only include results with populated userId
    .map((deposit: any) => ({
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
      profitCratedDate: moment(deposit.profitCratedDate).format(
        "DD MMMM h:mm A YYYY"
      ),
    }));

  return { data: formattedResult, totalCount };
};

// worker commision list
const getWorkerReferencedProfitCommisionFromDB = async (
  query: Record<string, unknown>,
  id: string
) => {
  const checkValidUser = await User.findOne({ _id: id });

  if (!checkValidUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const chekValidWorker = await Worker.findOne({
    userId: checkValidUser?._id,
  });

  // new code
  const { filterQuery } = query;
  const filters: Record<string, unknown> = {
    reference: chekValidWorker?.inviteID,
  };
  // Only apply the approvalStatus filter if filterQuery is provided
  if (filterQuery) {
    filters.approvalStatus = filterQuery;
  }
  const getAllCommision = new QueryBuilder(
    UserProfit.find(filters).populate({
      path: "userId",
      select: "firstName lastName email userId reference", // Specify the fields to include
    }),
    query
  )
    .search([]) // Adjust search conditions if needed
    .filter()
    .sort()
    .paginate()
    .fields();

  const result = await getAllCommision.modelQuery;
  const totalCount = await UserProfit.find(filters).countDocuments();
  // Transform the result, removing unwanted fields
  const transformedResult = result.map((item: any) => ({
    _id: item._id,
    profitCratedDate: moment(item.profitCratedDate).format(
      "D MMMM h:mm A yyyy"
    ),
    commision: item.workerCommisitionAmount.toFixed(2).toString(),
    referralUser: `${item.userId.firstName} ${item.userId.lastName}`,
    email: item.userId.email,
  }));

  if (!transformedResult.length) {
    throw new AppError(httpStatus.NOT_FOUND, "No Commision Found");
  }

  // how many profit i found i each user can you find it all

  return { data: transformedResult, totalCount };
};
// all worker profit commision list
const getAllWorkersProfitCommissionFromDB = async (
  query: Record<string, unknown>
) => {
  // Query to fetch all UserProfit records with their associated user information
  const getAllCommissions = new QueryBuilder(
    UserProfit.find().populate({
      path: "userId",
      select: "firstName lastName email reference", // Specify the fields to include
    }),
    query
  )
    .search([]) // Adjust search conditions if needed
    .filter()
    .sort()
    .paginate()
    .fields();

  // Execute the query
  const result = await getAllCommissions.modelQuery;

  // Transform the result, removing unwanted fields
  const transformedResult = result.map((item: any) => ({
    _id: item._id,
    profitCratedDate: moment(item.profitCratedDate).format(
      "D MMMM h:mm A YYYY"
    ),
    commission: item.workerCommisitionAmount,
    referralUser: `${item.userId.firstName} ${item.userId.lastName}`,
    email: item.userId.email,
    referralId: item.reference,
    workerUserId: item.userId, // Added to reference userId
  }));

  // Check if any results were found
  if (!transformedResult.length) {
    throw new AppError(httpStatus.NOT_FOUND, "No Commissions Found");
  }

  // Grouping commissions by referralId and summing up the commissions
  const groupedResult = transformedResult.reduce((acc: any, item: any) => {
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
  const filteredResult = finalResult.filter(
    (item: any) => item?.referralId !== ""
  );

  // Get the referralIds from the filtered results
  const referralIds = filteredResult.map((item: any) => item.referralId);

  // Find workers matching the referral IDs (inviteIDs)
  const matchingWorkers = await Worker.find({
    inviteID: { $in: referralIds },
  }).select("inviteID userId"); // Adjust fields as necessary

  // Create a mapping of inviteIDs to userIds
  const workerToUserMap: any = {};
  matchingWorkers.forEach((worker) => {
    workerToUserMap[worker.inviteID] = worker.userId; // Map inviteID to userId
  });

  // Find users using the mapped userIds
  const userIds = Object.values(workerToUserMap);
  const matchingUsers = await User.find({
    _id: { $in: userIds },
  }).select("_id firstName lastName email"); // Adjust fields as necessary

  // Create a mapping of userIds to user details
  const userDetailsMap: any = {};
  matchingUsers.forEach((user: any) => {
    userDetailsMap[user._id] = {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    };
  });

  // Attach worker names to the filtered result
  const enrichedResult = filteredResult.map((item: any) => {
    const workerUserId = workerToUserMap[item.referralId];
    const workerDetails = userDetailsMap[workerUserId] || {};

    return {
      ...item,
      workerEmail: workerDetails?.email,
      workerName: `${workerDetails.firstName || ""} ${
        workerDetails.lastName || ""
      }`.trim(), // Combine first and last names
    };
  });

  return {
    data: enrichedResult,
    totalCount: enrichedResult?.length,
  };
};
// single user profit list

const singleUserProfitListFromBD = async (
  query: Record<string, unknown>,
  id: string
) => {
  const getSignleUserProfit = new QueryBuilder(
    UserProfit.find({ userId: id }).populate("depositId").populate("userId"),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields();

  const result = await getSignleUserProfit.modelQuery;
  const totalCount = await UserProfit.find({ userId: id }).countDocuments();

  if (!result.length) {
    throw new AppError(httpStatus.NOT_FOUND, "No Profit Found");
  }

  // Transforming and formatting data
  const formattedResult = result.map((deposit: any) => {
    return {
      _id: deposit._id,
      userProfitAmount: deposit?.userProfitAmount
        ? deposit.userProfitAmount.toFixed(2).toString()
        : "0.00", // Check if value exists
      workerCommisitionAmount: deposit?.workerCommisitionAmount
        ? deposit.workerCommisitionAmount.toFixed(2).toString()
        : "0.00", // Check if value exists
      totalAmount: deposit?.depositId?.totalAmount
        ? deposit?.depositId?.totalAmount.toFixed(2).toString()
        : "0.00", // Check if value exists
      depositAmount: deposit?.depositId?.depositAmount
        ? deposit.depositId.depositAmount.toFixed(2).toString()
        : "0.00", // Check if value exists
      name: `${deposit.userId?.firstName || ""} ${
        deposit.userId?.lastName || ""
      }`, // Check user fields
      email: deposit?.userId?.email || "N/A", // Fallback if email is missing
      reference: deposit?.reference || deposit?.userId?.reference || "N/A", // Check reference fields
      profitCratedDate: deposit?.profitCratedDate
        ? moment(deposit.profitCratedDate).format("DD MMMM h:mm A YYYY")
        : "N/A", // Check date
    };
  });

  return { data: formattedResult, totalCount };
};

export const UserProfitService = {
  getWorkerReferencedProfitCommisionFromDB,
  getAllusersProfitHistoryFromDB,
  singleUserProfitListFromBD,
  getAllWorkersProfitCommissionFromDB,
};
