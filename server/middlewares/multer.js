import multer from "multer";

const storage = multer.diskStorage({});

const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith("image")) {
    cb(new Error("Only image files are supported!"), false);
  } else {
    cb(null, true);
  }
};

// single image upload
export const uploadImage = multer({ storage, fileFilter });
