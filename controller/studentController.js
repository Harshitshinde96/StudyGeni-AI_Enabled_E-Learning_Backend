import File from "../model/FileModel.js";
import User from "../model/UserModel.js";

export const viewAllFiles = async (req, res) => {
  try {
    const files = await File.find().sort({ createdAt: -1 });

    if (!files || files.length == 0) {
      return res.status(404).json({
        success: false,
        message: "No files found.",
      });
    }

    res.status(201).json({
      success: true,
      count: files.length,
      files,
    });
  } catch (error) {
    console.error("Get All Files Error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching All files",
    });
  }
};

export const viewMaterialDetails = async (req, res) => {
  try {
    const { id: materialId } = req.params;
    const material = await File.findById(materialId).populate(
      "createdBy",
      "username email role"
    );

    if (!material) {
      res.status(404).json({
        success: false,
        message: "Study material not found",
      });
    }

    res.status(201).json({
      success: true,
      material,
    });
  } catch (error) {
    console.error("Get file details error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching file details",
    });
  }
};
