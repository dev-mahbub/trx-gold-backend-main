import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { SalaryService } from "./salary.service";

const salaryCreate = catchAsync(async (req, res) => {
  const data = req.body;
  const result = await SalaryService.CreateSalaryIntoDB(data);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Salary Send Successfull",
    data: result,
  });
});
const getAllWorkerSallary = catchAsync(async (req, res) => {
  const query = req.query;
  const result = await SalaryService.getAllWorkerSallaryFromDB(query);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Salary History Retrive Successfull",
    data: result,
  });
});
const getSingleWorkerSallary = catchAsync(async (req, res) => {
  const query = req.query;
  const id = req.params.id;
  const result = await SalaryService.getSingleWorkerSallaryFromDB(id, query);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Single User Salary History Retrive Successfull",
    data: result,
  });
});

export const salaryController = {
  salaryCreate,
  getAllWorkerSallary,
  getSingleWorkerSallary,
};
