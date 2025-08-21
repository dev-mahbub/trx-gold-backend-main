"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_cron_1 = __importDefault(require("node-cron"));
// Function to test cron scheduling
const testFunc = () => {
    console.log("Cron is working and testFunc is executed...");
};
// Schedule to run every minute
node_cron_1.default.schedule("*/1 * * * *", () => {
    console.log("Running profit distribution check every 1 minute...");
    testFunc();
});
// Ensure your app or server keeps running to observe the cron job
setInterval(() => {
    console.log("Server is running...");
}, 60000);
