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
exports.notificationServices = void 0;
const user_model_1 = require("./../user/user.model");
const http_status_1 = __importDefault(require("http-status"));
const appErrors_1 = require("../../errors/appErrors");
const QueryBuilder_1 = __importDefault(require("../../builder/QueryBuilder"));
const notification_model_1 = require("./notification.model");
const moment_1 = __importDefault(require("moment"));
const getNotificationFromDB = (id, query) => __awaiter(void 0, void 0, void 0, function* () {
    // check user
    const checkValidUser = yield user_model_1.User.findById(id);
    const isAdmin = (checkValidUser === null || checkValidUser === void 0 ? void 0 : checkValidUser.role) === "admin";
    if (!(checkValidUser === null || checkValidUser === void 0 ? void 0 : checkValidUser._id)) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "User Not Found");
    }
    const finalQuery = isAdmin
        ? { notifyAdmin: true }
        : { userId: id, notifyAdmin: false };
    const getSalary = new QueryBuilder_1.default(notification_model_1.Notification.find(finalQuery), query)
        .search([])
        .filter()
        .sort()
        .paginate()
        .fields()
        .lean();
    const result = (yield getSalary.modelQuery);
    const totalCount = yield notification_model_1.Notification.find(finalQuery).countDocuments();
    yield notification_model_1.Notification.updateMany(finalQuery, { $set: { isSeen: true } });
    // Transform result to return only "subject" and formatted "createdAt"
    const formattedResult = result.map((notification) => ({
        subject: notification.subject,
        createdAt: (0, moment_1.default)(notification === null || notification === void 0 ? void 0 : notification.createdAt).format("D MMMM h:mm A YYYY"),
    }));
    return { data: formattedResult, totalCount };
});
exports.notificationServices = {
    getNotificationFromDB,
};
