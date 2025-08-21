"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.siteSettingsRouter = void 0;
const express_1 = require("express");
const settings_controller_1 = require("./settings.controller");
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const settings_validation_1 = require("./settings.validation");
const adminVerify_1 = __importDefault(require("../../middlewares/adminVerify"));
const router = (0, express_1.Router)();
router.get("/get-site-settings", adminVerify_1.default, settings_controller_1.SiteSettingsController.SiteSettingsGet // <-- New route for GET request
);
router.patch("/update-site-settings/:id", adminVerify_1.default, (0, validateRequest_1.default)(settings_validation_1.siteSettingsValidation.updatesiteSettingsValidationSchema), settings_controller_1.SiteSettingsController.SiteSettingsUpdated);
exports.siteSettingsRouter = router;
