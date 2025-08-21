"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.superAdminSettingsRouter = void 0;
const express_1 = require("express");
const superAdmin_controller_1 = require("./superAdmin.controller");
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const superAdmin_validation_1 = require("./superAdmin.validation");
const router = (0, express_1.Router)();
router.get("/get-superAdmin-settings", superAdmin_controller_1.SuperAdminSettingsController.GetSuperAdminSettings // <-- New route for GET request
);
router.post("/create-superAdmin-settings", 
//   adminTokenVerify,
(0, validateRequest_1.default)(superAdmin_validation_1.superAdminValidation.siteSuperAdminValidationSchema), superAdmin_controller_1.SuperAdminSettingsController.CreateSuperAdminSettings);
router.patch("/update-superAdmin-settings/:id", 
//   adminTokenVerify,
(0, validateRequest_1.default)(superAdmin_validation_1.superAdminValidation.siteSuperAdminValidationSchema), superAdmin_controller_1.SuperAdminSettingsController.updateSuperAdminSettings);
exports.superAdminSettingsRouter = router;
