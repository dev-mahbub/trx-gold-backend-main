/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

import { AppError } from "../../errors/appErrors";
import httpStatus from "http-status";
import { TSalary } from "./salary.interface";
import moment from "moment";
import { Worker } from "../worker/worker.model";
import { Salary } from "./salary.model";
import QueryBuilder from "../../builder/QueryBuilder";
import { User } from "../user/user.model";
const CreateSalaryIntoDB = async (payload: TSalary) => {
  const sallarydate = moment();
  // it's worker model id for find the worker userId
  const id = payload.userId;
  const validWorker = await Worker.findById(id);
  if (
    validWorker?.accountStatus === "deactivate" ||
    validWorker?.accountStatus === "rejected"
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Account is not active, you can't send salary"
    );
  }
  if (!validWorker?._id) {
    throw new AppError(httpStatus.BAD_REQUEST, "Worker not found");
  }

  const sallaryObj = {
    salaryAmount: payload.salaryAmount,
    userId: validWorker?.userId,
    salaryDate: sallarydate.toDate(),
  };

  const result = await Salary.create(sallaryObj);
  if (!result) {
    throw new AppError(httpStatus.BAD_REQUEST, "Something is wrong");
  }

  return result;
};

const getAllWorkerSallaryFromDB = async (query: Record<string, unknown>) => {
  const getSalary = new QueryBuilder(
    Salary.find().populate({
      path: "userId",
      select: "firstName lastName email", // Include role in the populated user data
    }),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields()
    .lean();

  const result = await getSalary.modelQuery;
  const totalCount = await Salary.find().countDocuments();

  // Transforming and formatting data
  const formattedResult = result.map((salary: any) => ({
    _id: salary._id,
    salaryAmount: salary.salaryAmount,
    name: `${salary.userId.firstName} ${salary.userId.lastName}`, // Combine first and last name
    email: salary.userId.email,
    salaryDate: moment(salary.salaryDate).format("DD MMMM h:mm A"), // Format the salaryDate
  }));

  return {
    data: formattedResult,
    totalCount: totalCount,
  };
};

const getSingleWorkerSallaryFromDB = async (
  id: string,
  query: Record<string, unknown>
) => {
  // check user

  const checkValidUser = await User.findById(id);

  if (!checkValidUser?._id) {
    throw new AppError(httpStatus.NOT_FOUND, "Worker Not Found");
  }

  const getSalary = new QueryBuilder(
    Salary.find({ userId: id }).populate({
      path: "userId",
      select: "firstName lastName email", // Include role in the populated user data
    }),
    query
  )
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields()
    .lean();

  const result = await getSalary.modelQuery;
  const totalCount = await Salary.find({ userId: id }).countDocuments();

  // Transforming and formatting data
  const formattedResult = result.map((salary: any) => ({
    _id: salary._id,
    salaryAmount: salary.salaryAmount,
    name: `${salary.userId.firstName} ${salary.userId.lastName}`, // Combine first and last name
    email: salary.userId.email,
    salaryDate: moment(salary.salaryDate).format("DD MMMM h:mm A yy"), // Format the salaryDate
  }));

  return { data: formattedResult, totalCount };
};

export const SalaryService = {
  CreateSalaryIntoDB,
  getAllWorkerSallaryFromDB,
  getSingleWorkerSallaryFromDB,
};
