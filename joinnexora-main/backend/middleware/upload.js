const path = require('path');
const multer = require('multer');

let storage;

// Check if we're in a serverless environment or have S3 configured
if (process.env.NODE_ENV === 'production' && process.env.S3_BUCKET_NAME) {
  // Use AWS S3 storage in production
  const AWS = require('aws-sdk');
  const multerS3 = require('multer-s3');
  
  const s3 = new AWS.S3({
    region: process.env.AWS_REGION || 'ap-southeast-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  });
  
  storage = multerS3({
    s3: s3,
    bucket: process.env.S3_BUCKET_NAME,
    key: function (req, file, cb) {
      const folder = file.mimetype.startsWith('video/') ? 'videos' : 'images';
      const fileName = `${folder}/${Date.now()}-${file.originalname}`;
      cb(null, fileName);
    },
    contentType: multerS3.AUTO_CONTENT_TYPE
  });
} else {
  // Use local disk storage in development or when S3 is not configured
  storage = multer.diskStorage({
    destination: function (req, file, cb) {
      const folder = file.mimetype.startsWith('video/') ? 'uploads/videos' : 'uploads/images';
      cb(null, folder);
    },
    filename: function (req, file, cb) {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  });
}

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit for videos
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Please upload only images or videos'), false);
    }
  },
});

module.exports = upload;
