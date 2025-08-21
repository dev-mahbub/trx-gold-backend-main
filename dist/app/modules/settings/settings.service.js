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
exports.SiteSettingsServices = void 0;
const http_status_1 = __importDefault(require("http-status"));
const appErrors_1 = require("../../errors/appErrors");
const settings_model_1 = require("./settings.model");
const GetSiteSettingsIntoDB = () => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield settings_model_1.Settings.find();
    const siteSetitng = result[0];
    if (!result.length) {
        throw new appErrors_1.AppError(http_status_1.default.NOT_FOUND, "Site settings not found");
    }
    return siteSetitng;
});
const CreateSiteSettingsIntoDB = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const alradyExist = yield settings_model_1.Settings.find();
    if (alradyExist.length) {
        throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "You Can't Create Again Site Setttings");
    }
    const result = yield settings_model_1.Settings.create(payload);
    return result;
});
// udate site setting
const updateSiteSettingsIntoDB = (id, payload) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const result = yield settings_model_1.Settings.findOneAndUpdate({ _id: id }, payload, {
            new: true,
            runValidators: true,
        });
        if (!result) {
            console.error("No settings found with the given ID");
            throw new appErrors_1.AppError(http_status_1.default.BAD_REQUEST, "Settings not found");
        }
        return result;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }
    catch (error) {
        console.error("Error updating settings:", error.message);
        throw new appErrors_1.AppError(http_status_1.default.INTERNAL_SERVER_ERROR, error.message || "Update failed");
    }
});
exports.SiteSettingsServices = {
    GetSiteSettingsIntoDB,
    CreateSiteSettingsIntoDB,
    updateSiteSettingsIntoDB,
};
