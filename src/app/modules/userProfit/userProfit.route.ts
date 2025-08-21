import { Router } from "express";
import { userProfitController } from "./userProfit.controller";
import userTokenVerify from "../../middlewares/userVerify";
const router = Router();
// single user profit
router.get(
  "/user-profit/:id",
  userTokenVerify,
  userProfitController.singleUserProfitList
);

export const userProfitRouter = router;
