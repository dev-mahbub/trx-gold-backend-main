"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.superAdminValidation = void 0;
const zod_1 = require("zod");
const siteSuperAdminValidationSchema = zod_1.z.object({
    isSiteActive: zod_1.z.boolean({
        required_error: "site status is required",
        invalid_type_error: "it's must be boolean",
    }),
});
exports.superAdminValidation = {
    siteSuperAdminValidationSchema,
};
