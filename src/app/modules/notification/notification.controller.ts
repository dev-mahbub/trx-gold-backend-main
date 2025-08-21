import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { notificationServices } from "./notification.service";
const getNotifications = catchAsync(async (req, res) => {
  const id = req.params.id;
  const query = req.query;
  const result = await notificationServices.getNotificationFromDB(id, query);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Notification Retrived Successfull",
    data: result,
  });
});

export const notificationController = {
  getNotifications,
};
