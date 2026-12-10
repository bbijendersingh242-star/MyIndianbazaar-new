import 'dotenv/config';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {v2 as cloudinary} from 'cloudinary';
import multer from 'multer';
import firebaseConfig from './firebase-applet-config.json' with {type: 'json'};

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return {cloudName, apiKey, apiSecret};
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Unsupported file type. Only JPG, PNG, and WebP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

async function verifyFirebaseBearerToken(req: Request): Promise<string> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('Missing Authorization Bearer token.');
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    throw new Error('Empty Firebase ID token.');
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({idToken}),
    },
  );

  if (!response.ok) {
    throw new Error('Invalid or expired authentication session. Please sign in again.');
  }

  const data = (await response.json()) as {users?: Array<{localId?: string; disabled?: boolean}>};
  const user = data.users?.[0];
  if (!user?.localId || user.disabled) {
    throw new Error('Authenticated user account not found or disabled.');
  }
  return user.localId;
}

function uploadBufferToCloudinary(
  buffer: Buffer,
  options: {folder: string; isAvatar: boolean},
): Promise<{secure_url: string; public_id: string; width: number; height: number; format: string}> {
  const maxDim = options.isAvatar ? 512 : 1600;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: 'image',
        transformation: [
          {
            width: maxDim,
            height: maxDim,
            crop: 'limit',
            quality: 'auto',
          },
        ],
      },
      (error, result) => {
        if (error || !result) {
          const errMsg =
            error instanceof Error
              ? error.message
              : typeof error === 'object' && error !== null && 'message' in error
                ? String((error as {message: unknown}).message)
                : 'Cloudinary upload failed without a result.';
          reject(new Error(errMsg));
          return;
        }
        const optimizedSecureUrl = cloudinary.url(result.public_id, {
          secure: true,
          resource_type: 'image',
          version: result.version,
          quality: 'auto',
          fetch_format: 'auto',
          url_analytics: false,
        });
        resolve({
          secure_url: optimizedSecureUrl || result.secure_url,
          public_id: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
        });
      },
    );
    stream.end(buffer);
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '1mb'}));

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const {cloudName, apiKey, apiSecret} = getCloudinaryConfig();
    res.json({
      ok: true,
      cloudinaryConfigured: Boolean(cloudName && apiKey && apiSecret),
    });
  });

  app.post('/api/upload-image', (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, async (multerErr: unknown) => {
      if (multerErr) {
        const msg =
          multerErr instanceof multer.MulterError && multerErr.code === 'LIMIT_FILE_SIZE'
            ? 'Image exceeds the 5 MB file size limit.'
            : multerErr instanceof Error
              ? multerErr.message
              : 'Invalid file upload.';
        res.status(400).json({error: msg});
        return;
      }

      try {
        const uid = await verifyFirebaseBearerToken(req);

        const {cloudName, apiKey, apiSecret} = getCloudinaryConfig();
        if (!cloudName || !apiKey || !apiSecret) {
          res.status(503).json({
            error:
              'Cloudinary server credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.',
          });
          return;
        }

        if (!req.file?.buffer) {
          res.status(400).json({error: 'No image file was provided.'});
          return;
        }

        cloudinary.config({
          cloud_name: cloudName,
          api_key: apiKey,
          api_secret: apiSecret,
          secure: true,
        });

        const kind = req.body?.kind === 'avatar' ? 'avatar' : 'listing';
        const folder =
          kind === 'avatar'
            ? `indian-bazaar/avatars/${uid}`
            : `indian-bazaar/listings/${uid}`;

        const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
          folder,
          isAvatar: kind === 'avatar',
        });

        res.json({
          secureUrl: uploaded.secure_url,
          publicId: uploaded.public_id,
          width: uploaded.width,
          height: uploaded.height,
          format: uploaded.format,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Image upload failed.';
        const status =
          message.includes('Authorization') ||
          message.includes('Firebase ID token') ||
          message.includes('authentication') ||
          message.includes('account not found')
            ? 401
            : 500;
        if (status === 500) {
          console.error('Cloudinary upload error:', message);
          next(err);
          return;
        }
        res.status(status).json({error: message});
      }
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found'});
  });

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({error: message});
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Indian Bazaar server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
