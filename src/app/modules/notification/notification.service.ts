import { User } from "./../user/user.model";
import httpStatus from "http-status";
import { AppError } from "../../errors/appErrors";
import QueryBuilder from "../../builder/QueryBuilder";
import { Notification } from "./notification.model";
import moment from "moment";
import { TNotification } from "./notification.interface";

const getNotificationFromDB = async (
  id: string,
  query: Record<string, unknown>
) => {
  // check user

  const checkValidUser = await User.findById(id);
  const isAdmin = checkValidUser?.role === "admin";

  if (!checkValidUser?._id) {
    throw new AppError(httpStatus.NOT_FOUND, "User Not Found");
  }

  const finalQuery = isAdmin
    ? { notifyAdmin: true }
    : { userId: id, notifyAdmin: false };
  const getSalary = new QueryBuilder(Notification.find(finalQuery), query)
    .search([])
    .filter()
    .sort()
    .paginate()
    .fields()
    .lean();

  const result = (await getSalary.modelQuery) as TNotification[];
  const totalCount = await Notification.find(finalQuery).countDocuments();
  await Notification.updateMany(finalQuery, { $set: { isSeen: true } });
  // Transform result to return only "subject" and formatted "createdAt"
  const formattedResult = result.map((notification) => ({
    subject: notification.subject,
    createdAt: moment(notification?.createdAt).format("D MMMM h:mm A YYYY"),
  }));

  return { data: formattedResult, totalCount };
};

export const notificationServices = {
  getNotificationFromDB,
};
