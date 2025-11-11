import express from "express";
import { protectRoute } from "../middleware/authMiddleware.js";
import {
  viewAllFiles,
  viewMaterialDetails,
} from "../controller/studentController.js";

const router = express.Router();

router.get("/files/viewAllFiles", protectRoute, viewAllFiles);
router.get("/files/:id", protectRoute, viewMaterialDetails);

export default router;
